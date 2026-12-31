import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  FileSearch,
  Home,
  LogIn,
  LogOut,
  Menu,
  Radio,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PoliceEmblem } from './PoliceEmblem';
import { ThemeToggleButton } from './ThemeToggleButton';
import { UserAvatar } from './UserAvatar';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-2.5 2xl:px-3 py-2 rounded-xl text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'bg-[#214B9E]/10 text-[#214B9E] dark:bg-[#66A3F0]/15 dark:text-[#66A3F0] font-semibold'
        : 'text-[#5B6475] dark:text-[#A6B2D3] hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#0B101E] dark:hover:text-[#F1F4F9]'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#D4D9E0] dark:border-[#2E3D70] bg-white/95 dark:bg-[#162049]/95 backdrop-blur transition-colors">
      {/* Official 3px Royal Thai Police Crimson Accent Stripe */}
      <div className="h-[3px] w-full mrtc-crimson-stripe" />

      {/* Main Nav */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-[#131D42] p-1 flex items-center justify-center shadow-sm ring-1 ring-[#731B2F]/30 shrink-0">
              <PoliceEmblem className="w-7 h-7" />
            </div>
            <div className="leading-tight whitespace-nowrap">
              <div className="text-base font-bold text-[#131D42] dark:text-[#F1F4F9] tracking-tight flex items-center gap-1.5">
                <span>MRTC</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#731B2F]/10 text-[#731B2F] dark:bg-[#B03553]/25 dark:text-[#F1C4CE]">
                  RTP
                </span>
              </div>
              <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] hidden 2xl:block">
                กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ
              </div>
            </div>
          </Link>

          {/* Desktop Navigation (flex-1 + overflow containment guarantees zero overlap with right actions) */}
          <nav className="hidden xl:flex flex-1 items-center justify-center gap-0.5 2xl:gap-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <NavLink to="/" end className={navLinkClass}>
              <Home className="w-4 h-4 shrink-0" /> หน้าแรก
            </NavLink>
            <NavLink to="/courses" className={navLinkClass}>
              <Radio className="w-4 h-4 shrink-0" /> หลักสูตรอบรม
            </NavLink>
            <NavLink to="/verify" className={navLinkClass}>
              <FileSearch className="w-4 h-4 shrink-0" /> ตรวจสอบใบรับรอง
            </NavLink>
            <NavLink to="/knowledge" className={navLinkClass}>
              <BookOpen className="w-4 h-4 shrink-0" /> คลังความรู้
            </NavLink>
            {user && (
              <NavLink to="/certificates" className={navLinkClass}>
                <Award className="w-4 h-4 shrink-0" /> ใบรับรองของฉัน
              </NavLink>
            )}
            {user && (user.role === 'ADMIN' || user.role === 'OFFICER') && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 shrink-0" /> เจ้าหน้าที่
              </NavLink>
            )}
          </nav>

          {/* Auth Actions & Theme Toggle */}
          <div className="hidden xl:flex items-center gap-2 shrink-0 pl-3 border-l border-[#D4D9E0]/80 dark:border-[#2E3D70]/80">
            <ThemeToggleButton className="!h-9 !w-9 shrink-0" />
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition max-w-[168px] 2xl:max-w-[210px]"
                  title={`${user.fullName} • แก้ไขโปรไฟล์และรูปประจำตัว`}
                >
                  <UserAvatar avatarUrl={user.avatarUrl} fullName={user.fullName} size="sm" />
                  <div className="text-left min-w-0">
                    <div className="text-xs font-semibold text-[#0B101E] dark:text-[#F1F4F9] truncate">
                      {user.fullName}
                    </div>
                    <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] truncate">
                      {user.role === 'ADMIN' ? 'ผู้ดูแลระบบ (ADMIN)' : user.organization}
                    </div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  title="ออกจากระบบ"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 text-[#0B101E] dark:text-[#F1F4F9] border border-[#D4D9E0] dark:border-[#2E3D70] hover:bg-slate-100 dark:hover:bg-white/5 transition"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>ออกจากระบบ</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 text-[#0B101E] dark:text-[#F1F4F9] border border-[#D4D9E0] dark:border-[#2E3D70] hover:bg-slate-100 dark:hover:bg-white/5 transition"
                >
                  <UserPlus className="w-4 h-4 shrink-0" /> สมัครสมาชิก
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 bg-[#0083FF] hover:bg-[#006FD6] text-white shadow-sm transition"
                >
                  <LogIn className="w-4 h-4 shrink-0" /> เข้าสู่ระบบ
                </Link>
              </>
            )}
          </div>

          {/* Mobile / Tablet Controls */}
          <div className="flex xl:hidden items-center gap-2 shrink-0">
            <ThemeToggleButton className="!h-9 !w-9" />
            {user && (
              <Link to="/profile" title={user.fullName}>
                <UserAvatar avatarUrl={user.avatarUrl} fullName={user.fullName} size="sm" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="p-2 rounded-xl text-[#5B6475] dark:text-[#A6B2D3] hover:bg-slate-100 dark:hover:bg-white/5"
              aria-label="เปิดเมนู"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] px-4 py-4 space-y-2 shadow-lg">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Home className="w-4 h-4" /> หน้าแรก
            </NavLink>
            <NavLink to="/courses" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <Radio className="w-4 h-4" /> หลักสูตรอบรม
            </NavLink>
            <NavLink to="/verify" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <FileSearch className="w-4 h-4" /> ตรวจสอบใบรับรอง
            </NavLink>
            <NavLink to="/knowledge" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              <BookOpen className="w-4 h-4" /> คลังความรู้
            </NavLink>
            {user && (
              <NavLink to="/certificates" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <Award className="w-4 h-4" /> ใบรับรองของฉัน
              </NavLink>
            )}
            {user && (user.role === 'ADMIN' || user.role === 'OFFICER') && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <ShieldCheck className="w-4 h-4" /> ระบบเจ้าหน้าที่
              </NavLink>
            )}
          </div>

          <div className="pt-3 border-t border-[#D4D9E0] dark:border-[#2E3D70]">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <UserAvatar avatarUrl={user.avatarUrl} fullName={user.fullName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B101E] dark:text-[#F1F4F9] truncate">
                      {user.fullName}
                    </div>
                    <div className="text-xs text-[#5B6475] dark:text-[#A6B2D3] truncate">
                      {user.organization} • จัดการโปรไฟล์
                    </div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50"
                >
                  <LogOut className="w-4 h-4" /> ออก
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2.5 rounded-xl text-sm font-medium border border-[#D4D9E0] dark:border-[#2E3D70] text-[#0B101E] dark:text-[#F1F4F9]"
                >
                  สมัครสมาชิก
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#0083FF] text-white"
                >
                  เข้าสู่ระบบ
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
