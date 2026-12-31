import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../../api/client';

interface QuestionSetRow {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  examSetName: string;
  totalQuestions: number;
  activeQuestions: number;
  latestUpdatedAt: string;
}

interface CourseOption {
  id: string;
  code: string;
  title: string;
}

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export const AdminQuestionSetsPage: React.FC = () => {
  const navigate = useNavigate();
  const [sets, setSets] = useState<QuestionSetRow[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Create New Exam Set Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [savingNew, setSavingNew] = useState(false);
  const [newForm, setNewForm] = useState({
    courseId: '',
    examSetName: 'ชุดที่ 2',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    explanation: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        ...(courseFilter !== 'ALL' ? { courseId: courseFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const [setsRes, coursesRes] = await Promise.all([
        apiFetch<QuestionSetRow[]>(`/admin/question-sets?${qs.toString()}`),
        apiFetch<CourseOption[]>('/admin/courses'),
      ]);
      setSets(setsRes);
      setCourses(coursesRes);
      setNewForm((prev) =>
        prev.courseId || coursesRes.length === 0 ? prev : { ...prev, courseId: coursesRes[0].id },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายการชุดข้อสอบได้');
    } finally {
      setLoading(false);
    }
  }, [courseFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleSet = async (row: QuestionSetRow) => {
    const key = `${row.courseId}::${row.examSetName}`;
    setBusyKey(key);
    setMessage('');
    setError('');
    const nextActive = row.activeQuestions === 0;
    try {
      await apiFetch(`/admin/question-sets/${row.courseId}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ examSetName: row.examSetName, isActive: nextActive }),
      });
      setMessage(
        `${nextActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'} ${row.examSetName} (${row.courseCode}) เรียบร้อยแล้ว`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถเปลี่ยนสถานะชุดข้อสอบได้');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteSet = async (row: QuestionSetRow) => {
    if (
      !window.confirm(
        `ยืนยันการลบ "${row.examSetName}" ของหลักสูตร ${row.courseCode} ทั้งชุด (${row.totalQuestions} ข้อ)?`,
      )
    ) {
      return;
    }
    const key = `${row.courseId}::${row.examSetName}`;
    setBusyKey(key);
    setMessage('');
    setError('');
    try {
      await apiFetch(
        `/admin/question-sets/${row.courseId}?setName=${encodeURIComponent(row.examSetName)}`,
        { method: 'DELETE' },
      );
      setMessage(`ลบชุดข้อสอบ "${row.examSetName}" เรียบร้อยแล้ว`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบชุดข้อสอบได้');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateNewSet = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const opts = [newForm.opt0, newForm.opt1, newForm.opt2, newForm.opt3].map((o) => o.trim());
    if (!newForm.courseId || !newForm.examSetName.trim() || !newForm.questionText.trim() || opts.some((o) => !o)) {
      setError('กรุณากรอกชื่อชุดข้อสอบ คำถามข้อแรก และตัวเลือก ก. ข. ค. ง. ให้ครบถ้วน');
      return;
    }

    setSavingNew(true);
    try {
      await apiFetch('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          courseId: newForm.courseId,
          examSetName: newForm.examSetName.trim(),
          questionText: newForm.questionText.trim(),
          options: opts,
          correctIndex: newForm.correctIndex,
          explanation: newForm.explanation.trim() || undefined,
        }),
      });
      setCreateOpen(false);
      navigate(
        `/admin/questions/sets/${newForm.courseId}?set=${encodeURIComponent(newForm.examSetName.trim())}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถสร้างชุดข้อสอบใหม่ได้');
    } finally {
      setSavingNew(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs text-[#0B101E] dark:text-[#F1F4F9] focus:outline-none focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF]';

  const totalAllQuestions = sets.reduce((sum, s) => sum + s.totalQuestions, 0);

  return (
    <div className="space-y-5">
      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#0083FF]" />
            รายการชุดข้อสอบปรนัย ({sets.length} ชุด • รวม {totalAllQuestions} ข้อ)
          </h2>
          <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
            จัดกลุ่มข้อสอบเป็นรายชุด (เช่น ชุดที่ 1 มี 10 ข้อ) คลิกปุ่ม &ldquo;แก้ไข&rdquo; เพื่อจัดการข้อสอบภายในแต่ละชุด
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
          >
            <option value="ALL">ทุกหลักสูตร ({courses.length})</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อชุด / หลักสูตร..."
              className="pl-8 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-52"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setNewForm((prev) => ({
                ...prev,
                examSetName: `ชุดที่ ${sets.length + 1}`,
                questionText: '',
                opt0: '',
                opt1: '',
                opt2: '',
                opt3: '',
                explanation: '',
              }));
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> สร้างชุดข้อสอบใหม่
          </button>
        </div>
      </div>

      {/* Exam Sets Table List */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs text-left">
            <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <tr>
                <th className="py-3 px-4 font-semibold w-[22%]">ชุดข้อสอบ</th>
                <th className="py-3 px-4 font-semibold w-[36%]">หลักสูตรที่ผูกไว้</th>
                <th className="py-3 px-3 font-semibold text-center w-[15%]">จำนวนข้อสอบ</th>
                <th className="py-3 px-3 font-semibold text-center w-[11%]">สถานะ</th>
                <th className="py-3 px-4 font-semibold text-right w-[16%]">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D9E0]/70 dark:divide-[#2E3D70]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    กำลังโหลดรายการชุดข้อสอบ...
                  </td>
                </tr>
              ) : sets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    ยังไม่มีชุดข้อสอบที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                sets.map((row) => {
                  const key = `${row.courseId}::${row.examSetName}`;
                  const editUrl = `/admin/questions/sets/${row.courseId}?set=${encodeURIComponent(row.examSetName)}`;
                  const isActive = row.activeQuestions > 0;

                  return (
                    <tr
                      key={key}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                    >
                      <td className="py-3.5 px-4 align-middle">
                        <Link
                          to={editUrl}
                          className="font-bold text-sm text-[#131D42] dark:text-[#F1F4F9] hover:text-[#0083FF] flex items-center gap-2 transition"
                        >
                          <span className="h-8 w-8 rounded-xl bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] flex items-center justify-center shrink-0">
                            <ClipboardList className="w-4 h-4" />
                          </span>
                          <span>{row.examSetName}</span>
                        </Link>
                      </td>

                      <td className="py-3.5 px-4 align-middle">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#731B2F] text-white text-[10px] font-bold">
                          {row.courseCode}
                        </span>
                        <div className="font-medium text-[#0B101E] dark:text-[#F1F4F9] mt-1 line-clamp-1">
                          {row.courseTitle}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-middle text-center">
                        <div className="font-bold text-sm text-[#131D42] dark:text-[#F1F4F9]">
                          มี {row.totalQuestions} ข้อ
                        </div>
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          เปิดใช้ {row.activeQuestions} ข้อ
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-middle text-center">
                        {isActive ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-[11px]">
                            เปิดใช้งาน
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-semibold text-[11px]">
                            ปิดใช้งาน
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-middle text-right">
                        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <Link
                            to={editUrl}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
                          >
                            <Pencil className="w-3.5 h-3.5" /> แก้ไข
                          </Link>
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={() => handleToggleSet(row)}
                            className="p-1.5 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] hover:border-[#0083FF] text-[#5B6475] dark:text-[#A6B2D3]"
                            title={isActive ? 'ปิดใช้งานชุดข้อสอบนี้' : 'เปิดใช้งานชุดข้อสอบนี้'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={() => handleDeleteSet(row)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl"
                            title="ลบชุดข้อสอบทั้งชุด"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create New Exam Set Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateNewSet}
            className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] max-w-xl w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <h3 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9]">
                สร้างชุดข้อสอบใหม่พร้อมคำถามข้อแรก
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-[#5B6475] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  หลักสูตร *
                </label>
                <select
                  value={newForm.courseId}
                  onChange={(e) => setNewForm({ ...newForm, courseId: e.target.value })}
                  className={inputClass}
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  ชื่อชุดข้อสอบ * (เช่น ชุดที่ 2)
                </label>
                <input
                  type="text"
                  required
                  value={newForm.examSetName}
                  onChange={(e) => setNewForm({ ...newForm, examSetName: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                คำถามข้อที่ 1 ในชุดนี้ *
              </label>
              <textarea
                rows={2}
                required
                value={newForm.questionText}
                onChange={(e) => setNewForm({ ...newForm, questionText: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['opt0', 'opt1', 'opt2', 'opt3'] as const).map((field, idx) => (
                <div key={field}>
                  <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                    ตัวเลือก {CHOICE_LABELS[idx]}. *
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm[field]}
                    onChange={(e) => setNewForm({ ...newForm, [field]: e.target.value })}
                    className={inputClass}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  เฉลยข้อที่ถูกต้อง
                </label>
                <select
                  value={newForm.correctIndex}
                  onChange={(e) => setNewForm({ ...newForm, correctIndex: Number(e.target.value) })}
                  className={inputClass}
                >
                  {CHOICE_LABELS.map((lbl, idx) => (
                    <option key={idx} value={idx}>
                      ข้อ {lbl}.
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  คำอธิบายเฉลย (ไม่บังคับ)
                </label>
                <input
                  type="text"
                  value={newForm.explanation}
                  onChange={(e) => setNewForm({ ...newForm, explanation: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D4D9E0] dark:border-[#2E3D70]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] text-xs font-medium"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingNew}
                className="px-5 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingNew ? 'กำลังสร้างชุดข้อสอบ...' : 'สร้างชุดและเปิดหน้าเพิ่มข้อสอบ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
