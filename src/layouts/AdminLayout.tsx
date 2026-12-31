import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Radio,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PoliceEmblem } from '../components/PoliceEmblem';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { UserAvatar } from '../components/UserAvatar';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', end: true, label: 'ภาพรวม & Audit Log', icon: LayoutDashboard },
  { to: '/admin/courses', end: false, label: 'หลักสูตร & วิดีโอ MP4', icon: Video },
  { to: '/admin/certificates', end: false, label: 'ทะเบียนใบรับรอง & CSV', icon: Award },
  { to: '/admin/radios', end: false, label: 'ทะเบียนวิทยุ (กสทช.)', icon: Radio },
  { to: '/admin/users', end: false, label: 'ผู้ใช้งานและสิทธิ์', icon: Users },
  { to: '/admin/announcements', end: false, label: 'ข่าวสารและประกาศ', icon: Megaphone },
  { to: '/admin/knowledge', end: false, label: 'คลังความรู้และกฎหมาย', icon: BookOpen },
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
    title: 'ทะเบียนเอกสารรับรองการเข้าร่วมข่าย (Certificates Registry & CSV)',
    subtitle: 'ค้นหา ดาวน์โหลดไฟล์ PDF/CSV ทางการ เพิกถอน หรือคืนสิทธิ์ใบรับรอง',
  },
  '/admin/radios': {
    title: 'ตรวจสอบทะเบียนเครื่องวิทยุสื่อสาร กสทช. (Radio Equipment Registry)',
    subtitle: 'พิจารณาอนุมัติหรือไม่อนุมัติคำขอลงทะเบียนเครื่องวิทยุสังเคราะห์ความถี่เข้าร่วมข่าย',
  },
  '/admin/users': {
    title: 'จัดการผู้ใช้งานและสิทธิ์การเข้าถึง (Users & RBAC Management)',
    subtitle: 'ค้นหาบัญชี ปรับบทบาท (TRAINEE / OFFICER / ADMIN) และระงับบัญชีที่ไม่เหมาะสม',
  },
  '/admin/announcements': {
    title: 'จัดการข่าวสารและประกาศ (Announcements)',
    subtitle: 'เผยแพร่ข่าวประชาสัมพันธ์ ตารางการสอบ และระเบียบกองตำรวจสื่อสาร',
  },
  '/admin/knowledge': {
    title: 'จัดการคลังความรู้และกฎหมาย กสทช. (Knowledge Base)',
    subtitle: 'เพิ่มหรือลบบทความคู่มือการใช้วิทยุสื่อสาร รหัส ว. และข้อกฎหมายที่เกี่ยวข้อง',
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

  const pageMeta =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/admin/courses/')
      ? {
          title: 'แก้ไขหลักสูตร สื่อวิดีโอ และชุดข้อสอบ (Course Editor)',
          subtitle: 'จัดการรายละเอียดหลักสูตร รูปปก สื่อวิดีโอบทเรียนทั้งหมด และเลือกชุดข้อสอบประจำหลักสูตร',
        }
      : location.pathname.startsWith('/admin/questions/sets/')
        ? {
            title: 'จัดการข้อสอบภายในชุด (Question Set Editor)',
            subtitle: 'เพิ่ม ตรวจสอบ และบริหารข้อสอบปรนัย 4 ตัวเลือก ก. ข. ค. ง. ภายในชุดข้อสอบที่เลือก',
          }
        : ROUTE_TITLES['/admin']);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-[#0083FF] text-white shadow-sm'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full mrtc-brand-grid text-white">
      <div className="h-1 w-full mrtc-crimson-stripe shrink-0" />
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between gap-3">
        <Link to="/admin" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 p-1 flex items-center justify-center shrink-0">
            <PoliceEmblem className="w-8 h-8" />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-base tracking-tight text-white">
              MRTC <span className="text-[#66A3F0]">ADMIN</span>
            </div>
            <div className="text-[11px] text-[#A6B2D3]">กองตำรวจสื่อสาร ตร.</div>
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
    <div className="min-h-screen flex bg-[#F5F7F9] dark:bg-[#101736] text-[#0B101E] dark:text-[#F1F4F9] transition-colors">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#2E3D70]/50 shadow-xl sticky top-0 h-screen">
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
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#162049]/95 backdrop-blur border-b border-[#D4D9E0] dark:border-[#2E3D70] px-4 sm:px-6 flex items-center justify-between gap-4 shadow-sm transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#5B6475] dark:text-[#A6B2D3] hover:bg-slate-100 dark:hover:bg-white/5"
              aria-label="เปิดเมนูเจ้าหน้าที่"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0083FF] shrink-0 hidden sm:block" />
                <h1 className="text-sm sm:text-base font-bold text-[#131D42] dark:text-[#F1F4F9] truncate">
                  {pageMeta.title}
                </h1>
              </div>
              <p className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] truncate hidden sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggleButton />
            <Link
              to="/profile"
              className="inline-flex items-center gap-2.5 px-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition"
              title="จัดการโปรไฟล์และรูปประจำตัว"
            >
              <UserAvatar avatarUrl={user?.avatarUrl} fullName={user?.fullName} size="sm" />
              <div className="text-left hidden sm:block">
                <div className="text-xs font-bold text-[#0B101E] dark:text-[#F1F4F9]">
                  {user?.fullName}
                </div>
                <div className="text-[10px] font-semibold text-[#731B2F] dark:text-[#66A3F0]">
                  {user?.role} • {user?.organization}
                </div>
              </div>
            </Link>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] text-[11px] font-bold">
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
