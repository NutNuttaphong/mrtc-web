import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, CopyPlus, Plus, Save, Search, X } from 'lucide-react';
import { apiFetch } from '../api/client';

interface QuestionItem {
  id: string;
  courseId: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation?: string | null;
  isActive: boolean;
  course?: { id: string; code: string; title: string };
}

interface CourseQuestionSetResponse {
  course: {
    id: string;
    code: string;
    title: string;
    examQuestionCount: number;
    passingScore: number;
    examDurationMin: number;
  };
  courseQuestions: QuestionItem[];
  otherCourseQuestions: QuestionItem[];
}

interface CourseExamSetModalProps {
  courseId: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export const CourseExamSetModal: React.FC<CourseExamSetModalProps> = ({
  courseId,
  onClose,
  onSaved,
}) => {
  const [data, setData] = useState<CourseQuestionSetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [innerTab, setInnerTab] = useState<'COURSE' | 'IMPORT' | 'NEW'>('COURSE');
  const [search, setSearch] = useState('');

  // Selection state
  const [selectedActiveIds, setSelectedActiveIds] = useState<Set<string>>(new Set());
  const [selectedImportIds, setSelectedImportIds] = useState<Set<string>>(new Set());

  // Exam policy state
  const [examQuestionCount, setExamQuestionCount] = useState(10);
  const [passingScore, setPassingScore] = useState(80);
  const [examDurationMin, setExamDurationMin] = useState(30);

  // Quick-add question form
  const [newQText, setNewQText] = useState('');
  const [newOpts, setNewOpts] = useState(['', '', '', '']);
  const [newCorrectIdx, setNewCorrectIdx] = useState(0);
  const [newExplanation, setNewExplanation] = useState('');
  const [creatingQ, setCreatingQ] = useState(false);

  const loadSet = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<CourseQuestionSetResponse>(`/admin/courses/${courseId}/questions`);
      setData(res);
      setSelectedActiveIds(new Set(res.courseQuestions.filter((q) => q.isActive).map((q) => q.id)));
      setSelectedImportIds(new Set());
      setExamQuestionCount(res.course.examQuestionCount);
      setPassingScore(res.course.passingScore);
      setExamDurationMin(res.course.examDurationMin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดชุดข้อสอบของหลักสูตรได้');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadSet();
  }, [loadSet]);

  const toggleActiveId = (id: string) => {
    setSelectedActiveIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleImportId = (id: string) => {
    setSelectedImportIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveSet = async () => {
    if (!data) return;
    setSaving(true);
    setError('');
    try {
      await apiFetch(`/admin/courses/${courseId}/question-set`, {
        method: 'PATCH',
        body: JSON.stringify({
          activeQuestionIds: Array.from(selectedActiveIds),
          importQuestionIds: Array.from(selectedImportIds),
          examQuestionCount: Math.max(1, Number(examQuestionCount) || 1),
          passingScore: Math.min(100, Math.max(50, Number(passingScore) || 80)),
          examDurationMin: Math.min(180, Math.max(5, Number(examDurationMin) || 30)),
        }),
      });
      const totalSelected = selectedActiveIds.size + selectedImportIds.size;
      onSaved(
        `บันทึกชุดข้อสอบหลักสูตร ${data.course.code} เรียบร้อยแล้ว (เปิดใช้งาน ${totalSelected} ข้อ)`,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึกชุดข้อสอบไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText.trim() || newOpts.some((o) => !o.trim())) {
      setError('กรุณากรอกคำถามและตัวเลือก ก. ข. ค. ง. ให้ครบทั้ง 4 ข้อ');
      return;
    }
    setCreatingQ(true);
    setError('');
    try {
      await apiFetch('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          questionText: newQText.trim(),
          options: newOpts.map((o) => o.trim()),
          correctIndex: newCorrectIdx,
          explanation: newExplanation.trim() || undefined,
        }),
      });
      setNewQText('');
      setNewOpts(['', '', '', '']);
      setNewCorrectIdx(0);
      setNewExplanation('');
      setInnerTab('COURSE');
      await loadSet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เพิ่มข้อสอบใหม่ไม่สำเร็จ');
    } finally {
      setCreatingQ(false);
    }
  };

