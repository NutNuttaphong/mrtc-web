import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, Clock, FileCheck2, Lock, Radio } from 'lucide-react';
import { apiFetch } from '../api/client';
import { CourseSummary } from '../types';
import { useAuth } from '../context/AuthContext';
import { PoliceEmblem } from '../components/PoliceEmblem';

export const CoursesPage: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    apiFetch<CourseSummary[]>('/courses')
      .then(setCourses)
      .catch((err) => setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายการหลักสูตรได้'))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D4D9E0] dark:border-[#2E3D70] pb-6">
        <div>
          <div className="text-xs font-semibold text-[#731B2F] dark:text-[#66A3F0] uppercase tracking-wider">
            MRTC Online E-Learning
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#131D42] dark:text-[#F1F4F9] mt-1">
            หลักสูตรอบรมและรับรองการใช้เครื่องวิทยุสื่อสาร
          </h1>
          <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] mt-1">
            ศึกษาบทเรียนให้ครบ 100% เพื่อปลดล็อกสิทธิ์ทำแบบทดสอบวัดความรู้และรับใบรับรองการเข้าร่วมข่าย
          </p>
        </div>
        {!user && (
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold transition shrink-0 shadow-sm"
          >
            เข้าสู่ระบบเพื่อบันทึกความคืบหน้า
          </Link>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">กำลังโหลดหลักสูตร...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {courses.map((course) => {
            const prog = course.progress;
            return (
              <div
                key={course.id}
                className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm hover:shadow-md hover:border-[#0083FF]/50 transition flex flex-col overflow-hidden"
              >
                {/* Course Cover Thumbnail */}
                <Link
                  to={user ? `/courses/${course.id}` : '/login'}
                  state={user ? undefined : { from: `/courses/${course.id}` }}
                  className="block relative aspect-[16/7] mrtc-brand-grid overflow-hidden group shrink-0"
                >
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="relative w-full h-full flex flex-col items-center justify-center text-white px-6 text-center">
                      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(115,27,47,0.45),transparent_70%)]" />
                      <div className="relative z-10 h-20 w-20 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm shadow-lg flex items-center justify-center mb-2.5 group-hover:scale-105 transition duration-300">
                        <PoliceEmblem className="w-14 h-14 -translate-x-[4%] -translate-y-[6%] drop-shadow-lg" />
                      </div>
                      <div className="relative z-10 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#E5C36A]">
                        Royal Thai Police • MRTC E-Learning
                      </div>
                    </div>
                  )}
                  <div className="h-1 w-full mrtc-crimson-stripe absolute bottom-0 inset-x-0" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#131D42]/90 backdrop-blur-sm border border-white/15 text-[#E5C36A] text-xs font-bold shadow">
                      <Radio className="w-3.5 h-3.5" /> {course.code}
                    </span>
                  </div>
                  {prog?.certificate && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow">
                      <Award className="w-3.5 h-3.5" /> ได้รับใบรับรองแล้ว
                    </span>
                  )}
                </Link>

                {/* Flex-1 Card Body so Stat Chips & Progress Bar always align evenly across cards */}
                <div className="flex-1 flex flex-col justify-between p-6 gap-5">
                  <div>
                    <h2 className="text-lg font-bold text-[#131D42] dark:text-[#F1F4F9] leading-snug">
                      {course.title}
                    </h2>
                    <p className="text-xs font-medium text-[#731B2F] dark:text-[#66A3F0] mt-1">
                      {course.subtitle}
                    </p>
                    <p className="text-sm text-[#5B6475] dark:text-[#A6B2D3] mt-2 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <div className="space-y-4 mt-auto">
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="bg-[#F5F7F9] dark:bg-[#101736] border border-transparent dark:border-[#2E3D70]/70 rounded-xl p-2.5 flex items-center gap-2 text-[#0B101E] dark:text-[#F1F4F9]">
                        <BookOpen className="w-4 h-4 text-[#731B2F] dark:text-[#B03553] shrink-0" />
                        <span>{course.lessonCount} บทเรียน</span>
                      </div>
                      <div className="bg-[#F5F7F9] dark:bg-[#101736] border border-transparent dark:border-[#2E3D70]/70 rounded-xl p-2.5 flex items-center gap-2 text-[#0B101E] dark:text-[#F1F4F9]">
                        <Clock className="w-4 h-4 text-[#214B9E] dark:text-[#66A3F0] shrink-0" />
                        <span>{course.durationMinutes} นาที</span>
                      </div>
                      <div className="bg-[#F5F7F9] dark:bg-[#101736] border border-transparent dark:border-[#2E3D70]/70 rounded-xl p-2.5 flex items-center gap-2 text-[#0B101E] dark:text-[#F1F4F9]">
                        <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>เกณฑ์ {course.passingScore}%</span>
                      </div>
                    </div>

                    {prog && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-[#5B6475] dark:text-[#A6B2D3] font-medium">
                            ความคืบหน้าการเรียน ({prog.completedLessons}/{prog.totalLessons} บทเรียน)
                          </span>
                          <span className="font-bold text-[#131D42] dark:text-[#F1F4F9]">
                            {prog.percent}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-[#101736] overflow-hidden">
                          <div
                            className="h-full bg-[#0083FF] rounded-full transition-all"
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 bg-[#F5F7F9] dark:bg-[#101736]/80 border-t border-[#D4D9E0]/70 dark:border-[#2E3D70] flex flex-wrap items-center justify-between gap-2">
                  {user ? (
                    <Link
                      to={`/courses/${course.id}`}
                      className="px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold transition shadow-sm"
                    >
                      เข้าสู่บทเรียน
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      state={{ from: `/courses/${course.id}` }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold transition shadow-sm"
                    >
                      <Lock className="w-4 h-4" /> เข้าสู่ระบบเพื่อเข้าเรียน
                    </Link>
                  )}

                  {prog?.eligibleForExam ? (
                    <Link
                      to={`/courses/${course.id}/exam`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" /> ทำแบบทดสอบออนไลน์
                    </Link>
                  ) : (
                    <span className="text-xs text-[#5B6475] dark:text-[#A6B2D3]">
                      {user ? 'เรียนให้ครบทุกบทเรียนเพื่อปลดล็อกข้อสอบ' : 'ต้องเข้าสู่ระบบก่อนเริ่มเรียน'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
