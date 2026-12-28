import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Award, Download, ExternalLink, Printer, RefreshCw } from 'lucide-react';
import { apiDownloadFile, apiFetch } from '../api/client';
import { CertificateRecord } from '../types';
import { CertificateSheet } from '../components/CertificateSheet';

export const CertificatesPage: React.FC = () => {
  const [certs, setCerts] = useState<CertificateRecord[]>([]);
  const [selected, setSelected] = useState<CertificateRecord | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setError('');
    apiFetch<CertificateRecord[]>('/certificates/me')
      .then((data) => {
        setCerts(data);
        if (data.length > 0) setSelected(data[0]);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลใบรับรองได้'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadPdf = async () => {
    if (!selected) return;
    setDownloading(true);
    setError('');
    try {
      await apiDownloadFile(
        `/certificates/${selected.id}/pdf`,
        `${selected.certificateNo}.pdf`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ดาวน์โหลดไฟล์ PDF ไม่สำเร็จ');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[#D4D9E0] dark:border-[#2E3D70] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
            <Award className="w-6 h-6 text-[#0083FF]" /> เอกสารรับรองการเข้าร่วมข่ายของฉัน
          </h1>
          <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] mt-1">
            ตรวจสอบสถานะ ดาวน์โหลดไฟล์ PDF ทางการจากเซิร์ฟเวอร์ หรือพิมพ์ใบรับรองขนาด A4 พร้อม QR Code
          </p>
        </div>

        {selected && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/verify?code=${encodeURIComponent(selected.certificateNo)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] text-[#0B101E] dark:text-[#F1F4F9] text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5 transition"
            >
              <ExternalLink className="w-4 h-4" /> หน้าตรวจสอบสาธารณะ
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] text-[#131D42] dark:text-[#F1F4F9] text-xs sm:text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/5 transition"
            >
              <Printer className="w-4 h-4" /> พิมพ์หน้าเว็บ
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs sm:text-sm font-semibold disabled:opacity-60 shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'กำลังสร้างไฟล์ PDF...' : 'ดาวน์โหลด PDF ทางการ (Server)'}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="no-print p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">กำลังโหลดข้อมูลใบรับรอง...</div>
      ) : certs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Award className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-bold text-slate-800">ยังไม่มีใบรับรองในบัญชีของคุณ</div>
          <p className="text-sm text-slate-500">
            กรุณาเข้าเรียนหลักสูตรวิทยุสื่อสารสังเคราะห์ความถี่และสอบให้ผ่านเกณฑ์ 80%
          </p>
          <Link
            to="/courses"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold"
          >
            ไปที่หลักสูตรอบรม
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {certs.length > 1 && (
            <div className="no-print flex flex-wrap gap-2">
              {certs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelected(c)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                    selected?.id === c.id
                      ? 'bg-rtp-maroon text-white border-rtp-maroon'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-rtp-maroon'
                  }`}
                >
                  {c.certificateNo} — {c.course?.code}
                </button>
              ))}
            </div>
          )}

          {selected &&
            (selected.renewalStatus === 'EXPIRING_SOON' || selected.renewalStatus === 'EXPIRED') && (
              <div
                className={`no-print rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  selected.renewalStatus === 'EXPIRED'
                    ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <div className="font-bold">
                      {selected.renewalStatus === 'EXPIRED'
                        ? 'เอกสารรับรองฉบับนี้หมดอายุแล้ว'
                        : `เอกสารรับรองใกล้หมดอายุ (เหลืออีก ${selected.daysUntilExpiry} วัน)`}
                    </div>
                    <p className="opacity-90 mt-0.5">
                      กรุณาเข้าทบทวนหลักสูตรและทำแบบทดสอบใหม่เพื่อต่ออายุสิทธิ์การเข้าร่วมข่ายวิทยุสื่อสาร
                    </p>
                  </div>
                </div>
                <Link
                  to={selected.course?.id ? `/courses/${selected.course.id}` : '/courses'}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shrink-0 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> อบรมและสอบต่ออายุ
                </Link>
              </div>
            )}

          {selected && <CertificateSheet certificate={selected} />}
        </div>
      )}
    </div>
  );
};
