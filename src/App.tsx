import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthLayout } from './layouts/AuthLayout';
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
import { ProfilePage } from './pages/ProfilePage';

const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminRadiosPage = lazy(() =>
  import('./pages/admin/AdminRadiosPage').then((m) => ({ default: m.AdminRadiosPage })),
);
const AdminKnowledgePage = lazy(() =>
  import('./pages/admin/AdminKnowledgePage').then((m) => ({ default: m.AdminKnowledgePage })),
);
const AdminCourseEditPage = lazy(() =>
  import('./pages/admin/AdminCourseEditPage').then((m) => ({ default: m.AdminCourseEditPage })),
);
const AdminQuestionSetsPage = lazy(() =>
  import('./pages/admin/AdminQuestionSetsPage').then((m) => ({ default: m.AdminQuestionSetsPage })),
);
const AdminQuestionSetEditPage = lazy(() =>
  import('./pages/admin/AdminQuestionSetEditPage').then((m) => ({
    default: m.AdminQuestionSetEditPage,
  })),
);
const AdminAnnouncementsPage = lazy(() =>
  import('./pages/admin/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  })),
);

const AdminLoader: React.FC = () => (
  <div className="py-16 text-center text-sm text-[#5B6475] dark:text-[#A6B2D3]">
    กำลังโหลดหน้าจัดการระบบเจ้าหน้าที่...
  </div>
);

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Dedicated Split-Screen Auth Layout (matching mrtc.police.go.th/login) */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Public & Trainee Portal Layout */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route
                path="/courses/:courseId"
                element={
                  <ProtectedRoute>
                    <CourseDetailPage />
                  </ProtectedRoute>
                }
              />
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
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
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
                path="courses/:courseId/edit"
                element={
                  <Suspense fallback={<AdminLoader />}>
                    <AdminCourseEditPage />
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
                    <AdminAnnouncementsPage />
                  </Suspense>
                }
              />
              <Route
                path="questions"
                element={
                  <Suspense fallback={<AdminLoader />}>
                    <AdminQuestionSetsPage />
                  </Suspense>
                }
              />
              <Route
                path="questions/sets/:courseId"
                element={
                  <Suspense fallback={<AdminLoader />}>
                    <AdminQuestionSetEditPage />
                  </Suspense>
                }
              />
              <Route
                path="users"
                element={
                  <Suspense fallback={<AdminLoader />}>
                    <AdminUsersPage />
                  </Suspense>
                }
              />
              <Route
                path="radios"
                element={
                  <Suspense fallback={<AdminLoader />}>
                    <AdminRadiosPage />
                  </Suspense>
                }
              />
              <Route
                path="knowledge"
                element={
                  <Suspense fallback={<AdminLoader />}>
                    <AdminKnowledgePage />
                  </Suspense>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
