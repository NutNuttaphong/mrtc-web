import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardList, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';

interface SetQuestionItem {
  id: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation?: string | null;
  isActive: boolean;
}

interface QuestionSetDetailResponse {
  course: {
    id: string;
    code: string;
    title: string;
    examQuestionCount: number;
    passingScore: number;
  };
  examSetName: string;
  items: SetQuestionItem[];
}

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export const AdminQuestionSetEditPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();
  const setName = searchParams.get('set') || 'ชุดที่ 1';

  const [data, setData] = useState<QuestionSetDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    explanation: '',
  });

  const loadSet = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<QuestionSetDetailResponse>(
        `/admin/question-sets/${courseId}/items?setName=${encodeURIComponent(setName)}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อสอบในชุดนี้ได้');
    } finally {
      setLoading(false);
    }
  }, [courseId, setName]);

  useEffect(() => {
    loadSet();
  }, [loadSet]);

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    const options = [form.opt0, form.opt1, form.opt2, form.opt3].map((o) => o.trim());
    if (!form.questionText.trim() || options.some((o) => !o)) {
      setError('กรุณากรอกคำถามและตัวเลือก ก. ข. ค. ง. ให้ครบทั้ง 4 ข้อ');
      return;
    }

    setSaving(true);
    setMessage('');
    setError('');
    try {
      await apiFetch('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          examSetName: setName,
          questionText: form.questionText.trim(),
          options,
          correctIndex: form.correctIndex,
          explanation: form.explanation.trim() || undefined,
        }),
      });
      setForm({
        questionText: '',
        opt0: '',
        opt1: '',
        opt2: '',
        opt3: '',
        correctIndex: 0,
        explanation: '',
      });
      setMessage(`เพิ่มข้อสอบใหม่เข้า "${setName}" เรียบร้อยแล้ว`);
      await loadSet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เพิ่มข้อสอบไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!window.confirm('ยืนยันการลบข้อสอบข้อนี้?')) return;
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/questions/${id}`, { method: 'DELETE' });
      setMessage('ลบข้อสอบออกจากชุดเรียบร้อยแล้ว');
      await loadSet();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ลบข้อสอบไม่สำเร็จ');
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs text-[#0B101E] dark:text-[#F1F4F9] focus:outline-none focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF]';

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-[#5B6475] dark:text-[#A6B2D3]">
        กำลังโหลดรายการข้อสอบในชุด...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/questions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#214B9E] dark:text-[#66A3F0] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> กลับรายการชุดข้อสอบทั้งหมด
        </Link>
        {data && (
          <Link
            to={`/admin/courses/${data.course.id}/edit`}
            className="text-xs font-semibold text-[#0083FF] hover:underline"
          >
            ไปหน้าแก้ไขหลักสูตร {data.course.code} →
          </Link>
        )}
      </div>

      {/* Set Summary Header */}
      {data && (
        <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] overflow-hidden shadow-sm">
          <div className="h-1 w-full mrtc-crimson-stripe" />
          <div className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] flex items-center justify-center shrink-0">
                <ClipboardList className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#731B2F] text-white text-[10px] font-bold">
                    {data.course.code}
                  </span>
                  <span className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                    {data.course.title}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#131D42] dark:text-[#F1F4F9] mt-0.5">
                  {data.examSetName} — มีทั้งหมด {data.items.length} ข้อ
                </h2>
              </div>
            </div>
          </div>
        </div>
      )}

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Add Question Form */}
        <form
          onSubmit={handleAddQuestion}
          className="lg:col-span-4 bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-3 h-fit"
        >
          <h3 className="font-bold text-sm text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#0083FF]" /> เพิ่มข้อสอบเข้า &ldquo;{setName}&rdquo;
          </h3>

          <div>
            <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              คำถาม *
            </label>
            <textarea
              rows={2}
              required
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              placeholder="พิมพ์คำถามปรนัย..."
              className={inputClass}
            />
          </div>

          {(['opt0', 'opt1', 'opt2', 'opt3'] as const).map((field, idx) => (
            <div key={field}>
              <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                ตัวเลือก {CHOICE_LABELS[idx]}. *
              </label>
              <input
                type="text"
                required
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                className={inputClass}
              />
            </div>
          ))}

          <div>
            <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              คำตอบที่ถูกต้อง
            </label>
            <select
              value={form.correctIndex}
              onChange={(e) => setForm({ ...form, correctIndex: Number(e.target.value) })}
              className={inputClass}
            >
              {CHOICE_LABELS.map((lbl, idx) => (
                <option key={idx} value={idx}>
                  ข้อ {lbl}. (ตัวเลือกที่ {idx + 1})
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
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
          >
            {saving ? 'กำลังบันทึก...' : '+ เพิ่มข้อสอบเข้าชุดนี้'}
          </button>
        </form>

        {/* Right: Table List of Questions in Set */}
        <div className="lg:col-span-8 bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden h-fit">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
                <tr>
                  <th className="py-3 px-4 w-14 text-center font-semibold">ข้อ</th>
                  <th className="py-3 px-4 font-semibold">คำถามและตัวเลือก ก. ข. ค. ง.</th>
                  <th className="py-3 px-3 w-24 text-center font-semibold">สถานะ</th>
                  <th className="py-3 px-4 w-16 text-right font-semibold">ลบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4D9E0]/60 dark:divide-[#2E3D70]">
                {!data || data.items.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                      ยังไม่มีข้อสอบในชุดนี้ กรุณาเพิ่มข้อสอบจากฟอร์มด้านซ้าย
                    </td>
                  </tr>
                ) : (
                  data.items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 text-center font-bold text-[#131D42] dark:text-[#F1F4F9] align-top">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 align-top space-y-1.5">
                        <div className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                          {item.questionText}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                          {item.options.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={
                                oIdx === item.correctIndex
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : ''
                              }
                            >
                              {CHOICE_LABELS[oIdx]}. {opt}
                              {oIdx === item.correctIndex ? ' ✓' : ''}
                            </div>
                          ))}
                        </div>
                        {item.explanation && (
                          <div className="text-[11px] text-[#214B9E] dark:text-[#66A3F0]">
                            คำอธิบาย: {item.explanation}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-center align-top">
                        {item.isActive ? (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-semibold">
                            เปิดใช้
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-[10px] font-semibold">
                            ปิดใช้
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right align-top">
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(item.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg"
                          title="ลบข้อสอบ"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
