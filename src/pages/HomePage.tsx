import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileSearch,
  Megaphone,
  Radio,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { Announcement, PortalStats } from '../types';
import { useAuth } from '../context/AuthContext';

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<PortalStats | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [quickCode, setQuickCode] = useState('');

  useEffect(() => {
    apiFetch<PortalStats>('/portal/stats').then(setStats).catch(() => null);
    apiFetch<Announcement[]>('/portal/announcements')
      .then(setAnnouncements)
      .catch(() => null)
      .finally(() => setLoadingAnnouncements(false));
  }, []);

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCode.trim()) return;
    navigate(`/verify?code=${encodeURIComponent(quickCode.trim())}`);
  };

  const steps = [
    {
      num: '01',
      title: 'สมัครสมาชิก / ยืนยันตัวตน',
      desc: 'ลงทะเบียน 6 ขั้นตอน ยอมรับ PDPA และยืนยัน OTP หรือใช้แอปพลิเคชัน ThaiD',
    },
    {
      num: '02',
      title: 'เข้าอบรมออนไลน์',
      desc: 'ศึกษาหลักสูตรเครื่องวิทยุคมนาคมแบบสังเคราะห์ความถี่ (Synthesizer) ให้ครบทุกบทเรียน',
    },
    {
      num: '03',
      title: 'ทำแบบทดสอบวัดความรู้',
      desc: 'สุ่มข้อสอบมาตรฐานจากคลังข้อสอบ เกณฑ์ผ่าน 80% ตรวจผลทันที',
    },
    {
      num: '04',
      title: 'รับใบรับรองพร้อม QR Code',
      desc: 'พิมพ์เอกสารรับรองการเข้าร่วมข่ายและตรวจสอบสถานะออนไลน์ได้ตลอด 24 ชม.',
    },
  ];

  return (
    <div className="space-y-12">
      {/* Hero Banner matching mrtc.police.go.th Deep Navy Brand Grid */}
      <section className="relative overflow-hidden mrtc-brand-grid text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(0,131,255,0.22),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(115,27,47,0.35),transparent_55%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#A6B2D3] text-xs font-medium backdrop-blur-sm">
              <ShieldCheck className="w-4 h-4 text-[#66A3F0]" />
              สำนักงานตำรวจแห่งชาติ • กองตำรวจสื่อสาร
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight">
              ระบบอบรมและรับรองการใช้เครื่องวิทยุสื่อสาร
              <span className="block text-[#66A3F0] text-lg sm:text-2xl font-semibold mt-2">
                MRTC Synthesizer Online Certificate — Royal Thai Police
              </span>
            </h1>
            <div className="h-1 w-20 rounded-full mrtc-crimson-stripe" />
            <p className="text-slate-200/90 text-sm sm:text-base max-w-2xl leading-relaxed">
              บริการอบรมออนไลน์ ทดสอบมาตรฐานความรู้ และออกเอกสารรับรองการเข้าร่วมข่ายวิทยุสื่อสาร
              แบบสังเคราะห์ความถี่ (Synthesizer ประเภท 2) รองรับการยืนยันตัวตนด้วย ThaiD และตรวจสอบใบรับรองผ่าน QR Code
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {user ? (
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm transition shadow-lg shadow-[#0083FF]/25"
                >
                  เข้าสู่หลักสูตรอบรม <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm transition shadow-lg shadow-[#0083FF]/25"
                  >
                    เข้าสู่ระบบ / ThaiD <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/25 text-white font-semibold text-sm hover:bg-white/20 transition"
                  >
                    <UserPlus className="w-4 h-4" /> สมัครสมาชิกเข้ารับการอบรม
                  </Link>
                </>
              )}
              <Link
                to="/verify"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-white/20 text-slate-100 font-medium text-sm hover:bg-white/15 transition"
              >
                <FileSearch className="w-4 h-4" /> ตรวจสอบใบรับรอง
              </Link>
            </div>
          </div>

          {/* Quick Certificate Verification Box */}
          <div className="lg:col-span-5">
            <div className="bg-white dark:bg-[#162049] text-[#0B101E] dark:text-[#F1F4F9] rounded-2xl overflow-hidden shadow-2xl border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
              <div className="h-1 w-full mrtc-crimson-stripe" />
              <div className="p-6">
                <div className="flex items-center gap-2 text-[#131D42] dark:text-[#F1F4F9] font-bold text-base mb-1">
                  <FileSearch className="w-5 h-5 text-[#0083FF]" /> ตรวจสอบเอกสารรับรองด่วน
                </div>
                <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mb-4">
                  กรอกหมายเลขใบรับรอง (เช่น{' '}
                  <code className="bg-slate-100 dark:bg-[#101736] px-1.5 py-0.5 rounded font-mono text-[#214B9E] dark:text-[#66A3F0]">
                    MRTC-2569-100001
                  </code>
                  ) เพื่อตรวจสอบสถานะการเข้าร่วมข่าย
                </p>
                <form onSubmit={handleQuickVerify} className="space-y-3">
                  <input
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value)}
                    placeholder="กรอกเลขที่ใบรับรอง MRTC-XXXX-XXXXXX"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-sm text-[#0B101E] dark:text-[#F1F4F9] placeholder:text-[#5B6475]/60 dark:placeholder:text-[#A6B2D3]/60 focus:outline-none focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-sm transition shadow-sm"
                  >
                    ตรวจสอบสถานะใบรับรอง
                  </button>
                </form>

                {stats && (
                  <div className="mt-5 pt-4 border-t border-[#D4D9E0]/70 dark:border-[#2E3D70] grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#F5F7F9] dark:bg-[#101736] rounded-xl p-2.5 border border-transparent dark:border-[#2E3D70]/60">
                      <div className="text-lg font-bold text-[#131D42] dark:text-[#F1F4F9]">
                        {stats.totalUsers}
                      </div>
                      <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">สมาชิกในระบบ</div>
                    </div>
                    <div className="bg-[#F5F7F9] dark:bg-[#101736] rounded-xl p-2.5 border border-transparent dark:border-[#2E3D70]/60">
                      <div className="text-lg font-bold text-[#0083FF]">{stats.totalCertificates}</div>
                      <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">ใบรับรองที่ออก</div>
                    </div>
                    <div className="bg-[#F5F7F9] dark:bg-[#101736] rounded-xl p-2.5 border border-transparent dark:border-[#2E3D70]/60">
                      <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {stats.totalCourses}
                      </div>
                      <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">หลักสูตรเปิดสอน</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Process */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-2xl font-bold text-[#131D42] dark:text-[#F1F4F9]">
            ขั้นตอนการขอรับใบรับรอง MRTC ออนไลน์
          </h2>
          <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] mt-1">
            ดำเนินการครบจบในระบบเดียว ตั้งแต่ลงทะเบียนจนถึงพิมพ์เอกสารรับรองการเข้าร่วมข่าย
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((s) => (
            <div
              key={s.num}
              className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm hover:shadow-md hover:border-[#0083FF]/50 transition"
            >
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] font-bold text-sm mb-4">
                {s.num}
              </div>
              <h3 className="font-bold text-[#0B101E] dark:text-[#F1F4F9] text-base mb-1.5">
                {s.title}
              </h3>
              <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Announcements + Quick Links */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#731B2F] dark:text-[#B03553]" /> ข่าวสารและประกาศสำคัญ
            </h2>
          </div>

          <div className="space-y-3">
            {loadingAnnouncements ? (
              <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 text-sm text-[#5B6475] dark:text-[#A6B2D3]">
                กำลังโหลดข่าวสารและประกาศ...
              </div>
            ) : announcements.length === 0 ? (
              <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 text-sm text-[#5B6475] dark:text-[#A6B2D3]">
                ยังไม่มีข่าวสารและประกาศในขณะนี้
              </div>
            ) : (
              announcements.map((item) => (
                <article
                  key={item.id}
                  className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm hover:border-[#0083FF]/50 transition"
                >
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {item.isPinned && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#731B2F] text-white">
                        ปักหมุด
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0]">
                      {item.category}
                    </span>
                    <span className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                      {new Date(item.publishedAt).toLocaleDateString('th-TH', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="font-bold text-[#0B101E] dark:text-[#F1F4F9] text-base">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] mt-1">{item.summary}</p>
                  <p className="text-xs text-[#5B6475]/90 dark:text-[#A6B2D3]/80 mt-2 leading-relaxed">
                    {item.content}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-xl font-bold text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#0083FF]" /> เมนูลัดสำหรับผู้ใช้งาน
          </h2>
          <div className="space-y-3">
            <Link
              to="/courses"
              className="flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-[#162049] border border-[#D4D9E0] dark:border-[#2E3D70] hover:border-[#0083FF] transition shadow-sm"
            >
              <div className="p-2.5 rounded-xl bg-[#731B2F]/10 dark:bg-[#B03553]/20 text-[#731B2F] dark:text-[#F1C4CE]">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm text-[#0B101E] dark:text-[#F1F4F9]">
                  หลักสูตร Synthesizer ออนไลน์
                </div>
                <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
                  เข้าเรียนบทเรียนและทำแบบทดสอบเพื่อรับเอกสารรับรอง
                </div>
              </div>
            </Link>

            <Link
              to="/knowledge"
              className="flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-[#162049] border border-[#D4D9E0] dark:border-[#2E3D70] hover:border-[#0083FF] transition shadow-sm"
            >
              <div className="p-2.5 rounded-xl bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0]">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm text-[#0B101E] dark:text-[#F1F4F9]">
                  คลังความรู้ & คู่มือการใช้งาน
                </div>
                <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
                  ตารางรหัส ว., กฎหมาย กสทช. และคำถามที่พบบ่อย (FAQ)
                </div>
              </div>
            </Link>

            <Link
              to="/certificates"
              className="flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-[#162049] border border-[#D4D9E0] dark:border-[#2E3D70] hover:border-[#0083FF] transition shadow-sm"
            >
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm text-[#0B101E] dark:text-[#F1F4F9]">
                  ดาวน์โหลด / พิมพ์ใบรับรอง
                </div>
                <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
                  พิมพ์เอกสารรับรองขนาด A4 พร้อม QR Code ตรวจสอบได้ทันที
                </div>
              </div>
            </Link>

            {import.meta.env.DEV && (
              <div className="p-4 rounded-2xl mrtc-brand-grid border border-[#2E3D70] text-white space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#66A3F0]">
                  <Users className="w-4 h-4" /> บัญชีทดสอบระบบ (Demo Sandbox)
                </div>
                <div className="text-xs text-slate-200 space-y-1 font-mono">
                  <div>ผู้เข้าอบรม: trainee01 / Trainee@1234</div>
                  <div>เจ้าหน้าที่: admin_rtp / Admin@1234</div>
                  <div>เลขใบรับรองตัวอย่าง: MRTC-2569-100001</div>
                </div>
                <div className="pt-1 flex items-center gap-1.5 text-[11px] text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" /> รองรับ ThaiD Sandbox & Dev OTP
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