  const qSearch = search.trim().toLowerCase();
  const filteredCourseQs = (data?.courseQuestions || []).filter(
    (q) => !qSearch || q.questionText.toLowerCase().includes(qSearch),
  );
  const filteredOtherQs = (data?.otherCourseQuestions || []).filter(
    (q) =>
      !qSearch ||
      q.questionText.toLowerCase().includes(qSearch) ||
      (q.course?.code || '').toLowerCase().includes(qSearch),
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] max-w-3xl w-full shadow-2xl overflow-hidden my-6 flex flex-col max-h-[88vh]">
        <div className="h-1 w-full mrtc-crimson-stripe shrink-0" />

        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#D4D9E0] dark:border-[#2E3D70] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#0083FF] shrink-0" />
              <span className="truncate">
                เลือกชุดข้อสอบ: {data ? `${data.course.code} — ${data.course.title}` : 'กำลังโหลด...'}
              </span>
            </h3>
            <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
              ติ๊กเลือกข้อสอบที่ต้องการเปิดใช้ในหลักสูตร ดึงข้อสอบจากหลักสูตรอื่น หรือเพิ่มข้อสอบใหม่ได้ทันที
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5B6475] hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Exam Settings Strip */}
        {data && (
          <div className="px-6 py-3 bg-[#F5F7F9] dark:bg-[#101736] border-b border-[#D4D9E0] dark:border-[#2E3D70] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs shrink-0">
            <div>
              <label className="block text-[11px] font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                จำนวนข้อที่สุ่มสอบจริง (ข้อ)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={examQuestionCount}
                onChange={(e) => setExamQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#162049]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เกณฑ์คะแนนสอบผ่าน (%)
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#162049]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เวลาทำข้อสอบ (นาที)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={examDurationMin}
                onChange={(e) => setExamDurationMin(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#162049]"
              />
            </div>
          </div>
        )}

        {/* Inner Tabs */}
        <div className="px-6 pt-3 border-b border-[#D4D9E0] dark:border-[#2E3D70] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setInnerTab('COURSE')}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition ${
                innerTab === 'COURSE'
                  ? 'border-[#0083FF] text-[#0083FF]'
                  : 'border-transparent text-[#5B6475] dark:text-[#A6B2D3]'
              }`}
            >
              ข้อสอบในหลักสูตรนี้ ({selectedActiveIds.size}/{data?.courseQuestions.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('IMPORT')}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition inline-flex items-center gap-1 ${
                innerTab === 'IMPORT'
                  ? 'border-[#0083FF] text-[#0083FF]'
                  : 'border-transparent text-[#5B6475] dark:text-[#A6B2D3]'
              }`}
            >
              <CopyPlus className="w-3.5 h-3.5" />
              ดึงจากหลักสูตรอื่น ({selectedImportIds.size} เลือกเพิ่ม)
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('NEW')}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition inline-flex items-center gap-1 ${
                innerTab === 'NEW'
                  ? 'border-[#0083FF] text-[#0083FF]'
                  : 'border-transparent text-[#5B6475] dark:text-[#A6B2D3]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> เพิ่มข้อสอบใหม่
            </button>
          </div>

          {innerTab !== 'NEW' && (
            <div className="relative pb-2">
              <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-2.5 top-1/2 -translate-y-1/2 -mt-1" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาคำถาม..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-48"
              />
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
              กำลังโหลดคลังข้อสอบ...
            </div>
          ) : innerTab === 'COURSE' ? (
            <>
              {data && data.courseQuestions.length > 0 && (
                <div className="flex items-center justify-between text-xs pb-1">
                  <span className="text-[#5B6475] dark:text-[#A6B2D3]">
                    ติ๊กถูกหน้าข้อที่ต้องการให้ระบบสุ่มออกสอบในหลักสูตรนี้
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedActiveIds(new Set(data.courseQuestions.map((q) => q.id)))
                      }
                      className="text-[#0083FF] font-semibold hover:underline"
                    >
                      เลือกทั้งหมด
                    </button>
                    <span className="text-[#D4D9E0]">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedActiveIds(new Set())}
                      className="text-red-600 font-semibold hover:underline"
                    >
                      ยกเลิกทั้งหมด
                    </button>
                  </div>
                </div>
              )}

              {filteredCourseQs.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3] border border-dashed border-[#D4D9E0] dark:border-[#2E3D70] rounded-xl space-y-2">
                  <div>ยังไม่มีข้อสอบในหลักสูตรนี้</div>
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInnerTab('IMPORT')}
                      className="px-3 py-1.5 rounded-lg bg-[#214B9E]/10 text-[#214B9E] dark:text-[#66A3F0] font-semibold"
                    >
                      ดึงข้อสอบจากหลักสูตรอื่น
                    </button>
                    <button
                      type="button"
                      onClick={() => setInnerTab('NEW')}
                      className="px-3 py-1.5 rounded-lg bg-[#0083FF] text-white font-semibold"
                    >
                      + เพิ่มข้อสอบใหม่
                    </button>
                  </div>
                </div>
              ) : (
                filteredCourseQs.map((q, idx) => {
                  const checked = selectedActiveIds.has(q.id);
                  return (
                    <label
                      key={q.id}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition text-xs ${
                        checked
                          ? 'border-[#0083FF] bg-[#0083FF]/5 dark:bg-[#0083FF]/10'
                          : 'border-[#D4D9E0] dark:border-[#2E3D70] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleActiveId(q.id)}
                        className="mt-1 h-4 w-4 rounded accent-[#0083FF]"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                          {idx + 1}. {q.questionText}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                          {q.options.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={
                                oIdx === q.correctIndex
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : ''
                              }
                            >
                              {CHOICE_LABELS[oIdx]}. {opt}
                              {oIdx === q.correctIndex ? ' ✓' : ''}
                            </div>
                          ))}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </>
          ) : innerTab === 'IMPORT' ? (
            <>
              <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                เลือกข้อสอบจากคลังของหลักสูตรอื่นเพื่อคัดลอกมาร่วมในชุดข้อสอบของ{' '}
                <strong>{data?.course.code}</strong>
              </p>
              {filteredOtherQs.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                  ไม่มีข้อสอบในหลักสูตรอื่นให้ดึงเพิ่ม
                </div>
              ) : (
                filteredOtherQs.map((q) => {
                  const checked = selectedImportIds.has(q.id);
                  return (
                    <label
                      key={q.id}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition text-xs ${
                        checked
                          ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                          : 'border-[#D4D9E0] dark:border-[#2E3D70]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleImportId(q.id)}
                        className="mt-1 h-4 w-4 rounded accent-emerald-600"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#731B2F]/10 text-[#731B2F] dark:text-[#F1C4CE] text-[10px] font-bold">
                            จาก {q.course?.code}
                          </span>
                          <span className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                            {q.questionText}
                          </span>
                        </div>
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          เฉลย: {CHOICE_LABELS[q.correctIndex]}. {q.options[q.correctIndex]}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </>
          ) : (
            <form onSubmit={handleQuickCreateQuestion} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  คำถามปรนัย *
                </label>
                <textarea
                  rows={2}
                  required
                  value={newQText}
                  onChange={(e) => setNewQText(e.target.value)}
                  placeholder="พิมพ์โจทย์ข้อสอบ..."
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {newOpts.map((val, idx) => (
                  <div key={idx}>
                    <label className="block font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                      ตัวเลือก {CHOICE_LABELS[idx]}. *
                    </label>
                    <input
                      type="text"
                      required
                      value={val}
                      onChange={(e) => {
                        const next = [...newOpts];
                        next[idx] = e.target.value;
                        setNewOpts(next);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736]"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                    เฉลยข้อที่ถูกต้อง
                  </label>
                  <select
                    value={newCorrectIdx}
                    onChange={(e) => setNewCorrectIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736]"
                  >
                    {CHOICE_LABELS.map((lbl, idx) => (
                      <option key={idx} value={idx}>
                        ข้อ {lbl}.
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                    คำอธิบายเฉลย (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    value={newExplanation}
                    onChange={(e) => setNewExplanation(e.target.value)}
                    placeholder="เหตุผลประกอบเฉลย..."
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creatingQ}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                {creatingQ ? 'กำลังเพิ่มข้อสอบ...' : 'เพิ่มข้อสอบเข้าหลักสูตรนี้'}
              </button>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        {innerTab !== 'NEW' && (
          <div className="px-6 py-4 border-t border-[#D4D9E0] dark:border-[#2E3D70] bg-[#F5F7F9] dark:bg-[#101736] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
              ชุดข้อสอบที่เปิดใช้:{' '}
              <strong className="text-[#131D42] dark:text-[#F1F4F9]">
                {selectedActiveIds.size + selectedImportIds.size} ข้อ
              </strong>{' '}
              (สุ่มสอบ {examQuestionCount} ข้อ • เกณฑ์ผ่าน {passingScore}%)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] text-xs font-medium"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveSet}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'กำลังบันทึก...' : 'บันทึกชุดข้อสอบและเกณฑ์สอบ'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
