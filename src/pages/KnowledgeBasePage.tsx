import React, { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { apiFetch } from '../api/client';
import { KnowledgeArticle } from '../types';

const CATEGORIES = [
  { id: 'ALL', label: 'ทั้งหมด' },
  { id: 'MANUAL', label: 'คู่มือการใช้งาน' },
  { id: 'LAW', label: 'กฎหมายและระเบียบ' },
  { id: 'TECHNICAL', label: 'เทคนิค / รหัส ว.' },
  { id: 'FAQ', label: 'คำถามที่พบบ่อย' },
];

export const KnowledgeBasePage: React.FC = () => {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [selected, setSelected] = useState<KnowledgeArticle | null>(null);
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (category !== 'ALL') params.set('category', category);
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

    apiFetch<KnowledgeArticle[]>(`/portal/knowledge?${params.toString()}`)
      .then((data) => {
        setArticles(data);
        setSelected((prev) => (prev && data.some((d) => d.id === prev.id) ? prev : data[0] || null));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดคลังความรู้ได้'))
      .finally(() => setLoading(false));
  }, [category, debouncedSearch]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-b border-slate-200 pb-5 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-rtp-navy flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-rtp-maroon" /> คลังความรู้และคู่มือการใช้งาน MRTC
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            รวบรวมคู่มือการสมัครสมาชิก กฎหมาย พ.ร.บ. วิทยุคมนาคม ตารางรหัส ว. และคำถามที่พบบ่อย
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  category === c.id
                    ? 'bg-rtp-maroon text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-rtp-maroon'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="relative md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาบทความ คู่มือ รหัส ว...."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-rtp-maroon focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">กำลังโหลดคลังความรู้...</div>
      ) : articles.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5">
            {articles.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelected(art)}
                className={`w-full text-left p-4 rounded-2xl border transition ${
                  selected?.id === art.id
                    ? 'bg-red-50/70 border-rtp-maroon'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 mb-1.5">
                  {art.category}
                </span>
                <div className="font-bold text-sm text-slate-900">{art.title}</div>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{art.summary}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8">
            {selected && (
              <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-rtp-maroon/10 text-rtp-maroon">
                  {selected.category}
                </span>
                <h2 className="text-xl font-bold text-rtp-navy">{selected.title}</h2>
                <p className="text-sm text-slate-600 pb-4 border-b border-slate-100">
                  {selected.summary}
                </p>
                <div className="text-sm text-slate-700 leading-7 whitespace-pre-line">
                  {selected.content}
                </div>
              </article>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
