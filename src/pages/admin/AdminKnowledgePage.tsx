import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { KnowledgeArticle } from '../../types';

export const AdminKnowledgePage: React.FC = () => {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('MANUAL');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<KnowledgeArticle[]>('/admin/knowledge');
      setArticles(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดบทความคลังความรู้ได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await apiFetch('/admin/knowledge', {
        method: 'POST',
        body: JSON.stringify({ title, summary, content, category }),
      });
      setTitle('');
      setSummary('');
      setContent('');
      setMessage('เพิ่มบทความคลังความรู้เรียบร้อยแล้ว');
      await loadArticles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถเพิ่มบทความได้');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('ยืนยันการลบบทความคลังความรู้นี้?')) return;
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/knowledge/${id}`, { method: 'DELETE' });
      setMessage('ลบบทความคลังความรู้แล้ว');
      await loadArticles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบบทความได้');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-5 bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-3.5 h-fit"
      >
        <h2 className="text-sm font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#0083FF]" /> เพิ่มบทความคลังความรู้ / คู่มือ / กฎหมาย กสทช.
        </h2>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">หมวดหมู่</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
          >
            <option value="MANUAL">คู่มือการใช้งาน (MANUAL)</option>
            <option value="LAW">กฎหมายและระเบียบ กสทช. (LAW)</option>
            <option value="TECHNICAL">ข้อมูลเทคนิควิทยุสื่อสาร (TECHNICAL)</option>
            <option value="FAQ">คำถามที่พบบ่อย (FAQ)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">หัวข้อบทความ</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">คำอธิบายย่อ</label>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">เนื้อหาบทความ</label>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold transition disabled:opacity-60"
        >
          {saving ? 'กำลังบันทึก...' : 'เผยแพร่บทความเข้าสู่คลังความรู้'}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        <div className="text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-[#0083FF]" /> บทความคลังความรู้ทั้งหมด ({articles.length})
        </div>

        {loading ? (
          <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-8 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
            กำลังโหลดบทความ...
          </div>
        ) : (
          articles.map((art) => (
            <div
              key={art.id}
              className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-4 shadow-sm flex items-start justify-between gap-3"
            >
              <div className="space-y-1 text-xs">
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] font-semibold text-[10px]">
                  {art.category}
                </span>
                <div className="font-bold text-sm text-[#0B101E] dark:text-[#F1F4F9]">{art.title}</div>
                <div className="text-[#5B6475] dark:text-[#A6B2D3]">{art.summary}</div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(art.id)}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition shrink-0"
                title="ลบบทความ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
