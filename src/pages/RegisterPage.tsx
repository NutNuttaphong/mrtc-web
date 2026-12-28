import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AuthResponse } from '../types';

const STEP_LABELS = [
  '1. เลือกวิธี',
  '2. PDPA',
  '3. ข้อมูลส่วนตัว',
  '4. รหัสผ่าน',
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

const inputCls =
  'w-full h-10 px-3 rounded-md border border-[#D4D9E0] dark:border-[#35477F] bg-transparent dark:bg-[#101736]/40 text-sm text-[#0B101E] dark:text-[#F1F4F9] placeholder:text-[#5B6475]/70 dark:placeholder:text-[#A6B2D3]/60 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#0083FF] focus:border-[#0083FF] transition';

export const RegisterPage: React.FC = () => {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [authMethod, setAuthMethod] = useState<'STANDARD' | 'THAID'>('STANDARD');
  const [thaiDSubjectId, setThaiDSubjectId] = useState<string | undefined>(undefined);
  const [pdpaAccepted, setPdpaAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    <div className="w-full max-w-2xl rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] shadow-auth dark:shadow-authDark overflow-hidden">
      <div className="h-1 w-full mrtc-crimson-stripe" />

      <div className="px-5 py-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-[#0B101E] dark:text-[#F1F4F9]">
            ลงทะเบียนผู้เข้าอบรม MRTC
          </h2>
          <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
            ขั้นตอนการสมัครสมาชิกมาตรฐาน 6 ขั้นตอน (PDPA • MOD 11 • OTP)
          </p>
        </div>

        {/* 6-Step Progress Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {STEP_LABELS.map((label, idx) => {
            const sNum = idx + 1;
            const active = step === sNum;
            const done = step > sNum;
            return (
              <div
                key={label}
                className={`text-center px-2 py-1.5 rounded-lg text-[11px] font-medium border transition ${
                  active
                    ? 'bg-[#0083FF] text-white border-[#0083FF] font-semibold shadow-sm'
                    : done
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/50'
                      : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-[#D4D9E0] dark:border-[#2E3D70]'
                }`}
              >
                {label}
              </div>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-xs text-[#DF3023] dark:text-red-300">
            {error}
          </div>
        )}

        {/* STEP 1: Method */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
              ขั้นตอนที่ 1: เลือกวิธีการลงทะเบียน
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('STANDARD');
                  setThaiDSubjectId(undefined);
                  setStep(2);
                }}
                className="text-left p-5 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] hover:border-[#0083FF] bg-[#F5F7F9]/60 dark:bg-[#101736]/60 transition space-y-2"
              >
                <div className="w-10 h-10 rounded-xl bg-[#0083FF]/10 text-[#0083FF] flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="font-semibold text-[#0B101E] dark:text-white">ลงทะเบียนแบบมาตรฐาน</div>
                <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                  กรอกเลขบัตรประชาชน 13 หลัก ข้อมูลส่วนตัว ตั้งรหัสผ่าน และยืนยันตัวตนด้วย OTP
                </p>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleLoadThaiD(`THAID-CUSTOM-${Date.now().toString().slice(-8)}`)}
                className="text-left p-5 rounded-xl border border-slate-300 dark:border-white/70 bg-white hover:bg-[#EEF4FF] text-[#1E3A8A] transition space-y-2 shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-[#1E3A8A] text-white flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="font-semibold">ลงทะเบียนด้วยแอปพลิเคชัน ThaiD</div>
                <p className="text-xs text-[#1E3A8A]/80">
                  ดึงข้อมูลยืนยันตัวตนอัตโนมัติผ่าน ThaiD Sandbox Adapter (จำลองการเชื่อม DOPA)
                </p>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PDPA */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#0B101E] dark:text-[#F1F4F9] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0083FF]" />
              ขั้นตอนที่ 2: นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)
            </h3>
            <div className="h-44 overflow-y-auto p-4 rounded-xl bg-[#F5F7F9] dark:bg-[#101736] border border-[#D4D9E0] dark:border-[#2E3D70] text-xs text-[#5B6475] dark:text-[#A6B2D3] leading-relaxed space-y-2">
              <p className="font-semibold text-[#0B101E] dark:text-white">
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

            <label className="flex items-start gap-2.5 text-sm text-[#0B101E] dark:text-[#F1F4F9] cursor-pointer">
              <input
                type="checkbox"
                checked={pdpaAccepted}
                onChange={(e) => setPdpaAccepted(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#0083FF]"
              />
              <span>
                ข้าพเจ้ายอมรับเงื่อนไขและนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ของระบบ MRTC สำนักงานตำรวจแห่งชาติ
              </span>
            </label>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-md border border-[#D4D9E0] dark:border-[#35477F] text-sm text-[#5B6475] dark:text-[#A6B2D3]"
              >
                <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={!pdpaAccepted}
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1 px-5 py-2.5 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold disabled:opacity-40"
              >
                ถัดไป <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Profile */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
              ขั้นตอนที่ 3: กรอกข้อมูลผู้สมัคร
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  เลขประจำตัวประชาชน 13 หลัก <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type="text"
                  maxLength={13}
                  value={form.citizenId}
                  onChange={(e) => setForm({ ...form, citizenId: e.target.value.replace(/\D/g, '') })}
                  placeholder="1100501234567"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  คำนำหน้า / ยศ <span className="text-[#DF3023]">*</span>
                </label>
                <select
                  value={form.prefix}
                  onChange={(e) => setForm({ ...form, prefix: e.target.value })}
                  className={`${inputCls} bg-white dark:bg-[#101736]`}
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
                <label className="block text-xs font-medium mb-1">
                  ประเภทหน่วยงาน <span className="text-[#DF3023]">*</span>
                </label>
                <select
                  value={form.agencyType}
                  onChange={(e) => setForm({ ...form, agencyType: e.target.value })}
                  className={`${inputCls} bg-white dark:bg-[#101736]`}
                >
                  <option value="POLICE">ข้าราชการตำรวจ (ตร.)</option>
                  <option value="GOVERNMENT">หน่วยงานราชการอื่น</option>
                  <option value="VOLUNTEER">อาสาสมัคร / มูลนิธิร่วมข่าย</option>
                  <option value="PRIVATE">บุคคลทั่วไป / เอกชน</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  ชื่อจริง <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  นามสกุล <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  อีเมล <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  เบอร์โทรศัพท์มือถือ (รับ OTP) <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                  placeholder="0812345678"
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">สังกัด / หน่วยงาน</label>
                <input
                  type="text"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  placeholder="เช่น สถานีตำรวจนครบาลปทุมวัน หรือ มูลนิธิร่วมกตัญญู"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-md border border-[#D4D9E0] dark:border-[#35477F] text-sm text-[#5B6475] dark:text-[#A6B2D3]"
              >
                <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
              </button>
              <button
                type="button"
                onClick={goNextFromProfile}
                className="inline-flex items-center gap-1 px-5 py-2.5 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold"
              >
                ถัดไป <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Password */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
              ขั้นตอนที่ 4: ตั้งชื่อผู้ใช้งานและรหัสผ่าน
            </h3>
            <div className="space-y-3.5 max-w-md">
              <div>
                <label className="block text-xs font-medium mb-1">
                  ชื่อผู้ใช้งาน (Username) <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="อย่างน้อย 4 ตัวอักษร"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  รหัสผ่าน <span className="text-[#DF3023]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="อย่างน้อย 8 ตัวอักษร"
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
              <div>
                <label className="block text-xs font-medium mb-1">
                  ยืนยันรหัสผ่าน <span className="text-[#DF3023]">*</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-md border border-[#D4D9E0] dark:border-[#35477F] text-sm text-[#5B6475] dark:text-[#A6B2D3]"
              >
                <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={goNextFromPassword}
                className="inline-flex items-center gap-1 px-5 py-2.5 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold disabled:opacity-50"
              >
                {loading ? 'กำลังส่ง OTP...' : 'ขอรหัส OTP และดำเนินการต่อ'}{' '}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: OTP Verification */}
        {step === 5 && (
          <form onSubmit={handleSubmitRegister} className="space-y-4">
            <h3 className="text-base font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
              ขั้นตอนที่ 5: ยืนยันรหัส OTP
            </h3>
            <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3]">
              ระบบได้ส่งรหัส OTP 6 หลักไปยังหมายเลข <strong className="text-[#0B101E] dark:text-white">{form.phone}</strong>{' '}
              {otpRef && <span className="text-xs">(Ref: {otpRef})</span>}
            </p>

            {devOtpCode && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200">
                <strong>[DEV SANDBOX OTP]</strong> รหัส OTP จำลอง:{' '}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, otpCode: devOtpCode })}
                  className="font-mono font-bold text-sm underline text-[#0083FF] ml-1"
                >
                  {devOtpCode}
                </button>{' '}
                (คลิกเพื่อกรอกอัตโนมัติ)
              </div>
            )}

            <div className="max-w-xs space-y-2">
              <label className="block text-xs font-medium">รหัส OTP 6 หลัก</label>
              <input
                type="text"
                maxLength={6}
                required
                value={form.otpCode}
                onChange={(e) => setForm({ ...form, otpCode: e.target.value.replace(/\D/g, '') })}
                placeholder="000000"
                className="w-full h-12 px-4 rounded-md border border-[#D4D9E0] dark:border-[#35477F] bg-transparent text-center text-xl font-mono tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-[#0083FF]"
              />
              <button
                type="button"
                disabled={loading}
                onClick={handleRequestOtp}
                className="text-xs font-medium text-[#0083FF] hover:underline"
              >
                ส่งรหัส OTP อีกครั้ง
              </button>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-md border border-[#D4D9E0] dark:border-[#35477F] text-sm text-[#5B6475] dark:text-[#A6B2D3]"
              >
                <ChevronLeft className="w-4 h-4" /> ย้อนกลับ
              </button>
              <button
                type="submit"
                disabled={loading || form.otpCode.length !== 6}
                className="px-6 py-2.5 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold disabled:opacity-50"
              >
                {loading ? 'กำลังบันทึก...' : 'ยืนยันและสมัครสมาชิก'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 6: Success */}
        {step === 6 && (
          <div className="text-center py-6 space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="text-2xl font-semibold text-[#0B101E] dark:text-white">
              สมัครสมาชิกสำเร็จเรียบร้อย!
            </h3>
            <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] max-w-md mx-auto">
              บัญชีของคุณพร้อมใช้งานและเข้าสู่ระบบเรียบร้อยแล้ว สามารถเริ่มเรียนหลักสูตรวิทยุสื่อสารสังเคราะห์ความถี่ได้ทันที
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/courses')}
                className="px-6 py-2.5 rounded-md bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm transition"
              >
                ไปยังหลักสูตรอบรมออนไลน์
              </button>
            </div>
          </div>
        )}

        {step < 6 && (
          <div className="pt-4 border-t border-[#D4D9E0] dark:border-[#2E3D70] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6475] dark:text-[#A6B2D3]">
            <Link
              to="/"
              className="inline-flex items-center gap-1 hover:text-[#0083FF] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> กลับหน้าแรก
            </Link>
            <span>
              มีบัญชีอยู่แล้ว?{' '}
              <Link to="/login" className="text-[#0083FF] font-semibold hover:underline">
                เข้าสู่ระบบ
              </Link>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
