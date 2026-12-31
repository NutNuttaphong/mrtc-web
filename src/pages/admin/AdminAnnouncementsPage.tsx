import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Announcement } from '../../types';

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  NEWS: {
    label: 'ข่าวประชาสัมพันธ์',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  },
  SCHEDULE: {
    label: 'ตารางสอบ / ปิดระบบ',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  REGULATION: {
    label: 'ระเบียบ / แนวทาง',
    badgeClass: 'bg-[#731B2F]/10 text-[#731B2F] dark:bg-[#B03553]/25 dark:text-[#F1C4CE]',
  },
  SYSTEM: {
    label: 'ประกาศระบบ',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
};

export const AdminAnnouncementsPage: React.FC = () => {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    category: 'NEWS',
    summary: '',
    content: '',
    isPinned: false,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<Announcement[]>('/portal/announcements');
      setItems(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข่าวสารและประกาศได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ title: '', category: 'NEWS', summary: '', content: '', isPinned: false });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item: Announcement) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category || 'NEWS',
      summary: item.summary,
      content: item.content,
      isPinned: Boolean(item.isPinned),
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
        await apiFetch(`/admin/announcements/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        setMessage('บันทึกการแก้ไขข่าวสารและประกาศเรียบร้อยแล้ว');
      } else {
        await apiFetch('/admin/announcements', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setMessage('เผยแพร่ข่าวสารและประกาศใหม่เรียบร้อยแล้ว');
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกประกาศได้');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (item: Announcement) => {
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/announcements/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned: !item.isPinned }),
      });
      setMessage(!item.isPinned ? 'ปักหมุดประกาศไว้ด้านบนหน้าแรกแล้ว' : 'ยกเลิกการปักหมุดประกาศแล้ว');
      await loadAnnouncements();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถปรับสถานะปักหมุดได้');
    }
  };

  const handleDelete = async (item: Announcement) => {
    if (!window.confirm(`ยืนยันการลบประกาศ "${item.title}"?`)) return;
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/announcements/${item.id}`, { method: 'DELETE' });
      setMessage('ลบข่าวสารและประกาศเรียบร้อยแล้ว');
      await loadAnnouncements();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบประกาศได้');
    }
  };

  const q = search.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q)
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
              <Megaphone className="w-5 h-5 text-[#0083FF]" />
              ข่าวสารและประกาศทั้งหมด ({filteredItems.length} / {items.length} รายการ)
            </h2>
            <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
              เผยแพร่ข่าวประชาสัมพันธ์ ตารางการสอบ ปักหมุดประกาศสำคัญ และระเบียบกองตำรวจสื่อสารบนหน้าแรก
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> เพิ่มข่าวสาร / ประกาศใหม่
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
              ทุกหมวดหมู่ ({items.length})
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
                {meta.label} ({items.filter((i) => i.category === key).length})
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาหัวข้อ / เนื้อหาประกาศ..."
              className="pl-8 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-60"
            />
          </div>
        </div>
      </div>

      {/* Announcements Table List */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs text-left">
            <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <tr>
                <th className="py-3 px-4 w-14 text-center font-semibold">ลำดับ</th>
                <th className="py-3 px-3 w-40 font-semibold">หมวดหมู่</th>
                <th className="py-3 px-4 font-semibold">หัวข้อประกาศ / สรุปย่อ</th>
                <th className="py-3 px-3 w-32 text-center font-semibold">วันที่เผยแพร่</th>
                <th className="py-3 px-4 w-44 text-right font-semibold">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D9E0]/70 dark:divide-[#2E3D70]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    กำลังโหลดข่าวสารและประกาศ...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    ไม่พบข่าวสารหรือประกาศที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const meta = CATEGORY_META[item.category] || {
                    label: item.category,
                    badgeClass: 'bg-slate-100 text-slate-700',
                  };
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                    >
                      <td className="py-3.5 px-4 text-center font-bold text-[#131D42] dark:text-[#F1F4F9] align-middle">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-3 align-middle">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full font-semibold text-[11px] whitespace-nowrap ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-middle">
                        <div className="font-bold text-[13px] text-[#131D42] dark:text-[#F1F4F9]">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] mt-0.5 line-clamp-1">
                          {item.summary}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center text-[#5B6475] dark:text-[#A6B2D3] align-middle whitespace-nowrap">
                        {item.publishedAt
                          ? new Date(item.publishedAt).toLocaleDateString('th-TH', {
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
                            onClick={() => handleTogglePin(item)}
                            className={`p-1.5 rounded-xl border transition ${
                              item.isPinned
                                ? 'bg-[#731B2F]/10 border-[#731B2F]/30 text-[#731B2F] dark:text-[#F1C4CE]'
                                : 'border-[#D4D9E0] dark:border-[#2E3D70] text-[#5B6475] dark:text-[#A6B2D3] hover:border-[#0083FF]'
                            }`}
                            title={item.isPinned ? 'ยกเลิกปักหมุด' : 'ปักหมุดไว้ด้านบนหน้าแรก'}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
                          >
                            <Pencil className="w-3.5 h-3.5" /> แก้ไข
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl transition"
                            title="ลบประกาศ"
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

      {/* Create / Edit Announcement Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <h3 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#0083FF]" />
                {editingId ? 'แก้ไขข่าวสาร / ประกาศ' : 'เพิ่มข่าวสาร / ประกาศใหม่'}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  หมวดหมู่ *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={inputClass}
                >
                  <option value="NEWS">NEWS (ข่าวประชาสัมพันธ์)</option>
                  <option value="SCHEDULE">SCHEDULE (ตารางสอบ / ปิดระบบ)</option>
                  <option value="REGULATION">REGULATION (ระเบียบ / แนวทาง)</option>
                  <option value="SYSTEM">SYSTEM (ประกาศระบบ)</option>
                </select>
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPinned}
                    onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#731B2F]"
                  />
                  ปักหมุดประกาศไว้ด้านบนหน้าแรก
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                หัวข้อประกาศ *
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
                สรุปสั้นๆ *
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
                เนื้อหาประกาศโดยละเอียด *
              </label>
              <textarea
                rows={6}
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
                {saving ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'เผยแพร่ประกาศ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
