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

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-rtp-maroon text-white shadow-sm'
        : 'text-slate-700 hover:bg-slate-100 hover:text-rtp-maroon'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Top Official Banner */}
      <div className="bg-rtp-navy text-slate-200 text-xs py-1.5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-rtp-goldLight" />
            กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ | Royal Thai Police • Communications Bureau
          </span>
          <span className="text-rtp-goldLight font-medium">
            MRTC Synthesizer Online Certification Portal
          </span>
        </div>
      </div>

      {/* Main Nav */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <PoliceEmblem className="w-10 h-10" />
            <div className="leading-tight">
              <div className="text-base font-bold text-rtp-maroon tracking-tight">
                MRTC <span className="text-rtp-navy font-semibold">RTP</span>
              </div>
              <div className="text-[11px] text-slate-500 hidden sm:block">
                ระบบอบรมและรับรองการใช้เครื่องวิทยุสื่อสาร
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <Home className="w-4 h-4" /> หน้าแรก
            </NavLink>
            <NavLink to="/courses" className={navLinkClass}>
              <Radio className="w-4 h-4" /> หลักสูตรอบรม
            </NavLink>
            <NavLink to="/verify" className={navLinkClass}>
              <FileSearch className="w-4 h-4" /> ตรวจสอบใบรับรอง
            </NavLink>
            <NavLink to="/knowledge" className={navLinkClass}>
              <BookOpen className="w-4 h-4" /> คลังความรู้
            </NavLink>
            {user && (
              <NavLink to="/certificates" className={navLinkClass}>
                <Award className="w-4 h-4" /> ใบรับรองของฉัน
              </NavLink>
            )}
            {user && (user.role === 'ADMIN' || user.role === 'OFFICER') && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4" /> เจ้าหน้าที่
              </NavLink>
            )}
          </nav>

          {/* Auth Actions */}
          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <>
                <div className="text-right mr-2">
                  <div className="text-xs font-semibold text-slate-800">{user.fullName}</div>
                  <div className="text-[11px] text-slate-500">
                    {user.role === 'ADMIN' ? 'ผู้ดูแลระบบ (ADMIN)' : user.organization}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 transition"
                >
                  <LogOut className="w-4 h-4" /> ออกจากระบบ
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-rtp-navy border border-slate-300 hover:bg-slate-50 transition"
                >
                  <LogIn className="w-4 h-4" /> เข้าสู่ระบบ
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-rtp-maroon text-white hover:bg-rtp-maroonDark shadow-sm transition"
                >
                  <UserPlus className="w-4 h-4" /> สมัครสมาชิก
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="เปิดเมนู"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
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

          <div className="pt-3 border-t border-slate-200">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{user.fullName}</div>
                  <div className="text-xs text-slate-500">{user.organization}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-red-700 bg-red-50"
                >
                  <LogOut className="w-4 h-4" /> ออก
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700"
                >
                  เข้าสู่ระบบ
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-center px-3 py-2 rounded-lg text-sm font-semibold bg-rtp-maroon text-white"
                >
                  สมัครสมาชิก
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
