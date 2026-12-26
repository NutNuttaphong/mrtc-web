import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, ShieldCheck, Smartphone, UserCheck } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AuthResponse } from '../types';

const STEP_LABELS = [
  '1. เลือกวิธีสมัคร',
  '2. ยอมรับ PDPA',
  '3. ข้อมูลส่วนตัว',
  '4. ตั้งรหัสผ่าน',
  '5. ยืนยัน OTP',
  '6. สำเร็จ',
];

function isValidThaiCitizenId(id: string): boolean {
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(id[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10 === Number(id[12]);
}

export const RegisterPage: React.FC = () => {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [authMethod, setAuthMethod] = useState<'STANDARD' | 'THAID'>('STANDARD');
  const [thaiDSubjectId, setThaiDSubjectId] = useState<string | undefined>(undefined);
  const [pdpaAccepted, setPdpaAccepted] = useState(false);

  const [form, setForm] = useState({
    citizenId: '',
    prefix: 'นาย',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    organization: '',
    agencyType: 'PRIVATE',
    username: '',
    password: '',
    confirmPassword: '',
    otpCode: '',
  });

  const [otpRef, setOtpRef] = useState('');
  const [devOtpCode, setDevOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLoadThaiD = async (code: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        profile: {
          subjectId: string;
          citizenId: string;
          prefix: string;
          firstName: string;
          lastName: string;
          phone?: string;
        };
      }>('/auth/thaid/preview', {
        method: 'POST',
        body: JSON.stringify({ authCode: code }),
      });

      setAuthMethod('THAID');
      setThaiDSubjectId(res.profile.subjectId);
      setForm((prev) => ({
        ...prev,
        citizenId: res.profile.citizenId,
        prefix: res.profile.prefix,
        firstName: res.profile.firstName,
        lastName: res.profile.lastName,
        phone: res.profile.phone || prev.phone,
        organization: 'หน่วยงานที่ยืนยันผ่าน ThaiD Sandbox',
      }));
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูล ThaiD Sandbox ได้');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (): Promise<boolean> => {
    setError('');
    if (!/^0\d{8,9}$/.test(form.phone)) {
      setError('กรุณากรอกเบอร์โทรศัพท์มือถือให้ถูกต้อง (9-10 หลัก ขึ้นต้นด้วย 0)');
      return false;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ refCode: string; devCode?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ target: form.phone, purpose: 'REGISTER' }),
      });
      setOtpRef(res.refCode);
      setDevOtpCode(res.devCode || '');
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่ง OTP ไม่สำเร็จ');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const auth = await apiFetch<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          citizenId: form.citizenId,
          username: form.username,
          password: form.password,
          prefix: form.prefix,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          organization: form.organization || 'บุคคลทั่วไป / หน่วยงานภายนอก',
          agencyType: form.agencyType,
          pdpaAccepted,
          otpCode: form.otpCode,
          authMethod,
          thaiDSubjectId,
        }),
      });
      setSession(auth);
      setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'สมัครสมาชิกไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  const goNextFromProfile = () => {
    setError('');
    if (!isValidThaiCitizenId(form.citizenId)) {
      setError('เลขประจำตัวประชาชนไม่ถูกต้องตามหลักเกณฑ์ 13 หลัก (MOD 11)');
      return;
    }
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('กรุณากรอกข้อมูลส่วนตัวให้ครบถ้วน');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('รูปแบบอีเมลไม่ถูกต้อง');
      return;
    }
    if (!/^0\d{8,9}$/.test(form.phone.trim())) {
      setError('เบอร์โทรศัพท์ไม่ถูกต้อง กรุณากรอกตัวเลข 9-10 หลักขึ้นต้นด้วย 0');
      return;
    }
    setStep(4);
  };

  const goNextFromPassword = async () => {
    setError('');
    if (form.username.trim().length < 4) {
      setError('ชื่อผู้ใช้งาน (Username) ต้องมีอย่างน้อย 4 ตัวอักษร');
      return;
    }
    if (form.password.length < 8) {
      setError('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    const ok = await handleRequestOtp();
    if (ok) {
      setStep(5);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-rtp-navy text-white px-6 py-5">
          <h1 className="text-xl font-bold">สมัครสมาชิกเข้ารับการอบรมและทดสอบ (MRTC)</h1>
          <p className="text-xs text-slate-300 mt-1">
            ขั้นตอนการลงทะเบียนมาตรฐาน 6 ขั้นตอนตามแนวทางกองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ
          </p>

          {/* Progress Stepper */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-5">
            {STEP_LABELS.map((label, idx) => {
              const sNum = idx + 1;
              const active = step === sNum;
              const done = step > sNum;
              return (
                <div
                  key={label}
                  className={`text-center px-2 py-1.5 rounded-lg text-[11px] font-medium border ${
                    active
                      ? 'bg-rtp-gold text-rtp-navy border-rtp-goldLight font-bold'
                      : done
                        ? 'bg-emerald-600/30 text-emerald-200 border-emerald-400/40'
                        : 'bg-white/5 text-slate-400 border-white/10'
                  }`}
                >
                  {label}
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* STEP 1: Method */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">ขั้นตอนที่ 1: เลือกวิธีการลงทะเบียน</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('STANDARD');
                    setThaiDSubjectId(undefined);
                    setStep(2);
                  }}
                  className="text-left p-5 rounded-2xl border-2 border-slate-200 hover:border-rtp-maroon hover:bg-red-50/30 transition space-y-2"
                >
                  <div className="w-10 h-10 rounded-xl bg-rtp-maroon/10 text-rtp-maroon flex items-center justify-center">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-slate-900">ลงทะเบียนแบบมาตรฐาน</div>
                  <p className="text-xs text-slate-600">
                    กรอกเลขบัตรประชาชน 13 หลัก ข้อมูลส่วนตัว ตั้งรหัสผ่าน และยืนยันตัวตนด้วย OTP
                  </p>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleLoadThaiD(`THAID-CUSTOM-${Date.now().toString().slice(-8)}`)}
                  className="text-left p-5 rounded-2xl border-2 border-rtp-navy/30 bg-slate-50 hover:border-rtp-navy transition space-y-2"
                >
                  <div className="w-10 h-10 rounded-xl bg-rtp-navy text-rtp-goldLight flex items-center justify-center">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-rtp-navy">ลงทะเบียนด้วยแอปพลิเคชัน ThaiD</div>
                  <p className="text-xs text-slate-600">
                    ดึงข้อมูลยืนยันตัวตนอัตโนมัติผ่าน ThaiD Sandbox Adapter (จำลองการเชื่อม DOPA)
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PDPA */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-rtp-maroon" />
                ขั้นตอนที่ 2: นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)
              </h2>
              <div className="h-48 overflow-y-auto p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-2">
                <p className="font-semibold text-slate-900">
                  ประกาศความเป็นส่วนตัว (Privacy Notice) — ระบบ MRTC กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ
                </p>
                <p>
                  1. วัตถุประสงค์การเก็บรวบรวมข้อมูล: เพื่อยืนยันตัวตนผู้เข้ารับการอบรม บันทึกผลการสอบวัดความรู้
                  และออกเอกสารรับรองการเข้าร่วมข่ายวิทยุสื่อสารแบบสังเคราะห์ความถี่ตามระเบียบสำนักงานตำรวจแห่งชาติและ กสทช.
                </p>
                <p>
                  2. ข้อมูลที่จัดเก็บ: เลขประจำตัวประชาชน ชื่อ-นามสกุล สังกัด/หน่วยงาน หมายเลขโทรศัพท์ อีเมล
                  และประวัติการอบรม/ทดสอบ โดยในการตรวจสอบใบรับรองสาธารณะ ระบบจะปกปิดเลขประจำตัวประชาชนบางส่วน (Masking)
                </p>
                <p>
                  3. การรักษาความมั่นคงปลอดภัย: ข้อมูลรหัสผ่านจะถูกเข้ารหัสทางเดียว (Bcrypt Hash) และบันทึกประวัติการเข้าถึง (Audit Log)
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pdpaAccepted}
                  onChange={(e) => setPdpaAccepted(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-rtp-maroon"
                />
                <span>
                  ข้าพเจ้ายอมรับเงื่อนไขและนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ของระบบ MRTC สำนักงานตำรวจแห่งชาติ
                </span>
              </label>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
                </button>
                <button
                  type="button"
                  disabled={!pdpaAccepted}
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold disabled:opacity-40"
                >
                  ถัดไป <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Profile */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">ขั้นตอนที่ 3: กรอกข้อมูลผู้สมัคร</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    เลขประจำตัวประชาชน 13 หลัก *
                  </label>
                  <input
                    type="text"
                    maxLength={13}
                    value={form.citizenId}
                    onChange={(e) => setForm({ ...form, citizenId: e.target.value.replace(/\D/g, '') })}
                    placeholder="1100501234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">คำนำหน้า / ยศ *</label>
                  <select
                    value={form.prefix}
                    onChange={(e) => setForm({ ...form, prefix: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {['นาย', 'นาง', 'นางสาว', 'ส.ต.ต.', 'ส.ต.ท.', 'ส.ต.อ.', 'ด.ต.', 'ร.ต.ต.', 'ร.ต.ท.', 'ร.ต.อ.', 'พ.ต.ต.', 'พ.ต.ท.', 'พ.ต.อ.'].map(
                      (p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ),
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ประเภทหน่วยงาน *</label>
                  <select
                    value={form.agencyType}
                    onChange={(e) => setForm({ ...form, agencyType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="POLICE">ข้าราชการตำรวจ (ตร.)</option>
                    <option value="GOVERNMENT">หน่วยงานราชการอื่น</option>
                    <option value="VOLUNTEER">อาสาสมัคร / มูลนิธิร่วมข่าย</option>
                    <option value="PRIVATE">บุคคลทั่วไป / เอกชน</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อจริง *</label>
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">นามสกุล *</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">อีเมล *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    เบอร์โทรศัพท์มือถือ (รับ OTP) *
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                    placeholder="0812345678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">สังกัด / หน่วยงาน</label>
                  <input
                    type="text"
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    placeholder="เช่น สถานีตำรวจนครบาลปทุมวัน หรือ มูลนิธิร่วมกตัญญู"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
                </button>
                <button
                  type="button"
                  onClick={goNextFromProfile}
                  className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold"
                >
                  ถัดไป <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Password */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">ขั้นตอนที่ 4: ตั้งชื่อผู้ใช้งานและรหัสผ่าน</h2>
              <div className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อผู้ใช้งาน (Username) *</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="อย่างน้อย 4 ตัวอักษร"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">รหัสผ่าน *</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="อย่างน้อย 8 ตัวอักษร"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ยืนยันรหัสผ่าน *</label>
                  <input
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={goNextFromPassword}
                  className="inline-flex items-center gap-1 px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold"
                >
                  ขอรหัส OTP และดำเนินการต่อ <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: OTP Verification */}
          {step === 5 && (
            <form onSubmit={handleSubmitRegister} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">ขั้นตอนที่ 5: ยืนยันรหัส OTP</h2>
              <p className="text-sm text-slate-600">
                ระบบได้ส่งรหัส OTP 6 หลักไปยังหมายเลข <strong>{form.phone}</strong>{' '}
                {otpRef && <span className="text-xs text-slate-500">(Ref: {otpRef})</span>}
              </p>

              {devOtpCode && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900">
                  <strong>[DEV SANDBOX OTP]</strong> รหัส OTP จำลองสำหรับทดสอบคือ:{' '}
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, otpCode: devOtpCode })}
                    className="font-mono font-bold text-sm underline text-rtp-maroon ml-1"
                  >
                    {devOtpCode}
                  </button>{' '}
                  (คลิกเพื่อกรอกอัตโนมัติ)
                </div>
              )}

              <div className="max-w-xs space-y-2">
                <label className="block text-xs font-semibold text-slate-700">รหัส OTP 6 หลัก</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={form.otpCode}
                  onChange={(e) => setForm({ ...form, otpCode: e.target.value.replace(/\D/g, '') })}
                  placeholder="000000"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-xl font-mono tracking-[0.4em]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRequestOtp}
                  className="text-xs text-rtp-maroon hover:underline"
                >
                  ส่งรหัส OTP อีกครั้ง
                </button>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
                </button>
                <button
                  type="submit"
                  disabled={loading || form.otpCode.length !== 6}
                  className="px-6 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold disabled:opacity-50"
                >
                  {loading ? 'กำลังบันทึก...' : 'ยืนยันและสมัครสมาชิก'}
                </button>
              </div>
            </form>
          )}

          {/* STEP 6: Success */}
          {step === 6 && (
            <div className="text-center py-6 space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">สมัครสมาชิกสำเร็จเรียบร้อย!</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                บัญชีของคุณพร้อมใช้งานและเข้าสู่ระบบเรียบร้อยแล้ว สามารถเริ่มเรียนหลักสูตรวิทยุสื่อสารสังเคราะห์ความถี่ได้ทันที
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/courses')}
                  className="px-6 py-3 rounded-xl bg-rtp-maroon text-white font-semibold text-sm hover:bg-rtp-maroonDark transition"
                >
                  ไปยังหลักสูตรอบรมออนไลน์
                </button>
              </div>
            </div>
          )}

          {step < 6 && (
            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              มีบัญชีอยู่แล้ว?{' '}
              <Link to="/login" className="text-rtp-maroon font-semibold hover:underline">
                เข้าสู่ระบบที่นี่
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
