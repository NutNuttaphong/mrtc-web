import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PoliceEmblem } from '../components/PoliceEmblem';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', end: true, label: 'ภาพรวม & Audit Log', icon: LayoutDashboard },
  { to: '/admin/courses', end: false, label: 'หลักสูตร & วิดีโอ MP4', icon: Video },
  { to: '/admin/certificates', end: false, label: 'ทะเบียนใบรับรอง & PDF', icon: Award },
  { to: '/admin/announcements', end: false, label: 'ข่าวสารและประกาศ', icon: Megaphone },
  { to: '/admin/questions', end: false, label: 'คลังข้อสอบปรนัย', icon: ClipboardList },
];

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/admin': {
    title: 'ภาพรวมระบบและประวัติการใช้งาน (Overview & Audit Log)',
    subtitle: 'สรุปสถิติผู้เข้าอบรม ใบรับรอง และกิจกรรมสำคัญล่าสุดในระบบ MRTC',
  },
  '/admin/courses': {
    title: 'จัดการหลักสูตรและสื่อวิดีโออบรม (Courses & Video Lessons)',
    subtitle: 'เพิ่มบทเรียน อัปโหลดไฟล์วิดีโอ .mp4/.webm และตั้งเวลาบังคับรับชม',
  },
  '/admin/certificates': {
    title: 'ทะเบียนเอกสารรับรองการเข้าร่วมข่าย (Certificates Registry)',
    subtitle: 'ค้นหา ดาวน์โหลดไฟล์ PDF ทางการ เพิกถอน หรือคืนสิทธิ์ใบรับรอง',
  },
  '/admin/announcements': {
    title: 'จัดการข่าวสารและประกาศ (Announcements)',
    subtitle: 'เผยแพร่ข่าวประชาสัมพันธ์ ตารางการสอบ และระเบียบกองตำรวจสื่อสาร',
  },
  '/admin/questions': {
    title: 'จัดการคลังข้อสอบปรนัย (Question Bank)',
    subtitle: 'เพิ่ม ค้นหา และบริหารจัดการข้อสอบ 4 ตัวเลือก ก. ข. ค. ง. รายหลักสูตร',
  },
};

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pageMeta = ROUTE_TITLES[location.pathname] || ROUTE_TITLES['/admin'];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-rtp-maroon text-white shadow-sm border border-rtp-gold/40'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-rtp-navy text-white">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <Link to="/admin" className="flex items-center gap-3">
          <PoliceEmblem className="w-10 h-10 shrink-0" />
          <div className="leading-tight">
            <div className="font-bold text-base tracking-tight text-white">
              MRTC <span className="text-rtp-goldLight">ADMIN</span>
            </div>
            <div className="text-[11px] text-slate-400">กองตำรวจสื่อสาร ตร.</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          aria-label="ปิดเมนู"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar Menu */}
      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Back-Office Management
        </div>
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={sidebarLinkClass}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-white/10 space-y-2 bg-slate-950/30">
        <Link
          to="/"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" /> ไปยังหน้าเว็บผู้ใช้งาน (Public)
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-800/40 text-xs font-semibold text-red-200 transition"
        >
          <LogOut className="w-3.5 h-3.5" /> ออกจากระบบเจ้าหน้าที่
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 shadow-xl sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Dedicated Admin Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="เปิดเมนูเจ้าหน้าที่"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-rtp-maroon shrink-0 hidden sm:block" />
                <h1 className="text-sm sm:text-base font-bold text-rtp-navy truncate">
                  {pageMeta.title}
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800">{user?.fullName}</div>
              <div className="text-[10px] font-semibold text-rtp-maroon">
                {user?.role} • {user?.organization}
              </div>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-rtp-maroon/10 text-rtp-maroon text-[11px] font-bold">
              {user?.role}
            </span>
          </div>
        </header>

        {/* Admin Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
