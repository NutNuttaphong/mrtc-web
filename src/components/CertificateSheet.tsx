import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CertificateRecord } from '../types';
import { PoliceEmblem } from './PoliceEmblem';

function formatThaiDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export const CertificateSheet: React.FC<{ certificate: CertificateRecord }> = ({ certificate }) => {
  const verifyUrl =
    certificate.verifyUrl ||
    `${window.location.origin}/verify?code=${encodeURIComponent(certificate.certificateNo)}`;

  const isRevoked = certificate.status === 'REVOKED';

  return (
    <div className="print-certificate-sheet [print-color-adjust:exact] [-webkit-print-color-adjust:exact] relative bg-white border-4 border-double border-rtp-gold rounded-xl shadow-xl p-6 sm:p-10 max-w-4xl mx-auto overflow-hidden">
      {/* Official Royal Thai Police Emblem Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center pt-10"
      >
        <PoliceEmblem className="w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] opacity-[0.14] drop-shadow-none" />
      </div>

      {isRevoked && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
          <div className="-rotate-12 border-4 border-red-600 text-red-600 font-extrabold text-4xl sm:text-5xl px-8 py-3 rounded-lg bg-white/85">
            REVOKED / เพิกถอนแล้ว
          </div>
        </div>
      )}

      {/* Inner Gold Frame */}
      <div className="relative z-10 border border-rtp-maroon/30 p-6 sm:p-8 rounded-lg">
        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <PoliceEmblem className="w-20 h-20 mb-3" />
          <div className="text-xs uppercase tracking-[0.22em] text-rtp-gold font-semibold">
            Royal Thai Police • Police Communications Bureau
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-rtp-maroon mt-1">
            เอกสารรับรองการผ่านการอบรมและเข้าร่วมข่ายวิทยุสื่อสาร
          </h2>
          <p className="text-sm text-rtp-navy font-medium mt-0.5">
            MRTC Synthesizer Online Certificate (ประเภท 2)
          </p>
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700">
            เลขที่เอกสารรับรอง: <strong className="text-rtp-maroon">{certificate.certificateNo}</strong>
          </div>
        </div>

        {/* Body */}
        <div className="mt-8 text-center space-y-3">
          <p className="text-sm text-slate-600">กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ ขอรับรองว่า</p>
          <div className="text-2xl sm:text-3xl font-bold text-rtp-navy tracking-tight">
            {certificate.holderFullName}
          </div>
          <div className="text-sm text-slate-600 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span>เลขประจำตัวประชาชน: {certificate.holderCitizenIdMask}</span>
            <span>•</span>
            <span>สังกัด/หน่วยงาน: {certificate.holderOrganization}</span>
          </div>

          <p className="text-sm text-slate-700 max-w-2xl mx-auto pt-2 leading-relaxed">
            ได้ผ่านการอบรมและทดสอบวัดความรู้ความเข้าใจตามมาตรฐานของสำนักงานตำรวจแห่งชาติ ในหลักสูตร
          </p>
          <div className="text-base sm:text-lg font-semibold text-rtp-maroon bg-red-50/60 border border-red-100 rounded-lg py-2.5 px-4 max-w-2xl mx-auto">
            {certificate.course?.title ||
              'หลักสูตรการใช้เครื่องวิทยุคมนาคมแบบสังเคราะห์ความถี่ (Synthesizer ประเภท 2)'}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-4 text-xs">
            <div className="bg-slate-50/75 border border-slate-200/90 rounded-lg p-3">
              <div className="text-slate-500">คะแนนสอบวัดผล</div>
              <div className="text-base font-bold text-emerald-700 mt-0.5">
                {certificate.scorePercent}% (ผ่านเกณฑ์)
              </div>
            </div>
            <div className="bg-slate-50/75 border border-slate-200/90 rounded-lg p-3">
              <div className="text-slate-500">วันที่ออกใบรับรอง</div>
              <div className="text-sm font-semibold text-slate-800 mt-0.5">
                {formatThaiDate(certificate.issuedAt)}
              </div>
            </div>
            <div className="bg-slate-50/75 border border-slate-200/90 rounded-lg p-3">
              <div className="text-slate-500">วันหมดอายุ</div>
              <div className="text-sm font-semibold text-slate-800 mt-0.5">
                {formatThaiDate(certificate.expiresAt)}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Signature + QR */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-white border border-slate-300 rounded-lg shadow-sm">
              <QRCodeSVG value={verifyUrl} size={88} level="M" />
            </div>
            <div className="text-left text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">สแกน QR Code เพื่อตรวจสอบสถานะ</div>
              <div>ตรวจสอบออนไลน์ที่หน้า Verify MRTC</div>
              <div className="font-mono text-[11px] text-slate-500">
                HASH: {certificate.verificationHash}
              </div>
            </div>
          </div>

          <div className="text-center sm:text-right">
            <div className="text-xs text-slate-500 mb-3">รับรองด้วยระบบอิเล็กทรอนิกส์ (MRTC Digital Sign)</div>
            <div className="font-semibold text-sm text-rtp-navy">ผู้บังคับการกองตำรวจสื่อสาร</div>
            <div className="text-xs text-slate-500">{certificate.issuedBy}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
