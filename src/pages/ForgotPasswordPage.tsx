import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { apiFetch } from '../api/client';

export const ForgotPasswordPage: React.FC = () => {
  const [target, setTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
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
      const res = await apiFetch<{ refCode: string; devCode?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ target, purpose: 'RESET_PASSWORD' }),
      });
      setOtpSent(true);
      setDevCode(res.devCode || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่พบบัญชีผู้ใช้หรือส่ง OTP ไม่สำเร็จ');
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
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-7 space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rtp-maroon/10 text-rtp-maroon">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-rtp-navy">กู้คืนรหัสผ่านด้วย OTP</h1>
            <p className="text-xs text-slate-500">กรอกเบอร์โทรศัพท์หรืออีเมลที่ลงทะเบียนไว้</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {done ? (
          <div className="text-center py-4 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <div className="font-bold text-slate-900">เปลี่ยนรหัสผ่านสำเร็จ</div>
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold"
            >
              กลับไปเข้าสู่ระบบ
            </Link>
          </div>
        ) : !otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                เบอร์โทรศัพท์หรืออีเมล
              </label>
              <input
                type="text"
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="เช่น 0812345678 หรือ trainee01@mrtc.police.local"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-rtp-maroon text-white font-semibold text-sm"
            >
              {loading ? 'กำลังส่ง...' : 'ขอรหัส OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            {devCode && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900">
                [DEV OTP] รหัสคือ{' '}
                <button
                  type="button"
                  onClick={() => setOtpCode(devCode)}
                  className="font-mono font-bold underline text-rtp-maroon"
                >
                  {devCode}
                </button>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">รหัส OTP 6 หลัก</label>
              <input
                type="text"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-rtp-maroon text-white font-semibold text-sm"
            >
              {loading ? 'กำลังบันทึก...' : 'ตั้งรหัสผ่านใหม่'}
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link to="/login" className="text-slate-500 hover:text-rtp-maroon">
            กลับไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      </div>
    </div>
  );
};
