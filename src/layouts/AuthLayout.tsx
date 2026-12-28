import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { PoliceEmblem } from '../components/PoliceEmblem';
import { ThemeToggleButton } from '../components/ThemeToggleButton';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen font-brand flex flex-col lg:grid lg:grid-cols-[44%_1fr] mrtc-auth-canvas text-[#0B101E] dark:text-[#F1F4F9]">
      {/* Left Brand Panel (44% Desktop / Top Rounded Banner Mobile) */}
      <aside className="relative mrtc-brand-grid text-white px-6 pt-8 pb-16 lg:py-12 lg:px-12 flex flex-col justify-between rounded-b-[2rem] lg:rounded-none overflow-hidden shadow-xl lg:shadow-none">
        {/* Mobile Theme Toggle inside Banner */}
        <div className="lg:hidden absolute top-4 right-4 z-20">
          <ThemeToggleButton className="!bg-white/10 !border-white/25 !text-white hover:!border-white/60" />
        </div>

        {/* Top Spacer on Desktop */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-white/60">
          <span className="inline-block w-2 h-2 rounded-full bg-[#0083FF]" />
          <span>Royal Thai Police • Police Communications Bureau</span>
        </div>

        {/* Center Brand Identity */}
        <div className="my-auto flex flex-col items-center lg:items-start text-center lg:text-left max-w-md mx-auto lg:mx-0">
          <Link
            to="/"
            className="h-16 w-16 lg:h-24 lg:w-24 rounded-2xl lg:rounded-3xl border border-white/25 bg-white/10 backdrop-blur-sm shadow-lg flex items-center justify-center mb-5 hover:bg-white/15 transition"
          >
            <PoliceEmblem className="h-12 w-12 -translate-x-[4%] -translate-y-[6%] drop-shadow-lg lg:h-[4.5rem] lg:w-[4.5rem]" />
          </Link>

          <p className="text-xs sm:text-sm font-medium tracking-wide text-white/75">
            กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ
          </p>
          <h1 className="mt-1.5 text-xl sm:text-2xl lg:text-[1.75rem] font-semibold leading-tight text-white">
            ระบบอบรมและรับรองการใช้เครื่องวิทยุสื่อสาร
          </h1>
          <p className="mt-1 text-sm font-medium text-white/80">
            MRTC Synthesizer Online Certificate
          </p>

          {/* Signature Crimson Divider Bar (Desktop) */}
          <div className="hidden lg:block w-16 h-1.5 rounded-full bg-[#731B2F] my-6" />

          {/* Extended Thai Course Description (Desktop) */}
          <p className="hidden lg:block text-sm leading-relaxed text-white/75">
            หลักสูตรอบรมออนไลน์และทดสอบมาตรฐานความรู้สำหรับผู้ใช้งานเครื่องวิทยุคมนาคมแบบสังเคราะห์ความถี่
            (Synthesizer ประเภท 2) เพื่อขอรับเอกสารรับรองการเข้าร่วมข่ายวิทยุสื่อสารของสำนักงานตำรวจแห่งชาติ
            พร้อมระบบตรวจสอบสถานะผ่าน QR Code ตลอด 24 ชั่วโมง
          </p>
        </div>

        {/* Bottom Copyright & Version (Desktop) */}
        <div className="hidden lg:flex items-center justify-between text-xs text-white/50 pt-6 border-t border-white/10">
          <span>© สำนักงานตำรวจแห่งชาติ</span>
          <span className="font-mono">MRTC v3.0</span>
        </div>
      </aside>

      {/* Right Auth Panel (56% Desktop / Overlapping Card Mobile) */}
      <section className="relative flex-1 flex flex-col items-center justify-center px-4 pb-10 lg:py-10 lg:px-10">
        {/* Desktop Floating Theme Toggle */}
        <div className="hidden lg:block fixed top-6 right-6 z-30">
          <ThemeToggleButton />
        </div>

        {/* Outlet Card Container (overlaps upward on mobile) */}
        <div className="w-full -mt-10 lg:mt-0 z-10 flex justify-center">
          <Outlet />
        </div>

        {/* Mobile Footer */}
        <div className="lg:hidden mt-8 text-center text-xs text-[#5B6475] dark:text-[#A6B2D3]">
          © สำนักงานตำรวจแห่งชาติ · กองตำรวจสื่อสาร · MRTC v3.0
        </div>
      </section>
    </div>
  );
};
