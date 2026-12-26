import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, LogIn, ShieldCheck, Smartphone } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AuthResponse } from '../types';
import { PoliceEmblem } from '../components/PoliceEmblem';

export const LoginPage: React.FC = () => {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/courses';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const auth = await apiFetch<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      setSession(auth);
      navigate(
        auth.user.role === 'ADMIN' || auth.user.role === 'OFFICER' ? '/admin' : from,
        { replace: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  const handleThaiDLogin = async (authCode: string) => {
    setError('');
    setLoading(true);
    try {
      const auth = await apiFetch<AuthResponse>('/auth/thaid/login', {
        method: 'POST',
        body: JSON.stringify({ authCode }),
      });
      setSession(auth);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เชื่อมต่อ ThaiD Sandbox ไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <PoliceEmblem className="w-14 h-14" />
          </div>
          <h1 className="text-xl font-bold text-rtp-navy">เข้าสู่ระบบ MRTC</h1>
          <p className="text-xs text-slate-500">
            ระบบอบรมและรับรองการใช้เครื่องวิทยุสื่อสาร สำนักงานตำรวจแห่งชาติ
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ชื่อผู้ใช้งาน / อีเมล / เลขบัตรประชาชน 13 หลัก
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="เช่น trainee01 หรือ admin_rtp"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rtp-maroon focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">รหัสผ่าน</label>
              <Link to="/forgot-password" className="text-xs text-rtp-maroon hover:underline">
                ลืมรหัสผ่าน?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rtp-maroon focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-rtp-maroon text-white font-semibold text-sm hover:bg-rtp-maroonDark transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" /> {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-400">หรือยืนยันตัวตนภาครัฐ</span>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleThaiDLogin('THAID-DEMO-001')}
            className="w-full py-2.5 px-4 rounded-xl bg-rtp-navy text-white font-semibold text-sm hover:bg-rtp-navyLight transition flex items-center justify-center gap-2"
          >
            <Smartphone className="w-4 h-4 text-rtp-goldLight" />
            เข้าสู่ระบบด้วย ThaiD (Sandbox — ส.ต.ท. สมชาย)
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleThaiDLogin('THAID-DEMO-002')}
            className="w-full py-2 px-4 rounded-xl border border-rtp-navy/30 text-rtp-navy font-medium text-xs hover:bg-slate-50 transition flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-rtp-maroon" />
            ThaiD Sandbox (ผู้สมัครใหม่ — นางสาว พิมพ์ชนก)
          </button>
        </div>

        {import.meta.env.DEV && (
          <div className="bg-slate-50 rounded-xl p-3.5 text-[11px] text-slate-600 space-y-2 border border-slate-200/80">
            <div className="font-semibold flex items-center gap-1.5 text-slate-800">
              <KeyRound className="w-3.5 h-3.5 text-rtp-maroon" /> บัญชีทดสอบระบบ (คลิกเพื่อกรอกอัตโนมัติ)
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-slate-200">
                <div className="truncate">
                  <span className="font-sans font-semibold text-rtp-maroon">Admin:</span>{' '}
                  <strong className="text-slate-900">admin_rtp</strong> /{' '}
                  <strong className="text-slate-900">Admin@1234</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('admin_rtp');
                    setPassword('Admin@1234');
                  }}
                  className="font-sans shrink-0 px-2 py-0.5 rounded bg-rtp-maroon text-white font-semibold hover:bg-rtp-maroonDark"
                >
                  กรอกอัตโนมัติ
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-slate-200">
                <div className="truncate">
                  <span className="font-sans font-semibold text-rtp-navy">ผู้เข้าอบรม:</span>{' '}
                  <strong className="text-slate-900">trainee01</strong> /{' '}
                  <strong className="text-slate-900">Trainee@1234</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('trainee01');
                    setPassword('Trainee@1234');
                  }}
                  className="font-sans shrink-0 px-2 py-0.5 rounded bg-rtp-navy text-white font-semibold hover:bg-rtp-navyLight"
                >
                  กรอกอัตโนมัติ
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="text-center text-xs text-slate-600">
          ยังไม่มีบัญชีผู้ใช้งาน?{' '}
          <Link to="/register" className="font-semibold text-rtp-maroon hover:underline">
            สมัครสมาชิก 6 ขั้นตอน
          </Link>
        </div>
      </div>
    </div>
  );
};
