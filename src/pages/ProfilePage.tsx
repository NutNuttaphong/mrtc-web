import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Camera,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Radio,
  Save,
  ShieldCheck,
  Trash2,
  UserCircle2,
  XCircle,
} from 'lucide-react';
import { apiFetch, apiUploadFormData } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { UserAvatar } from '../components/UserAvatar';
import { AuthResponse, CertificateRecord, ExamAttemptHistoryItem, UserProfile } from '../types';

interface RadioEquipmentRecord {
  id: string;
  brand: string;
  model: string;
  serialNumber: string;
  nbtcNumber: string;
  frequencyBand: string;
  networkName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  officerRemark?: string | null;
  createdAt: string;
}

export const ProfilePage: React.FC = () => {
  const { user, updateUserState, setSession } = useAuth();

  const [prefix, setPrefix] = useState(user?.prefix || 'นาย');
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [agencyType, setAgencyType] = useState(user?.agencyType || 'PRIVATE');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState('');
  const [avatarErr, setAvatarErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const [attempts, setAttempts] = useState<ExamAttemptHistoryItem[]>([]);
  const [certs, setCerts] = useState<CertificateRecord[]>([]);
  const [radios, setRadios] = useState<RadioEquipmentRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [radioBrand, setRadioBrand] = useState('');
  const [radioModel, setRadioModel] = useState('');
  const [radioSerial, setRadioSerial] = useState('');
  const [radioNbtc, setRadioNbtc] = useState('');
  const [radioNetwork, setRadioNetwork] = useState('ข่ายสื่อสารสำนักงานตำรวจแห่งชาติ (Synthesizer Type 2)');
  const [savingRadio, setSavingRadio] = useState(false);
  const [radioMsg, setRadioMsg] = useState('');
  const [radioErr, setRadioErr] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch<ExamAttemptHistoryItem[]>('/exams/my-attempts').catch(() => []),
      apiFetch<CertificateRecord[]>('/certificates/me').catch(() => []),
      apiFetch<RadioEquipmentRecord[]>('/radio/me').catch(() => []),
    ])
      .then(([attData, certData, radioData]) => {
        setAttempts(attData);
        setCerts(certData);
        setRadios(radioData);
      })
      .finally(() => setLoadingHistory(false));
  }, []);

  const handleRegisterRadio = async (e: React.FormEvent) => {
    e.preventDefault();
    setRadioMsg('');
    setRadioErr('');
    setSavingRadio(true);
    try {
      const created = await apiFetch<RadioEquipmentRecord>('/radio', {
        method: 'POST',
        body: JSON.stringify({
          brand: radioBrand,
          model: radioModel,
          serialNumber: radioSerial,
          nbtcNumber: radioNbtc,
          networkName: radioNetwork,
        }),
      });
      setRadios((prev) => [created, ...prev]);
      setRadioBrand('');
      setRadioModel('');
      setRadioSerial('');
      setRadioNbtc('');
      setRadioMsg('ส่งคำขอลงทะเบียนเครื่องวิทยุสื่อสาร (กสทช.) เรียบร้อยแล้ว รอเจ้าหน้าที่ตรวจสอบ');
    } catch (err) {
      setRadioErr(err instanceof Error ? err.message : 'ไม่สามารถลงทะเบียนเครื่องวิทยุได้');
    } finally {
      setSavingRadio(false);
    }
  };

  const handleDeleteRadio = async (id: string) => {
    try {
      await apiFetch(`/radio/${id}`, { method: 'DELETE' });
      setRadios((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setRadioErr(err instanceof Error ? err.message : 'ไม่สามารถยกเลิกคำขอได้');
    }
  };

  if (!user) return null;

  const passedCount = attempts.filter((a) => a.passed).length;
  const activeCertCount = certs.filter((c) => c.status === 'ACTIVE').length;
  const expiringCertCount = certs.filter(
    (c) => c.renewalStatus === 'EXPIRING_SOON' || c.renewalStatus === 'EXPIRED',
  ).length;

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarMsg('');
    setAvatarErr('');
    if (file.size > 5 * 1024 * 1024) {
      setAvatarErr('ไฟล์รูปโปรไฟล์ต้องมีขนาดไม่เกิน 5 MB');
      return;
    }
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const updated = await apiUploadFormData<UserProfile>('/auth/me/avatar', fd);
      updateUserState(updated);
      setAvatarMsg('อัปโหลดรูปโปรไฟล์เรียบร้อยแล้ว');
    } catch (err) {
      setAvatarErr(err instanceof Error ? err.message : 'ไม่สามารถอัปโหลดรูปโปรไฟล์ได้');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (!/^0\d{8,9}$/.test(phone.trim())) {
      setProfileErr('กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก ขึ้นต้นด้วย 0');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await apiFetch<UserProfile>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          prefix: prefix.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          organization: organization.trim(),
          agencyType,
        }),
      });
      updateUserState(updated);
      setProfileMsg('บันทึกข้อมูลโปรไฟล์เรียบร้อยแล้ว');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword.length < 8) {
      setPwdErr('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await apiFetch<AuthResponse>('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSession(res);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว และเพิกถอนเซสชันจากอุปกรณ์อื่นทั้งหมดแล้ว');
    } catch (err) {
      setPwdErr(err instanceof Error ? err.message : 'ไม่สามารถเปลี่ยนรหัสผ่านได้');
    } finally {
      setSavingPwd(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-sm text-[#0B101E] dark:text-[#F1F4F9] focus:outline-none focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF]';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-b border-[#D4D9E0] dark:border-[#2E3D70] pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0083FF] uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" /> Account & Security Settings
        </div>
        <h1 className="text-2xl font-bold text-[#131D42] dark:text-[#F1F4F9] mt-1">
          ข้อมูลส่วนตัวและความปลอดภัยบัญชี
        </h1>
        <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] mt-1">
          จัดการข้อมูลผู้เข้าอบรม สังกัดหน่วยงาน และเปลี่ยนรหัสผ่าน (เชื่อมต่อผ่าน HttpOnly Session Cookie)
        </p>
      </div>

      {/* Account Identity & Profile Photo Upload */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] overflow-hidden shadow-sm">
        <div className="h-1 w-full mrtc-crimson-stripe" />
        <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <UserAvatar avatarUrl={user.avatarUrl} fullName={user.fullName} size="lg" />
              <label
                className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-[#0083FF] hover:bg-[#006FD6] text-white flex items-center justify-center shadow-md cursor-pointer border-2 border-white dark:border-[#162049] transition"
                title="เปลี่ยนรูปโปรไฟล์"
              >
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadAvatar}
                  disabled={uploadingAvatar}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <div className="text-lg font-bold text-[#131D42] dark:text-[#F1F4F9]">{user.fullName}</div>
              <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                @{user.username} • {user.organization}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] text-xs font-semibold cursor-pointer hover:opacity-90 transition">
                  <Camera className="w-3.5 h-3.5" />
                  {uploadingAvatar ? 'กำลังอัปโหลด...' : 'อัปโหลด / เปลี่ยนรูปโปรไฟล์'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadAvatar}
                    disabled={uploadingAvatar}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                  รองรับ .jpg, .png, .webp (ไม่เกิน 5 MB)
                </span>
              </div>
              {avatarMsg && (
                <div className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {avatarMsg}
                </div>
              )}
              {avatarErr && (
                <div className="mt-1.5 text-xs text-red-600 dark:text-red-400 font-medium">
                  {avatarErr}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm border-t md:border-t-0 md:border-l border-[#D4D9E0] dark:border-[#2E3D70] pt-4 md:pt-0 md:pl-6 shrink-0">
            <div>
              <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">อีเมลลงทะเบียน</div>
              <div className="font-medium text-[#0B101E] dark:text-[#F1F4F9] mt-0.5">{user.email}</div>
            </div>
            <div>
              <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">สิทธิ์ / วิธีลงทะเบียน</div>
              <div className="font-semibold text-[#214B9E] dark:text-[#66A3F0] mt-0.5">
                {user.role} • {user.authMethod}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Edit Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
            <UserCircle2 className="w-5 h-5 text-[#0083FF]" /> แก้ไขข้อมูลส่วนตัวและสังกัด
          </h2>

          {profileErr && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-xs text-red-700 dark:text-red-300">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {profileMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                คำนำหน้า / ยศ
              </label>
              <input
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                ชื่อจริง
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                นามสกุล
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เบอร์โทรศัพท์
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                ประเภทหน่วยงาน
              </label>
              <select
                value={agencyType}
                onChange={(e) => setAgencyType(e.target.value)}
                className={inputClass}
              >
                <option value="POLICE">ข้าราชการตำรวจ (ตร.)</option>
                <option value="GOVERNMENT">หน่วยงานราชการ / รัฐวิสาหกิจ</option>
                <option value="VOLUNTEER">อาสาสมัคร / มูลนิธิ / กู้ภัย</option>
                <option value="PRIVATE">บุคคลทั่วไป / หน่วยงานเอกชน</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              สังกัด / หน่วยงาน (แสดงบนเอกสารรับรอง)
            </label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold transition shadow-sm disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
          </button>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="lg:col-span-5 bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#731B2F] dark:text-[#B03553]" /> เปลี่ยนรหัสผ่าน
            </h2>
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="text-xs text-[#5B6475] dark:text-[#A6B2D3] hover:text-[#0083FF] inline-flex items-center gap-1"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showPwd ? 'ซ่อน' : 'แสดง'}
            </button>
          </div>

          {pwdErr && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-xs text-red-700 dark:text-red-300">
              {pwdErr}
            </div>
          )}
          {pwdMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {pwdMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              รหัสผ่านปัจจุบัน
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              ยืนยันรหัสผ่านใหม่
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#731B2F] hover:bg-[#5A1424] text-white text-sm font-semibold transition shadow-sm disabled:opacity-60"
          >
            <KeyRound className="w-4 h-4" />
            {savingPwd ? 'กำลังอัปเดต...' : 'อัปเดตรหัสผ่าน'}
          </button>
        </form>
      </div>

      {/* NBTC Synthesizer Radio Equipment Registration */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#731B2F] dark:text-[#66A3F0]" /> ทะเบียนเครื่องวิทยุสื่อสาร (กสทช. — Synthesizer ประเภท 2)
          </h2>
          <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
            แจ้งลงทะเบียนยี่ห้อ รุ่น หมายเลขเครื่อง และหมายเลข กสทช. เพื่อให้เจ้าหน้าที่กองตำรวจสื่อสารตรวจสอบและอนุมัติเข้าร่วมข่าย
          </p>
        </div>

        {radioErr && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {radioErr}
          </div>
        )}
        {radioMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {radioMsg}
          </div>
        )}

        <form onSubmit={handleRegisterRadio} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="text"
            value={radioBrand}
            onChange={(e) => setRadioBrand(e.target.value)}
            placeholder="ยี่ห้อ (เช่น ICOM, MOTOROLA)"
            required
            className={inputClass}
          />
          <input
            type="text"
            value={radioModel}
            onChange={(e) => setRadioModel(e.target.value)}
            placeholder="รุ่น (เช่น IC-V86-T)"
            required
            className={inputClass}
          />
          <input
            type="text"
            value={radioSerial}
            onChange={(e) => setRadioSerial(e.target.value)}
            placeholder="หมายเลขเครื่อง (Serial Number)"
            required
            className={inputClass}
          />
          <input
            type="text"
            value={radioNbtc}
            onChange={(e) => setRadioNbtc(e.target.value)}
            placeholder="หมายเลขทะเบียน กสทช. / ปท."
            required
            className={inputClass}
          />
          <input
            type="text"
            value={radioNetwork}
            onChange={(e) => setRadioNetwork(e.target.value)}
            placeholder="ข่ายสื่อสารที่ขอเข้าร่วม"
            required
            className={inputClass}
          />
          <button
            type="submit"
            disabled={savingRadio}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold transition disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {savingRadio ? 'กำลังส่งคำขอ...' : 'ยื่นลงทะเบียนเครื่องวิทยุ'}
          </button>
        </form>

        {radios.length > 0 && (
          <div className="space-y-2 pt-2">
            {radios.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl bg-[#F5F7F9] dark:bg-[#101736] border border-[#D4D9E0]/70 dark:border-[#2E3D70] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-[#0B101E] dark:text-[#F1F4F9]">
                    {r.brand} {r.model}{' '}
                    <span
                      className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : r.status === 'REJECTED'
                            ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {r.status === 'APPROVED'
                        ? 'อนุมัติเข้าร่วมข่ายแล้ว'
                        : r.status === 'REJECTED'
                          ? 'ไม่ผ่านการตรวจสอบ'
                          : 'รอเจ้าหน้าที่ตรวจสอบ'}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                    S/N: {r.serialNumber} • กสทช.: {r.nbtcNumber} • {r.networkName}
                  </div>
                  {r.officerRemark && (
                    <div className="text-[11px] text-[#214B9E] dark:text-[#66A3F0]">
                      หมายเหตุเจ้าหน้าที่: {r.officerRemark}
                    </div>
                  )}
                </div>
                {r.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => handleDeleteRadio(r.id)}
                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    title="ยกเลิกคำขอ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exam Attempt History & Certificate Summary */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#0083FF]" /> ประวัติการสอบวัดความรู้และใบรับรองของฉัน
            </h2>
            <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
              สรุปผลการทำแบบทดสอบทุกหลักสูตร พร้อมสถานะการรับรอง
            </p>
          </div>
          <Link
            to="/certificates"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] text-xs font-semibold text-[#214B9E] dark:text-[#66A3F0] hover:bg-slate-50 dark:hover:bg-white/5 transition"
          >
            <Award className="w-4 h-4" /> ดูใบรับรองทั้งหมด ({certs.length})
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-xl bg-[#F5F7F9] dark:bg-[#101736] p-3 border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
            <div className="text-xl font-bold text-[#131D42] dark:text-[#F1F4F9]">{attempts.length}</div>
            <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">เข้าสอบทั้งหมด</div>
          </div>
          <div className="rounded-xl bg-[#F5F7F9] dark:bg-[#101736] p-3 border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
            <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{passedCount}</div>
            <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">สอบผ่านเกณฑ์</div>
          </div>
          <div className="rounded-xl bg-[#F5F7F9] dark:bg-[#101736] p-3 border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
            <div className="text-xl font-bold text-[#0083FF]">{activeCertCount}</div>
            <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">ใบรับรองใช้งานได้</div>
          </div>
          <div className="rounded-xl bg-[#F5F7F9] dark:bg-[#101736] p-3 border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
            <div
              className={`text-xl font-bold ${
                expiringCertCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-[#5B6475] dark:text-[#A6B2D3]'
              }`}
            >
              {expiringCertCount}
            </div>
            <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">ใกล้หมดอายุ / หมดอายุ</div>
          </div>
        </div>

        {loadingHistory ? (
          <div className="py-6 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
            กำลังโหลดประวัติการสอบ...
          </div>
        ) : attempts.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3] border border-dashed border-[#D4D9E0] dark:border-[#2E3D70] rounded-xl">
            ยังไม่มีประวัติการทำแบบทดสอบ{' '}
            <Link to="/courses" className="text-[#0083FF] font-semibold hover:underline">
              ไปที่หน้าหลักสูตรอบรม
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4D9E0] dark:border-[#2E3D70] text-[#5B6475] dark:text-[#A6B2D3]">
                  <th className="py-2.5 pr-3 font-semibold">หลักสูตร</th>
                  <th className="py-2.5 px-3 font-semibold">คะแนน</th>
                  <th className="py-2.5 px-3 font-semibold">ผลประเมิน</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">วัน-เวลาส่งคำตอบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4D9E0]/60 dark:divide-[#2E3D70]/70">
                {attempts.map((att) => (
                  <tr key={att.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                        {att.course?.code || 'MRTC'}
                      </div>
                      <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] line-clamp-1">
                        {att.course?.title || 'หลักสูตรอบรมวิทยุสื่อสาร'}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#131D42] dark:text-[#F1F4F9]">
                      {att.scorePercent}%{' '}
                      <span className="font-normal text-[#5B6475] dark:text-[#A6B2D3]">
                        ({att.correctCount}/{att.totalQuestions})
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {att.passed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> สอบผ่าน
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> ไม่ผ่าน
                        </span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right text-[#5B6475] dark:text-[#A6B2D3] whitespace-nowrap">
                      {att.submittedAt
                        ? new Date(att.submittedAt).toLocaleString('th-TH', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
