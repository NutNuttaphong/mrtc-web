import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { KnowledgeArticle } from '../../types';

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  MANUAL: {
    label: 'คู่มือการใช้งาน',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  },
  LAW: {
    label: 'กฎหมาย กสทช.',
    badgeClass: 'bg-[#731B2F]/10 text-[#731B2F] dark:bg-[#B03553]/25 dark:text-[#F1C4CE]',
  },
  TECHNICAL: {
    label: 'เทคนิควิทยุ / รหัส ว.',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  FAQ: {
    label: 'คำถามที่พบบ่อย',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
};

export const AdminKnowledgePage: React.FC = () => {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    category: 'MANUAL',
    title: '',
    summary: '',
    content: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError('');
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

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ category: 'MANUAL', title: '', summary: '', content: '' });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (art: KnowledgeArticle) => {
    setEditingId(art.id);
    setForm({
      category: art.category || 'MANUAL',
      title: art.title,
      summary: art.summary,
      content: art.content,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      if (editingId) {
        await apiFetch(`/admin/knowledge/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        setMessage('บันทึกการแก้ไขบทความคลังความรู้เรียบร้อยแล้ว');
      } else {
        await apiFetch('/admin/knowledge', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setMessage('เพิ่มบทความเข้าสู่คลังความรู้เรียบร้อยแล้ว');
      }
      setModalOpen(false);
      await loadArticles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกบทความได้');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (art: KnowledgeArticle) => {
    if (!window.confirm(`ยืนยันการลบบทความ "${art.title}"?`)) return;
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/knowledge/${art.id}`, { method: 'DELETE' });
      setMessage('ลบบทความคลังความรู้เรียบร้อยแล้ว');
      await loadArticles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบบทความได้');
    }
  };

  const q = search.trim().toLowerCase();
  const filteredArticles = articles.filter((art) => {
    if (categoryFilter !== 'ALL' && art.category !== categoryFilter) return false;
    if (!q) return true;
    return (
      art.title.toLowerCase().includes(q) ||
      art.summary.toLowerCase().includes(q) ||
      art.content.toLowerCase().includes(q)
    );
  });

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs text-[#0B101E] dark:text-[#F1F4F9] focus:outline-none focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF]';

  return (
    <div className="space-y-5">
      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && !modalOpen && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#0083FF]" />
              คลังความรู้ คู่มือ และกฎหมาย กสทช. ({filteredArticles.length} / {articles.length} บทความ)
            </h2>
            <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
              จัดการบทความคู่มือการใช้วิทยุสื่อสาร ตารางรหัส ว. ข้อกฎหมาย กสทช. และคำถามที่พบบ่อยที่แสดงหน้าเว็บสาธารณะ
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> เพิ่มบทความใหม่
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D4D9E0]/60 dark:border-[#2E3D70]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                categoryFilter === 'ALL'
                  ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                  : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3]'
              }`}
            >
              ทุกหมวดหมู่ ({articles.length})
            </button>
            {Object.entries(CATEGORY_META).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  categoryFilter === key
                    ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                    : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3]'
                }`}
              >
                {meta.label} ({articles.filter((a) => a.category === key).length})
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาหัวข้อ / เนื้อหาบทความ..."
              className="pl-8 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-60"
            />
          </div>
        </div>
      </div>

      {/* Knowledge Base Table List */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs text-left">
            <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <tr>
                <th className="py-3 px-4 w-14 text-center font-semibold">ลำดับ</th>
                <th className="py-3 px-3 w-40 font-semibold">หมวดหมู่</th>
                <th className="py-3 px-4 font-semibold">หัวข้อบทความ / คำอธิบายย่อ</th>
                <th className="py-3 px-3 w-32 text-center font-semibold">วันที่เผยแพร่</th>
                <th className="py-3 px-4 w-36 text-right font-semibold">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D9E0]/70 dark:divide-[#2E3D70]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    กำลังโหลดบทความคลังความรู้...
                  </td>
                </tr>
              ) : filteredArticles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                filteredArticles.map((art, idx) => {
                  const meta = CATEGORY_META[art.category] || {
                    label: art.category,
                    badgeClass: 'bg-slate-100 text-slate-700',
                  };
                  return (
                    <tr
                      key={art.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                    >
                      <td className="py-3.5 px-4 text-center font-bold text-[#131D42] dark:text-[#F1F4F9] align-middle">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-3 align-middle">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full font-semibold text-[11px] whitespace-nowrap ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-middle">
                        <div className="font-bold text-[13px] text-[#131D42] dark:text-[#F1F4F9]">
                          {art.title}
                        </div>
                        <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] mt-0.5 line-clamp-1">
                          {art.summary}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center text-[#5B6475] dark:text-[#A6B2D3] align-middle whitespace-nowrap">
                        {art.createdAt
                          ? new Date(art.createdAt).toLocaleDateString('th-TH', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right align-middle">
                        <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(art)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
                          >
                            <Pencil className="w-3.5 h-3.5" /> แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(art)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl transition"
                            title="ลบบทความ"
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

      {/* Create / Edit Article Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <h3 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0083FF]" />
                {editingId ? 'แก้ไขบทความคลังความรู้' : 'เพิ่มบทความคลังความรู้ / คู่มือ / กฎหมาย กสทช.'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#5B6475] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                หมวดหมู่ *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              >
                <option value="MANUAL">คู่มือการใช้งาน (MANUAL)</option>
                <option value="LAW">กฎหมายและระเบียบ กสทช. (LAW)</option>
                <option value="TECHNICAL">ข้อมูลเทคนิควิทยุสื่อสาร / รหัส ว. (TECHNICAL)</option>
                <option value="FAQ">คำถามที่พบบ่อย (FAQ)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                หัวข้อบทความ *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                คำอธิบายย่อ *
              </label>
              <input
                type="text"
                required
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เนื้อหาบทความ *
              </label>
              <textarea
                rows={7}
                required
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D4D9E0] dark:border-[#2E3D70]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] text-xs font-medium"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'เผยแพร่บทความ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
