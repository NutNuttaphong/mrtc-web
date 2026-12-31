import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Radio, Search, XCircle } from 'lucide-react';
import { apiFetch } from '../../api/client';

interface AdminRadioRow {
  id: string;
  brand: string;
  model: string;
  serialNumber: string;
  nbtcNumber: string;
  frequencyBand: string;
  networkName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  officerRemark?: string | null;
  ownerFullName: string;
  ownerUsername: string;
  ownerOrganization: string;
  createdAt: string;
}

interface PaginatedRadios {
  items: AdminRadioRow[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

const STATUS_TABS = [
  { key: 'ALL', label: 'ทุกสถานะ' },
  { key: 'PENDING', label: 'รอตรวจสอบ' },
  { key: 'APPROVED', label: 'อนุมัติแล้ว' },
  { key: 'REJECTED', label: 'ไม่อนุมัติ' },
];

export const AdminRadiosPage: React.FC = () => {
  const [data, setData] = useState<PaginatedRadios | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadRadios = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await apiFetch<PaginatedRadios>(`/admin/radios?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดคำขอทะเบียนเครื่องวิทยุได้');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    loadRadios();
  }, [loadRadios]);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/radios/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          officerRemark:
            remarks[id]?.trim() ||
            (status === 'APPROVED'
              ? 'ตรวจสอบหมายเลข กสทช. ถูกต้อง อนุญาตเข้าร่วมข่าย'
              : 'ข้อมูลหมายเลขเครื่องหรือทะเบียน กสทช. ไม่ครบถ้วน'),
        }),
      });
      setMessage(
        `บันทึกผลการพิจารณาคำขอ (${status === 'APPROVED' ? 'อนุมัติแล้ว' : 'ไม่อนุมัติ'}) เรียบร้อยแล้ว`,
      );
      await loadRadios();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกผลการพิจารณาได้');
    } finally {
      setBusyId(null);
    }
  };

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
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <Radio className="w-5 h-5 text-[#0083FF]" />
              ทะเบียนคำขอเครื่องวิทยุสื่อสาร กสทช. ({data?.meta.total ?? 0} รายการ)
            </h2>
            <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
              ตรวจสอบหมายเลขเครื่อง (Serial Number) และหมายเลขทะเบียน กสทช. เพื่ออนุมัติเข้าร่วมข่ายสื่อสาร
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D4D9E0]/60 dark:border-[#2E3D70]">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setPage(1);
                  setStatusFilter(t.key);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  statusFilter === t.key
                    ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                    : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="ค้นหายี่ห้อ, รุ่น, Serial, กสทช., ข่าย..."
              className="pl-8 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-64"
            />
          </div>
        </div>
      </div>

      {/* Radio Equipment Table List */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-xs text-left">
            <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <tr>
                <th className="py-3 px-4 w-12 text-center font-semibold">ลำดับ</th>
                <th className="py-3 px-4 w-[24%] font-semibold">เครื่องวิทยุ / หมายเลข กสทช.</th>
                <th className="py-3 px-3 w-[20%] font-semibold">ผู้ยื่นคำขอ / สังกัด</th>
                <th className="py-3 px-3 w-[20%] font-semibold">ข่ายที่ขอเข้าร่วม / หมายเหตุ</th>
                <th className="py-3 px-3 w-28 text-center font-semibold">สถานะ</th>
                <th className="py-3 px-4 w-[24%] text-right font-semibold">พิจารณาคำขอ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D9E0]/70 dark:divide-[#2E3D70]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    กำลังโหลดทะเบียนเครื่องวิทยุสื่อสาร...
                  </td>
                </tr>
              ) : (data?.items.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    ยังไม่มีคำขอลงทะเบียนเครื่องวิทยุสื่อสาร (กสทช.) ที่ตรงตามเงื่อนไข
                  </td>
                </tr>
              ) : (
                data?.items.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                  >
                    <td className="py-3.5 px-4 text-center font-bold text-[#131D42] dark:text-[#F1F4F9] align-middle">
                      {(page - 1) * 15 + idx + 1}
                    </td>

                    <td className="py-3.5 px-4 align-middle space-y-0.5">
                      <div className="font-bold text-[13px] text-[#131D42] dark:text-[#F1F4F9]">
                        {item.brand} {item.model}
                      </div>
                      <div className="font-mono text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                        S/N: {item.serialNumber}
                      </div>
                      <div className="font-mono text-[11px] text-[#214B9E] dark:text-[#66A3F0]">
                        {item.nbtcNumber}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-middle space-y-0.5">
                      <div className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                        {item.ownerFullName}
                      </div>
                      <div className="font-mono text-[11px] text-[#0083FF]">
                        @{item.ownerUsername}
                      </div>
                      <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] line-clamp-1">
                        {item.ownerOrganization}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-middle space-y-0.5">
                      <div className="font-medium text-[#0B101E] dark:text-[#F1F4F9]">
                        {item.networkName}
                      </div>
                      <div className="text-[10px] text-[#5B6475] dark:text-[#A6B2D3]">
                        {item.frequencyBand}
                      </div>
                      {item.officerRemark && (
                        <div className="text-[11px] text-[#214B9E] dark:text-[#66A3F0] line-clamp-1">
                          หมายเหตุ: {item.officerRemark}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 text-center align-middle">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                          item.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : item.status === 'REJECTED'
                              ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {item.status === 'APPROVED'
                          ? 'อนุมัติแล้ว'
                          : item.status === 'REJECTED'
                            ? 'ไม่อนุมัติ'
                            : 'รอตรวจสอบ'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right align-middle">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <input
                          type="text"
                          value={remarks[item.id] ?? ''}
                          onChange={(e) =>
                            setRemarks((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="หมายเหตุ..."
                          className="px-2.5 py-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-[11px] w-32"
                        />
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleReview(item.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition whitespace-nowrap disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> อนุมัติ
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleReview(item.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition whitespace-nowrap disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> ไม่อนุมัติ
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && data.meta.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#D4D9E0] dark:border-[#2E3D70] flex items-center justify-between text-xs">
            <span className="text-[#5B6475] dark:text-[#A6B2D3]">
              หน้า {data.meta.page} / {data.meta.totalPages} (ทั้งหมด {data.meta.total} รายการ)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-[#D4D9E0] dark:border-[#2E3D70] disabled:opacity-40"
              >
                ก่อนหน้า
              </button>
              <button
                type="button"
                disabled={page >= data.meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-[#D4D9E0] dark:border-[#2E3D70] disabled:opacity-40"
              >
                ถัดไป
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
