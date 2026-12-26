import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { ExamPage } from './pages/ExamPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);

const AdminLoader: React.FC = () => (
  <div className="py-16 text-center text-sm text-slate-500">กำลังโหลดหน้าจัดการระบบเจ้าหน้าที่...</div>
);

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Trainee Portal Layout */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:courseId" element={<CourseDetailPage />} />
            <Route
              path="/courses/:courseId/exam"
              element={
                <ProtectedRoute>
                  <ExamPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/certificates"
              element={
                <ProtectedRoute>
                  <CertificatesPage />
                </ProtectedRoute>
              }
            />
            <Route path="/verify" element={<VerifyCertificatePage />} />
            <Route path="/knowledge" element={<KnowledgeBasePage />} />
          </Route>

          {/* Dedicated Officer / Admin Back-Office Console Layout (Lazy Loaded) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['ADMIN', 'OFFICER']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={
                <Suspense fallback={<AdminLoader />}>
                  <AdminDashboardPage section="OVERVIEW" />
                </Suspense>
              }
            />
            <Route
              path="courses"
              element={
                <Suspense fallback={<AdminLoader />}>
                  <AdminDashboardPage section="COURSES" />
                </Suspense>
              }
            />
            <Route
              path="certificates"
              element={
                <Suspense fallback={<AdminLoader />}>
                  <AdminDashboardPage section="CERTIFICATES" />
                </Suspense>
              }
            />
            <Route
              path="announcements"
              element={
                <Suspense fallback={<AdminLoader />}>
                  <AdminDashboardPage section="ANNOUNCEMENTS" />
                </Suspense>
              }
            />
            <Route
              path="questions"
              element={
                <Suspense fallback={<AdminLoader />}>
                  <AdminDashboardPage section="QUESTIONS" />
                </Suspense>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
