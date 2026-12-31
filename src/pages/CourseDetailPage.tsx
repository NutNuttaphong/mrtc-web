import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CheckCircle2,
  Circle,
  FileCheck2,
  Lock,
  PlaySquare,
  Video,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { CourseDetail } from '../types';
import { useAuth } from '../context/AuthContext';
import { VideoLessonPlayer } from '../components/VideoLessonPlayer';
import { PoliceEmblem } from '../components/PoliceEmblem';

export const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [showUnlockBanner, setShowUnlockBanner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    apiFetch<CourseDetail>(`/courses/${courseId}`)
      .then((data) => {
        setCourse(data);
        if (data.lessons.length > 0) {
          const firstIncomplete = data.lessons.find((l) => !l.completed);
          setSelectedLessonId(firstIncomplete ? firstIncomplete.id : data.lessons[0].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'ไม่พบหลักสูตร'))
      .finally(() => setLoading(false));
  }, [courseId, user]);

  const currentLessonIndex = course
    ? course.lessons.findIndex((l) => l.id === selectedLessonId)
    : -1;
  const currentLesson =
    (currentLessonIndex >= 0 ? course?.lessons[currentLessonIndex] : course?.lessons[0]) || null;
  const nextLesson =
    course && currentLessonIndex >= 0 && currentLessonIndex < course.lessons.length - 1
      ? course.lessons[currentLessonIndex + 1]
      : null;

  const handleSyncProgress = useCallback(
    async (watchedSeconds: number) => {
      if (!course || !currentLesson || !user) return;
      const updated = await apiFetch<CourseDetail>(
        `/courses/${course.id}/lessons/${currentLesson.id}/progress`,
        {
          method: 'POST',
          body: JSON.stringify({ watchedSeconds }),
        },
      );
      setCourse(updated);
      if (updated.progress?.eligibleForExam) {
        setShowUnlockBanner(true);
      }
    },
    [course, currentLesson, user],
  );

  const handleVideoCompleted = useCallback(() => {
    // State updates automatically via handleSyncProgress
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-500">
        กำลังโหลดห้องเรียนวิดีโอ MRTC...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="text-red-600 font-semibold">{error || 'ไม่พบข้อมูลหลักสูตร'}</div>
        <Link to="/courses" className="text-sm text-rtp-maroon underline">
          กลับหน้ารายการหลักสูตร
        </Link>
      </div>
    );
  }

  const eligibleForExam = Boolean(course.progress?.eligibleForExam);
  const remainingVideos =
    (course.progress?.totalLessons ?? course.lessons.length) -
    (course.progress?.completedLessons ?? 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-rtp-maroon"
      >
        <ChevronLeft className="w-4 h-4" /> กลับรายการหลักสูตรทั้งหมด
      </Link>

      {/* Course Header */}
      <div className="bg-rtp-navy text-white rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              className="w-full sm:w-36 h-24 object-cover rounded-xl border border-rtp-goldLight/40 shrink-0 shadow"
            />
          ) : (
            <div className="h-20 w-20 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-lg">
              <PoliceEmblem className="w-14 h-14 -translate-x-[4%] -translate-y-[6%] drop-shadow-lg" />
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-rtp-gold text-rtp-navy text-xs font-bold">
                {course.code}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-rtp-goldLight text-xs font-medium">
                <Video className="w-3.5 h-3.5" /> เรียนผ่านสื่อวิดีโอ + สอบปรนัย 4 ตัวเลือก (ก. ข. ค. ง.)
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">{course.title}</h1>
            <p className="text-xs text-slate-300">{course.subtitle}</p>
          </div>
        </div>

        <div className="bg-white/10 rounded-xl p-4 min-w-[260px] space-y-2.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-200">ความคืบหน้าการชมวิดีโอ</span>
            <span className="font-bold text-rtp-goldLight">{course.progress?.percent ?? 0}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-rtp-goldLight rounded-full transition-all"
              style={{ width: `${course.progress?.percent ?? 0}%` }}
            />
          </div>
          {eligibleForExam ? (
            <Link
              to={`/courses/${course.id}/exam`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition shadow"
            >
              <FileCheck2 className="w-4 h-4" /> เริ่มทำแบบทดสอบปรนัย ({course.examQuestionCount} ข้อ)
            </Link>
          ) : (
            <div className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 text-slate-300 text-xs">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              เหลืออีก {remainingVideos} วิดีโอ เพื่อปลดล็อกข้อสอบ
            </div>
          )}
        </div>
      </div>

      {/* Exam Unlocked Celebration Banner */}
      {showUnlockBanner && eligibleForExam && (
        <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-emerald-950 text-base">
                เรียนสื่อวิดีโอครบทุกบทเรียนแล้ว! ปลดล็อกแบบทดสอบปรนัยเรียบร้อย
              </div>
              <p className="text-xs text-emerald-800 mt-0.5">
                สามารถเข้าทำแบบทดสอบปรนัย 4 ตัวเลือก (ก. ข. ค. ง.) จำนวน {course.examQuestionCount} ข้อ (เกณฑ์ผ่าน {course.passingScore}%) เพื่อรับเอกสารรับรองการเข้าร่วมข่ายได้ทันที
              </p>
            </div>
          </div>
          <Link
            to={`/courses/${course.id}/exam`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 shadow"
          >
            <FileCheck2 className="w-4 h-4" /> เข้าทำแบบทดสอบทันที
          </Link>
        </div>
      )}

      {course.certificate && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-950 text-sm font-medium">
            <Award className="w-5 h-5 text-amber-600" />
            คุณได้รับใบรับรองหลักสูตรนี้แล้ว (เลขที่ {course.certificate.certificateNo})
          </div>
          <Link
            to="/certificates"
            className="px-4 py-1.5 rounded-lg bg-rtp-maroon text-white text-xs font-semibold hover:bg-rtp-maroonDark"
          >
            ดูและพิมพ์ใบรับรอง
          </Link>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Main E-Learning Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Video Player + Transcript */}
        <section className="lg:col-span-8 space-y-4">
          {currentLesson && (
            <>
              <VideoLessonPlayer
                lesson={currentLesson}
                courseCode={course.code}
                isLoggedIn={Boolean(user)}
                onRequireLogin={() =>
                  navigate('/login', { state: { from: `/courses/${course.id}` } })
                }
                onSyncProgress={handleSyncProgress}
                onVideoCompleted={handleVideoCompleted}
              />

              {/* Action Bar Below Video */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-rtp-maroon">
                      วิดีโอบทเรียนที่ {currentLesson.sortOrder} จาก {course.lessons.length}
                    </div>
                    <h2 className="text-lg font-bold text-rtp-navy mt-0.5">
                      {currentLesson.title}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">{currentLesson.summary}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentLesson.completed && nextLesson && (
                      <button
                        type="button"
                        onClick={() => setSelectedLessonId(nextLesson.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rtp-navy text-white text-xs font-semibold hover:bg-rtp-navyLight transition"
                      >
                        ไปวิดีโอบทถัดไป <ChevronRight className="w-4 h-4" />
                      </button>
                    )}

                    {eligibleForExam && (
                      <Link
                        to={`/courses/${course.id}/exam`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                      >
                        <FileCheck2 className="w-4 h-4" /> ทำแบบทดสอบปรนัย (4 ตัวเลือก)
                      </Link>
                    )}
                  </div>
                </div>

                {/* Collapsible Video Transcript / Study Notes */}
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rtp-maroon"
                  >
                    {showTranscript ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                    {showTranscript
                      ? 'ซ่อนบทสรุปประกอบวิดีโอ (Transcript)'
                      : 'เปิดอ่านบทสรุปประกอบวิดีโอ (Transcript)'}
                  </button>

                  {showTranscript && (
                    <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm leading-7 whitespace-pre-line text-slate-700">
                      {currentLesson.content}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        {/* Playlist Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm">
            <h2 className="font-bold text-sm text-rtp-navy px-2 pb-2 border-b border-slate-100 flex items-center gap-2">
              <PlaySquare className="w-4 h-4 text-rtp-maroon" />
              รายการวิดีโอบทเรียน ({course.lessons.length} คลิป)
            </h2>
            {course.lessons.map((lesson) => {
              const active = lesson.id === currentLesson?.id;
              const pct = lesson.completed
                ? 100
                : Math.min(
                    100,
                    Math.round(
                      ((lesson.watchedSeconds || 0) / Math.max(1, lesson.videoDurationSec || 15)) *
                        100,
                    ),
                  );

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                    active
                      ? 'bg-red-50 border-rtp-maroon text-rtp-maroon'
                      : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {lesson.thumbnailUrl ? (
                    <img
                      src={lesson.thumbnailUrl}
                      alt={lesson.title}
                      className="w-14 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : lesson.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-xs font-semibold leading-snug">{lesson.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        สื่อวิดีโอ •{' '}
                        {lesson.videoDurationSec >= 60
                          ? `${Math.floor(lesson.videoDurationSec / 60)}:${String(lesson.videoDurationSec % 60).padStart(2, '0')} นาที`
                          : `${lesson.videoDurationSec || 15} วินาที`}
                      </span>
                      <span className={lesson.completed ? 'text-emerald-600 font-semibold' : ''}>
                        {pct}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Final Step: Multiple-Choice Exam Card inside Playlist */}
            <div className="pt-2 mt-2 border-t border-slate-100">
              {eligibleForExam ? (
                <Link
                  to={`/courses/${course.id}/exam`}
                  className="w-full p-3.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">แบบทดสอบหลังเรียน (ข้อสอบช้อยส์)</div>
                      <div className="text-[11px] text-emerald-100">
                        4 ตัวเลือก ก. ข. ค. ง. • เกณฑ์ผ่าน {course.passingScore}%
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </Link>
              ) : (
                <div className="w-full p-3.5 rounded-xl bg-slate-100 text-slate-500 flex items-center gap-2.5">
                  <Lock className="w-5 h-5 text-slate-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-700">
                      แบบทดสอบหลังเรียน (ล็อกอยู่)
                    </div>
                    <div className="text-[11px]">
                      รับชมวิดีโอให้ครบทั้ง {course.lessons.length} บทเรียนเพื่อเข้าสอบ
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {course.latestAttempts.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm">
              <h3 className="font-bold text-xs text-slate-700">ประวัติการสอบล่าสุด</h3>
              {course.latestAttempts.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-none"
                >
                  <span className="text-slate-500">
                    {att.submittedAt ? new Date(att.submittedAt).toLocaleDateString('th-TH') : '-'}
                  </span>
                  <span className={`font-bold ${att.passed ? 'text-emerald-600' : 'text-red-600'}`}>
                    {att.scorePercent}% ({att.passed ? 'ผ่าน' : 'ไม่ผ่าน'})
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
