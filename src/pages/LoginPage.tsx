import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck, Smartphone } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AuthResponse } from '../types';

export const LoginPage: React.FC = () => {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectedFrom = (location.state as { from?: string } | null)?.from;
  const from = redirectedFrom || '/courses';
  const showDemoSandbox = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="w-full max-w-[30rem] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] shadow-auth dark:shadow-authDark overflow-hidden">
      {/* Signature 4px Royal Thai Police Crimson Top Bar */}
      <div className="h-1 w-full mrtc-crimson-stripe" />

      <div className="px-5 py-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#0B101E] dark:text-[#F1F4F9]">
            เข้าสู่ระบบ
          </h2>
          <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3]">
            กรอกชื่อผู้ใช้งานหรือเลขประจำตัวประชาชนเพื่อเข้าสู่ระบบอบรม MRTC
          </p>
        </div>

        {redirectedFrom && !error && (
          <div className="p-3 rounded-lg bg-[#0083FF]/10 dark:bg-[#0083FF]/15 border border-[#0083FF]/30 text-xs text-[#131D42] dark:text-[#CFE5FF]">
            กรุณาเข้าสู่ระบบก่อนเข้าศึกษาบทเรียน ทำแบบทดสอบ หรือดูเอกสารรับรองของคุณ
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-xs text-[#DF3023] dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-identifier"
              className="block text-sm font-medium text-[#0B101E] dark:text-[#F1F4F9]"
            >
              ชื่อผู้ใช้งาน / เลขประจำตัวประชาชน <span className="text-[#DF3023]">*</span>
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="กรอก Username, อีเมล หรือเลขบัตรประชาชน 13 หลัก"
              className="w-full h-10 px-3 rounded-md border border-[#D4D9E0] dark:border-[#35477F] bg-transparent text-sm text-[#0B101E] dark:text-[#F1F4F9] placeholder:text-[#5B6475]/70 dark:placeholder:text-[#A6B2D3]/60 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0083FF] focus:border-[#0083FF] transition"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#0B101E] dark:text-[#F1F4F9]"
              >
                รหัสผ่าน <span className="text-[#DF3023]">*</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#0083FF] hover:text-[#006FD6] hover:underline"
              >
                ลืมรหัสผ่าน?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                className="w-full h-10 pl-3 pr-10 rounded-md border border-[#D4D9E0] dark:border-[#35477F] bg-transparent text-sm text-[#0B101E] dark:text-[#F1F4F9] placeholder:text-[#5B6475]/70 dark:placeholder:text-[#A6B2D3]/60 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0083FF] focus:border-[#0083FF] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5B6475] dark:text-[#A6B2D3] hover:text-[#0B101E] dark:hover:text-white transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <KeyRound className="w-4 h-4" />
            {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {/* Hairline Divider */}
        <div className="relative flex items-center">
          <div className="flex-grow border-t border-[#D4D9E0] dark:border-[#2E3D70]" />
          <span className="mx-3 text-xs text-[#5B6475] dark:text-[#A6B2D3]">หรือ</span>
          <div className="flex-grow border-t border-[#D4D9E0] dark:border-[#2E3D70]" />
        </div>

        {/* Official ThaiD Button (White Surface + #1E3A8A Text matching mrtc.police.go.th/login) */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleThaiDLogin('THAID-DEMO-001')}
            className="w-full min-h-[3rem] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:hover:bg-[#EEF4FF] text-[#1E3A8A] border border-slate-300 hover:border-[#1E3A8A] dark:border-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#1E3A8A] text-white shrink-0">
              <Smartphone className="w-3.5 h-3.5" />
            </span>
            เข้าสู่ระบบด้วยแอปพลิเคชัน ThaiD
          </button>

          {showDemoSandbox && (
            <button
              type="button"
              disabled={loading}
              onClick={() => handleThaiDLogin('THAID-DEMO-002')}
              className="w-full py-2 px-3 rounded-lg border border-dashed border-[#D4D9E0] dark:border-[#35477F] text-[#5B6475] dark:text-[#A6B2D3] hover:border-[#0083FF] hover:text-[#0083FF] text-xs font-medium transition flex items-center justify-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              ThaiD Sandbox (ผู้สมัครใหม่ — นางสาว พิมพ์ชนก)
            </button>
          )}
        </div>

        {/* Demo Sandbox Quick Fill Credentials (can be hidden via VITE_SHOW_DEMO_ACCOUNTS=false) */}
        {showDemoSandbox && (
          <div className="rounded-xl p-3 text-[11px] bg-[#F5F7F9] dark:bg-[#101736]/80 border border-[#D4D9E0] dark:border-[#2E3D70] text-[#5B6475] dark:text-[#A6B2D3] space-y-2">
            <div className="font-semibold flex items-center gap-1.5 text-[#0B101E] dark:text-[#F1F4F9]">
              <KeyRound className="w-3.5 h-3.5 text-[#0083FF]" /> บัญชีทดสอบระบบ (Demo Sandbox)
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#162049] rounded-lg px-2.5 py-1.5 border border-[#D4D9E0] dark:border-[#2E3D70]">
                <div className="truncate">
                  <span className="font-sans font-semibold text-[#731B2F] dark:text-[#E5C36A]">
                    Admin:
                  </span>{' '}
                  <strong className="text-[#0B101E] dark:text-white">admin_rtp</strong> /{' '}
                  <strong className="text-[#0B101E] dark:text-white">Admin@1234</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('admin_rtp');
                    setPassword('Admin@1234');
                  }}
                  className="font-sans shrink-0 px-2 py-0.5 rounded bg-[#731B2F] text-white font-semibold hover:bg-[#5A1323]"
                >
                  กรอกอัตโนมัติ
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#162049] rounded-lg px-2.5 py-1.5 border border-[#D4D9E0] dark:border-[#2E3D70]">
                <div className="truncate">
                  <span className="font-sans font-semibold text-[#0083FF]">ผู้เข้าอบรม:</span>{' '}
                  <strong className="text-[#0B101E] dark:text-white">trainee01</strong> /{' '}
                  <strong className="text-[#0B101E] dark:text-white">Trainee@1234</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier('trainee01');
                    setPassword('Trainee@1234');
                  }}
                  className="font-sans shrink-0 px-2 py-0.5 rounded bg-[#0083FF] text-white font-semibold hover:bg-[#006FD6]"
                >
                  กรอกอัตโนมัติ
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="text-center text-sm text-[#5B6475] dark:text-[#A6B2D3]">
          ยังไม่มีบัญชี?{' '}
          <Link to="/register" className="font-semibold text-[#0083FF] hover:text-[#006FD6] hover:underline">
            ลงทะเบียน
          </Link>
        </div>

        {/* Bottom Return Home Link */}
        <div className="pt-4 border-t border-[#D4D9E0] dark:border-[#2E3D70] text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] hover:text-[#0083FF] dark:hover:text-[#0083FF] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> กลับหน้าแรก
          </Link>
        </div>
      </div>
    </div>
  );
};
