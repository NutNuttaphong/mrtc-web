import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, Search, Shield, Users } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { UserAvatar } from '../../components/UserAvatar';

interface AdminUserRow {
  id: string;
  username: string;
  fullName: string;
  citizenIdMask: string;
  email: string;
  phone: string;
  avatarUrl?: string | null;
  organization: string;
  agencyType: string;
  role: 'TRAINEE' | 'OFFICER' | 'ADMIN' | string;
  authMethod: string;
  isSuspended: boolean;
  createdAt: string;
  counts: { certificates: number; examAttempts: number; radioEquipments: number };
}

interface PaginatedUsers {
  items: AdminUserRow[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export const AdminUsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState<PaginatedUsers | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '15',
        ...(roleFilter !== 'ALL' ? { role: roleFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await apiFetch<PaginatedUsers>(`/admin/users?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายชื่อผู้ใช้งานได้');
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUpdateAccess = async (
    target: AdminUserRow,
    patch: { role?: 'TRAINEE' | 'OFFICER' | 'ADMIN'; isSuspended?: boolean },
  ) => {
    setBusyId(target.id);
    setMessage('');
    setError('');
    try {
      await apiFetch(`/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setMessage(`อัปเดตสิทธิ์บัญชี ${target.username} และเพิกถอนเซสชันเดิมเรียบร้อยแล้ว`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถอัปเดตสิทธิ์ผู้ใช้งานได้');
    } finally {
      setBusyId(null);
    }
  };

  const isSuperAdmin = currentUser?.role === 'ADMIN';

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

      {/* Top Toolbar Card (Unified Back-Office Format) */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0083FF]" />
              รายชื่อผู้ใช้งานและสิทธิ์การเข้าถึง ({data?.meta.total ?? 0} บัญชี)
            </h2>
            <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
              ค้นหาบัญชีผู้เข้าอบรม ปรับบทบาท (TRAINEE / OFFICER / ADMIN) และระงับบัญชีที่ไม่เหมาะสม
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D4D9E0]/60 dark:border-[#2E3D70]">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'ALL', label: 'ทุกบทบาท' },
              { key: 'TRAINEE', label: 'ผู้เข้าอบรม (TRAINEE)' },
              { key: 'OFFICER', label: 'เจ้าหน้าที่ (OFFICER)' },
              { key: 'ADMIN', label: 'ผู้ดูแลระบบ (ADMIN)' },
            ].map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  setPage(1);
                  setRoleFilter(r.key);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  roleFilter === r.key
                    ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                    : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3]'
                }`}
              >
                {r.label}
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
              placeholder="ค้นหาชื่อ, username, อีเมล, สังกัด..."
              className="pl-8 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-64"
            />
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F7F9] dark:bg-[#101736] border-b border-[#D4D9E0] dark:border-[#2E3D70] text-[#5B6475] dark:text-[#A6B2D3]">
              <tr>
                <th className="py-3 px-4 font-semibold">ผู้ใช้งาน / สังกัด</th>
                <th className="py-3 px-4 font-semibold">เลขบัตร (PDPA) / ติดต่อ</th>
                <th className="py-3 px-4 font-semibold">สถิติการอบรม</th>
                <th className="py-3 px-4 font-semibold">บทบาท (Role)</th>
                <th className="py-3 px-4 font-semibold text-right">สถานะบัญชี</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4D9E0]/60 dark:divide-[#2E3D70]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    กำลังโหลดรายชื่อผู้ใช้งาน...
                  </td>
                </tr>
              ) : (data?.items.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                    ไม่พบบัญชีผู้ใช้งานที่ตรงตามเงื่อนไข
                  </td>
                </tr>
              ) : (
                data?.items.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar avatarUrl={u.avatarUrl} fullName={u.fullName} size="sm" />
                          <div>
                            <div className="font-bold text-[#0B101E] dark:text-[#F1F4F9]">{u.fullName}</div>
                            <div className="font-mono text-[11px] text-[#0083FF]">@{u.username}</div>
                            <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">{u.organization}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-[#0B101E] dark:text-[#F1F4F9]">{u.citizenIdMask}</div>
                        <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">{u.email}</div>
                        <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">{u.phone}</div>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-[#5B6475] dark:text-[#A6B2D3] space-y-0.5">
                        <div>ใบรับรอง: <strong>{u.counts.certificates}</strong></div>
                        <div>สอบแล้ว: <strong>{u.counts.examAttempts}</strong> ครั้ง</div>
                        <div>วิทยุ กสทช.: <strong>{u.counts.radioEquipments}</strong> เครื่อง</div>
                      </td>
                      <td className="py-3 px-4">
                        {isSuperAdmin && !isSelf ? (
                          <select
                            disabled={busyId === u.id}
                            value={u.role}
                            onChange={(e) =>
                              handleUpdateAccess(u, {
                                role: e.target.value as 'TRAINEE' | 'OFFICER' | 'ADMIN',
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs font-semibold"
                          >
                            <option value="TRAINEE">TRAINEE</option>
                            <option value="OFFICER">OFFICER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] font-bold">
                            <Shield className="w-3 h-3" /> {u.role}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isSuperAdmin && !isSelf ? (
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => handleUpdateAccess(u, { isSuspended: !u.isSuspended })}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold transition ${
                              u.isSuspended
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100'
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {u.isSuspended ? 'ปลดระงับบัญชี' : 'ระงับการใช้งาน'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                            {isSelf ? 'บัญชีปัจจุบัน' : u.isSuspended ? 'ระงับแล้ว' : 'ปกติ'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {data && data.meta.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#D4D9E0] dark:border-[#2E3D70] flex items-center justify-between text-xs">
            <span className="text-[#5B6475] dark:text-[#A6B2D3]">
              หน้า {data.meta.page} / {data.meta.totalPages}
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
