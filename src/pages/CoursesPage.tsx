import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, Clock, FileCheck2, Radio } from 'lucide-react';
import { apiFetch } from '../api/client';
import { CourseSummary } from '../types';
import { useAuth } from '../context/AuthContext';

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
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* Course Cover Thumbnail */}
                  <Link
                    to={`/courses/${course.id}`}
                    className="block relative aspect-[16/7] bg-gradient-to-br from-rtp-navy via-rtp-maroonDark to-rtp-maroon overflow-hidden group"
                  >
                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white/90 px-6 text-center">
                        <Radio className="w-10 h-10 text-rtp-goldLight mb-2 opacity-90" />
                        <div className="text-xs font-semibold tracking-widest uppercase text-rtp-goldLight">
                          Royal Thai Police • MRTC E-Learning
                        </div>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rtp-navy/90 text-rtp-goldLight text-xs font-bold shadow">
                        <Radio className="w-3.5 h-3.5" /> {course.code}
                      </span>
                    </div>
                    {prog?.certificate && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow">
                        <Award className="w-3.5 h-3.5" /> ได้รับใบรับรองแล้ว
                      </span>
                    )}
                  </Link>

                  <div className="p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-bold text-rtp-navy leading-snug">{course.title}</h2>
                      <p className="text-xs font-medium text-rtp-maroon mt-1">{course.subtitle}</p>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{course.description}</p>
                    </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                    <div className="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2 text-slate-700">
                      <BookOpen className="w-4 h-4 text-rtp-maroon shrink-0" />
                      <span>{course.lessonCount} บทเรียน</span>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2 text-slate-700">
                      <Clock className="w-4 h-4 text-rtp-navy shrink-0" />
                      <span>{course.durationMinutes} นาที</span>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5 flex items-center gap-2 text-slate-700">
                      <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>เกณฑ์ {course.passingScore}%</span>
                    </div>
                  </div>

                  {prog && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 font-medium">
                          ความคืบหน้าการเรียน ({prog.completedLessons}/{prog.totalLessons} บทเรียน)
                        </span>
                        <span className="font-bold text-rtp-navy">{prog.percent}%</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-rtp-maroon rounded-full transition-all"
                          style={{ width: `${prog.percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                  </div>
                </div>

                <div className="px-6 py-4 bg-[#F5F7F9] dark:bg-[#101736]/80 border-t border-[#D4D9E0]/70 dark:border-[#2E3D70] flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={`/courses/${course.id}`}
                    className="px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold transition shadow-sm"
                  >
                    เข้าสู่บทเรียน
                  </Link>

                  {prog?.eligibleForExam ? (
                    <Link
                      to={`/courses/${course.id}/exam`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" /> ทำแบบทดสอบออนไลน์
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {user ? 'เรียนให้ครบทุกบทเรียนเพื่อปลดล็อกข้อสอบ' : 'เข้าสู่ระบบเพื่อเริ่มเรียน'}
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
