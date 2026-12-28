import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, FileSearch, ShieldAlert, XCircle } from 'lucide-react';
import { apiFetch } from '../api/client';
import { PublicVerifyResponse } from '../types';

export const VerifyCertificatePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<PublicVerifyResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runVerify = async (value: string) => {
    if (!value.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<PublicVerifyResponse>(
        `/certificates/verify?code=${encodeURIComponent(value.trim())}`,
      );
      setResult(res);
    } catch {
      setResult({
        valid: false,
        status: 'NOT_FOUND',
        message: 'ไม่สามารถเชื่อมต่อระบบตรวจสอบได้',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      runVerify(initialCode);
    }
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setSearchParams({ code: code.trim() });
    runVerify(code.trim());
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0]">
          <FileSearch className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-[#131D42] dark:text-[#F1F4F9]">
          ตรวจสอบเอกสารรับรองการเข้าร่วมข่าย (MRTC Verify)
        </h1>
        <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3]">
          ตรวจสอบความถูกต้องของใบรับรองการใช้เครื่องวิทยุสื่อสารสังเคราะห์ความถี่แบบเรียลไทม์โดยไม่ต้องเข้าสู่ระบบ
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="กรอกเลขที่ใบรับรอง เช่น MRTC-2569-100001 หรือ Verification Hash"
          className="flex-1 px-4 py-3 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-sm text-[#0B101E] dark:text-[#F1F4F9] focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm transition shrink-0 shadow-sm"
        >
          {loading ? 'กำลังตรวจสอบ...' : 'ตรวจสอบทันที'}
        </button>
      </form>

      <div className="text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
        ทดลองตรวจสอบใบรับรองตัวอย่าง:{' '}
        <button
          type="button"
          onClick={() => {
            setCode('MRTC-2569-100001');
            setSearchParams({ code: 'MRTC-2569-100001' });
            runVerify('MRTC-2569-100001');
          }}
          className="font-mono font-semibold text-[#0083FF] hover:underline"
        >
          MRTC-2569-100001
        </button>
      </div>

      {result && (
        <div
          className={`rounded-2xl border-2 p-6 shadow-md ${
            result.valid
              ? 'bg-emerald-50/60 border-emerald-400'
              : result.status === 'REVOKED'
                ? 'bg-red-50/70 border-red-400'
                : 'bg-amber-50/70 border-amber-400'
          }`}
        >
          <div className="flex items-start gap-3">
            {result.valid ? (
              <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
            ) : result.status === 'REVOKED' ? (
              <ShieldAlert className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
            ) : result.status === 'EXPIRED' ? (
              <AlertTriangle className="w-7 h-7 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-7 h-7 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold text-lg text-slate-900">
                {result.valid
                  ? 'ยืนยันความถูกต้อง: เอกสารรับรองมีผลบังคับใช้'
                  : result.status === 'REVOKED'
                    ? 'แจ้งเตือน: เอกสารรับรองนี้ถูกเพิกถอนแล้ว'
                    : 'ไม่พบเอกสารรับรองที่ถูกต้อง'}
              </div>
              <p className="text-sm text-slate-700 mt-0.5">{result.message}</p>
            </div>
          </div>

          {result.certificate && (
            <div className="mt-5 bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">เลขที่ใบรับรอง</div>
                <div className="font-mono font-bold text-rtp-maroon">
                  {result.certificate.certificateNo}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">สถานะ</div>
                <div className="font-bold text-slate-900">{result.certificate.status}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">ชื่อผู้ได้รับการรับรอง</div>
                <div className="font-semibold text-slate-900">{result.certificate.holderFullName}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">เลขประจำตัวประชาชน (ปกปิดตาม PDPA)</div>
                <div className="font-mono text-slate-800">{result.certificate.holderCitizenIdMask}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-500">สังกัด / หน่วยงาน</div>
                <div className="font-medium text-slate-800">{result.certificate.holderOrganization}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-500">หลักสูตรที่ผ่านการรับรอง</div>
                <div className="font-semibold text-rtp-navy">{result.certificate.courseTitle}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">วันที่ออกใบรับรอง</div>
                <div>{new Date(result.certificate.issuedAt).toLocaleDateString('th-TH')}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">วันหมดอายุ</div>
                <div>{new Date(result.certificate.expiresAt).toLocaleDateString('th-TH')}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
