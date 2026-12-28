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
      setMessage(`บันทึกผลการพิจารณาคำขอ (${status}) เรียบร้อยแล้ว`);
      await loadRadios();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกผลการพิจารณาได้');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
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

      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#5B6475] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="ค้นหายี่ห้อ, รุ่น, Serial, หมายเลข กสทช. หรือข่ายสื่อสาร..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
        >
          <option value="ALL">ทุกสถานะ</option>
          <option value="PENDING">รอตรวจสอบ (PENDING)</option>
          <option value="APPROVED">อนุมัติแล้ว (APPROVED)</option>
          <option value="REJECTED">ไม่อนุมัติ (REJECTED)</option>
        </select>
        <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3] flex items-center gap-1.5">
          <Radio className="w-4 h-4 text-[#0083FF]" /> ทั้งหมด {data?.meta.total ?? 0} รายการ
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-8 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
            กำลังโหลดทะเบียนเครื่องวิทยุสื่อสาร...
          </div>
        ) : (data?.items.length ?? 0) === 0 ? (
          <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-10 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
            ยังไม่มีคำขอลงทะเบียนเครื่องวิทยุสื่อสาร (กสทช.) ในระบบ
          </div>
        ) : (
          data?.items.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#131D42] dark:text-[#F1F4F9]">
                    {item.brand} {item.model}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      item.status === 'APPROVED'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                        : item.status === 'REJECTED'
                          ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-[#5B6475] dark:text-[#A6B2D3]">
                  ผู้ยื่นคำขอ: <strong className="text-[#0B101E] dark:text-[#F1F4F9]">{item.ownerFullName}</strong> (@{item.ownerUsername}) • {item.ownerOrganization}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                  <span>S/N: {item.serialNumber}</span>
                  <span>กสทช.: {item.nbtcNumber}</span>
                  <span>ย่านความถี่: {item.frequencyBand}</span>
                </div>
                <div className="text-[11px] text-[#214B9E] dark:text-[#66A3F0]">
                  ข่ายที่ขอเข้าร่วม: {item.networkName}
                </div>
                {item.officerRemark && (
                  <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                    หมายเหตุเจ้าหน้าที่: {item.officerRemark}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={remarks[item.id] ?? ''}
                  onChange={(e) => setRemarks((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  placeholder="ระบุหมายเหตุการตรวจ..."
                  className="px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs min-w-[200px]"
                />
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleReview(item.id, 'APPROVED')}
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> อนุมัติ
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleReview(item.id, 'REJECTED')}
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition"
                >
                  <XCircle className="w-3.5 h-3.5" /> ไม่อนุมัติ
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
