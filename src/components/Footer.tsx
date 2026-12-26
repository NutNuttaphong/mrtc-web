import React from 'react';
import { Link } from 'react-router-dom';
import { PoliceEmblem } from './PoliceEmblem';

export const Footer: React.FC = () => {
  return (
    <footer className="no-print bg-rtp-navy text-slate-300 border-t-4 border-rtp-gold mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <PoliceEmblem className="w-10 h-10" />
            <div>
              <div className="text-white font-bold text-base">MRTC — Royal Thai Police</div>
              <div className="text-xs text-rtp-goldLight">กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ</div>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            ระบบอบรมและรับรองการใช้เครื่องวิทยุคมนาคมแบบสังเคราะห์ความถี่ (Synthesizer Online Certificate)
            เพื่อยกระดับมาตรฐานวินัยการสื่อสารและการออกเอกสารรับรองการเข้าร่วมข่ายวิทยุสื่อสาร
          </p>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">บริการหลัก</h3>
          <ul className="space-y-2 text-xs">
            <li>
              <Link to="/courses" className="hover:text-rtp-goldLight transition">
                หลักสูตรอบรมวิทยุสื่อสารสังเคราะห์ความถี่
              </Link>
            </li>
            <li>
              <Link to="/verify" className="hover:text-rtp-goldLight transition">
                ตรวจสอบเอกสารรับรองการเข้าร่วมข่าย (QR / Serial)
              </Link>
            </li>
            <li>
              <Link to="/knowledge" className="hover:text-rtp-goldLight transition">
                คลังความรู้ คู่มือการใช้งาน และกฎหมาย กสทช.
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-rtp-goldLight transition">
                สมัครสมาชิก 6 ขั้นตอน (รองรับ ThaiD Sandbox)
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">ข้อมูลติดต่อหน่วยงาน</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ
            <br />
            ถนนพระรามที่ 1 แขวงปทุมวัน เขตปทุมวัน กรุงเทพมหานคร 10330
            <br />
            เวลาทำการ: วันจันทร์ - ศุกร์ เวลา 08:30 - 16:30 น.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear() + 543} MRTC Synthesizer Online Certificate — Royal Thai Police (RTP)
      </div>
    </footer>
  );
};
