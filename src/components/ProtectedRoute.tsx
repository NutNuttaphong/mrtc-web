import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  roles?: string[];
}> = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-slate-500">
        กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-red-200 shadow-sm text-center space-y-4">
          <h2 className="text-lg font-bold text-red-700">ไม่มีสิทธิ์เข้าถึงหน้านี้</h2>
          <p className="text-sm text-slate-600">
            ส่วนนี้สงวนสิทธิ์เฉพาะเจ้าหน้าที่หรือผู้ดูแลระบบกองตำรวจสื่อสารเท่านั้น
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-rtp-navy text-white text-sm font-semibold hover:bg-rtp-navyLight transition"
          >
            กลับหน้าหลักผู้ใช้งาน
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
