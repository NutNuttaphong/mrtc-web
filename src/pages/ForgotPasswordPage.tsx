import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { apiFetch } from '../api/client';

const inputCls =
  'w-full h-10 px-3 rounded-md border border-[#D4D9E0] dark:border-[#35477F] bg-transparent text-sm text-[#0B101E] dark:text-[#F1F4F9] placeholder:text-[#5B6475]/70 dark:placeholder:text-[#A6B2D3]/60 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0083FF] focus:border-[#0083FF] transition';

export const ForgotPasswordPage: React.FC = () => {
  const [target, setTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [devCode, setDevCode] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ refCode?: string; devCode?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ target, purpose: 'RESET_PASSWORD' }),
      });
      setOtpSent(true);
      setDevCode(res.devCode || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่งรหัส OTP ไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ target, otpCode, newPassword }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ตั้งรหัสผ่านใหม่ไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[30rem] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] shadow-auth dark:shadow-authDark overflow-hidden">
      <div className="h-1 w-full mrtc-crimson-stripe" />

      <div className="px-5 py-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#0B101E] dark:text-[#F1F4F9] flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#0083FF]" /> กู้คืนรหัสผ่าน
          </h2>
          <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3]">
            กรอกเบอร์โทรศัพท์หรืออีเมลที่ลงทะเบียนไว้เพื่อรับรหัส OTP
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-xs text-[#DF3023] dark:text-red-300">
            {error}
          </div>
        )}

        {done ? (
          <div className="text-center py-4 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <div className="font-semibold text-[#0B101E] dark:text-white">
              เปลี่ยนรหัสผ่านสำเร็จเรียบร้อย
            </div>
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold"
            >
              กลับไปเข้าสู่ระบบ
            </Link>
          </div>
        ) : !otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">
                เบอร์โทรศัพท์หรืออีเมล <span className="text-[#DF3023]">*</span>
              </label>
              <input
                type="text"
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="เช่น 0812345678 หรือ trainee01@mrtc.police.local"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm shadow-sm transition disabled:opacity-60"
            >
              {loading ? 'กำลังส่งรหัส OTP...' : 'ขอรหัส OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            {devCode && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200">
                [DEV OTP] รหัสคือ{' '}
                <button
                  type="button"
                  onClick={() => setOtpCode(devCode)}
                  className="font-mono font-bold underline text-[#0083FF]"
                >
                  {devCode}
                </button>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">
                รหัส OTP 6 หลัก <span className="text-[#DF3023]">*</span>
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                className={`${inputCls} font-mono tracking-widest`}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">
                รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร) <span className="text-[#DF3023]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5B6475] dark:text-[#A6B2D3]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm shadow-sm transition disabled:opacity-60"
            >
              {loading ? 'กำลังบันทึก...' : 'ตั้งรหัสผ่านใหม่'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#D4D9E0] dark:border-[#2E3D70] flex items-center justify-between text-xs text-[#5B6475] dark:text-[#A6B2D3]">
          <Link to="/login" className="inline-flex items-center gap-1 hover:text-[#0083FF]">
            <ArrowLeft className="w-3.5 h-3.5" /> กลับหน้าเข้าสู่ระบบ
          </Link>
          <Link to="/" className="hover:text-[#0083FF]">
            หน้าแรก
          </Link>
        </div>
      </div>
    </div>
  );
};
