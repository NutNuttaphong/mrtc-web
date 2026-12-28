import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  LayoutList,
  RotateCcw,
  SquareCheck,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { ExamStartResponse, ExamSubmitResponse } from '../types';

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export const ExamPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();

  const [exam, setExam] = useState<ExamStartResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [resumedNotice, setResumedNotice] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string>('');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'SINGLE' | 'ALL'>('SINGLE');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<ExamSubmitResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const autoSubmittedRef = useRef(false);

  const startNewAttempt = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    setResult(null);
    setAnswers({});
    setCurrentIdx(0);
    setConfirmOpen(false);
    autoSubmittedRef.current = false;
    try {
      const data = await apiFetch<ExamStartResponse>(`/exams/courses/${courseId}/start`, {
        method: 'POST',
      });
      setExam(data);
      setAnswers(data.savedAnswers || {});
      setResumedNotice(Boolean(data.resumed));
      setSecondsLeft(
        typeof data.remainingSeconds === 'number'
          ? Math.max(1, data.remainingSeconds)
          : data.durationMinutes * 60,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถเริ่มทำแบบทดสอบได้');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    startNewAttempt();
  }, [startNewAttempt]);

  const submitAnswersNow = useCallback(async () => {
    if (!exam || submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    setError('');
    try {
      const res = await apiFetch<ExamSubmitResponse>(`/exams/attempts/${exam.attemptId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่งคำตอบไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  }, [exam, answers, submitting]);

  // Stable 1s countdown interval (never recreates interval every tick — POT-002 fix)
  const hasActiveExam = Boolean(exam) && !result;
  useEffect(() => {
    if (!hasActiveExam) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [hasActiveExam]);

  // Guarded single auto-submit when timer hits 00:00 (prevents infinite retry loop on error)
  useEffect(() => {
    if (!hasActiveExam || secondsLeft > 0 || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    submitAnswersNow();
  }, [hasActiveExam, secondsLeft, submitAnswersNow]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-500">
        กำลังสุ่มชุดข้อสอบปรนัย 4 ตัวเลือก (ก. ข. ค. ง.) มาตรฐาน MRTC...
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white rounded-2xl border border-red-200 p-7 text-center space-y-4">
          <XCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">ยังไม่สามารถเข้าทำแบบทดสอบได้</h2>
          <p className="text-sm text-red-700">{error}</p>
          <Link
            to={`/courses/${courseId}`}
            className="inline-block px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold"
          >
            กลับไปรับชมวิดีโอบทเรียนให้ครบ
          </Link>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <div
          className={`rounded-2xl border-2 p-8 text-center space-y-4 ${
            result.passed ? 'bg-emerald-50 border-emerald-400' : 'bg-red-50 border-red-300'
          }`}
        >
          {result.passed ? (
            <Award className="w-14 h-14 text-emerald-600 mx-auto" />
          ) : (
            <XCircle className="w-14 h-14 text-red-600 mx-auto" />
          )}
          <h1 className="text-2xl font-bold text-slate-900">
            {result.passed ? 'ขอแสดงความยินดี! คุณสอบผ่านเกณฑ์มาตรฐาน' : 'ยังไม่ผ่านเกณฑ์การทดสอบ'}
          </h1>
          <div className="text-4xl font-extrabold text-rtp-navy">
            {result.scorePercent}%{' '}
            <span className="text-base font-medium text-slate-600">
              ({result.correctCount}/{result.totalQuestions} ข้อ • เกณฑ์ผ่าน {result.passingScore}%)
            </span>
          </div>

          {result.certificate && (
            <div className="bg-white rounded-xl border border-emerald-200 p-4 max-w-lg mx-auto space-y-2">
              <div className="text-xs text-slate-500">ระบบออกเอกสารรับรองการเข้าร่วมข่ายให้อัตโนมัติแล้ว</div>
              <div className="font-mono font-bold text-rtp-maroon text-lg">
                {result.certificate.certificateNo}
              </div>
              <Link
                to="/certificates"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-semibold hover:bg-rtp-maroonDark"
              >
                <Award className="w-4 h-4" /> ดูและพิมพ์ใบรับรองพร้อม QR Code
              </Link>
            </div>
          )}

          {!result.passed && (
            <div className="pt-2 space-y-3">
              {result.cooldownMinutes && result.cooldownMinutes > 0 && (
                <div className="max-w-lg mx-auto px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-xs text-amber-800 dark:text-amber-200">
                  ตามมาตรฐานความเที่ยงธรรมการสอบ กรุณาทบทวนบทเรียนอย่างน้อย{' '}
                  <strong>{result.cooldownMinutes} นาที</strong> ก่อนเข้าทำแบบทดสอบรอบถัดไป
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={startNewAttempt}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-sm font-semibold transition"
                >
                  <RotateCcw className="w-4 h-4" /> ทำแบบทดสอบใหม่อีกครั้ง
                </button>
                <Link
                  to={`/courses/${courseId}`}
                  className="px-5 py-2.5 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] text-[#0B101E] dark:text-[#F1F4F9] text-sm font-medium"
                >
                  กลับทบทวนวิดีโอบทเรียน
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Review Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-rtp-navy">เฉลยและคำอธิบายรายข้อ (ก. ข. ค. ง.)</h2>
          {result.review.map((item) => (
            <div
              key={item.questionId}
              className={`p-4 rounded-xl border ${
                item.isCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="font-semibold text-sm text-slate-900">
                  ข้อ {item.index}. {item.questionText}
                </div>
                {item.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                )}
              </div>
              <div className="mt-2 text-xs space-y-1 text-slate-700">
                <div>
                  คำตอบของคุณ:{' '}
                  <strong>
                    {item.selectedIndex >= 0
                      ? `${CHOICE_LABELS[item.selectedIndex]}. ${item.options[item.selectedIndex]}`
                      : 'ไม่ได้ตอบ'}
                  </strong>
                </div>
                {!item.isCorrect && (
                  <div className="text-emerald-800">
                    คำตอบที่ถูกต้อง:{' '}
                    <strong>
                      {CHOICE_LABELS[item.correctIndex]}. {item.options[item.correctIndex]}
                    </strong>
                  </div>
                )}
                {item.explanation && (
                  <div className="text-slate-600 pt-1">คำอธิบาย: {item.explanation}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const questions = exam?.questions || [];
  const totalCount = questions.length;
  const answeredCount = Object.keys(answers).length;
  const activeQuestion = questions[currentIdx];

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    const nextAnswers = { ...answers, [questionId]: optionIdx };
    setAnswers(nextAnswers);
    if (exam) {
      apiFetch(`/exams/attempts/${exam.attemptId}/draft`, {
        method: 'PATCH',
        body: JSON.stringify({ answers: nextAnswers }),
      })
        .then(() => {
          setDraftSavedAt(
            new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          );
        })
        .catch(() => null);
    }
  };

  const renderQuestionCard = (q: ExamStartResponse['questions'][number]) => (
    <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="font-bold text-slate-900 text-base sm:text-lg leading-snug">
          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg bg-rtp-maroon text-white text-xs font-bold mr-2 align-middle">
            ข้อ {q.index}/{totalCount}
          </span>
          {q.questionText}
        </div>
      </div>

      <div className="space-y-3">
        {q.options.map((opt, idx) => {
          const selected = answers[q.id] === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectOption(q.id, idx)}
              className={`w-full text-left flex items-center gap-3.5 p-4 rounded-xl border-2 transition ${
                selected
                  ? 'border-rtp-maroon bg-red-50/70 text-rtp-maroon shadow-sm'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                  selected
                    ? 'bg-rtp-maroon text-white'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {CHOICE_LABELS[idx] ?? idx + 1}
              </span>
              <span className="text-sm sm:text-base flex-1">{opt}</span>
              {selected && <CheckCircle2 className="w-5 h-5 text-rtp-maroon shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Top Exam Header Bar */}
      <div className="sticky top-16 z-30 mrtc-brand-grid border border-[#2E3D70] text-white rounded-2xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#66A3F0] font-medium flex flex-wrap items-center gap-2">
            <span>แบบทดสอบปรนัย 4 ตัวเลือก (ก. ข. ค. ง.) — MRTC CBT</span>
            {exam?.attemptPolicy && (
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-slate-200 text-[10px]">
                รอบที่ {exam.attemptPolicy.dailyAttemptsUsed}/{exam.attemptPolicy.maxDailyAttempts} วันนี้ • สลับตัวเลือกอัตโนมัติ
              </span>
            )}
          </div>
          <div className="font-bold text-sm sm:text-base mt-0.5">{exam?.courseTitle}</div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'SINGLE' ? 'ALL' : 'SINGLE'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium"
          >
            {viewMode === 'SINGLE' ? (
              <>
                <LayoutList className="w-3.5 h-3.5" /> แสดงทุกข้อ
              </>
            ) : (
              <>
                <SquareCheck className="w-3.5 h-3.5" /> แสดงทีละข้อ
              </>
            )}
          </button>
          <div className="text-xs text-slate-200">
            ตอบแล้ว <strong>{answeredCount}</strong>/{totalCount} ข้อ
          </div>
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-bold text-sm ${
              secondsLeft <= 120 ? 'bg-red-600 text-white animate-pulse' : 'bg-white/10 text-rtp-goldLight'
            }`}
          >
            <Clock className="w-4 h-4" /> {formatTimer(secondsLeft)}
          </div>
        </div>
      </div>

      {resumedNotice && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between gap-2">
          <span>
            ระบบกู้คืนรอบการสอบเดิมและคำตอบที่บันทึกไว้ของคุณเรียบร้อยแล้ว สามารถทำต่อจากจุดเดิมได้ทันที
          </span>
          <button
            type="button"
            onClick={() => setResumedNotice(false)}
            className="text-blue-700 font-semibold underline shrink-0"
          >
            ปิด
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      {/* Main CBT Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Question Area */}
        <div className="lg:col-span-8 space-y-5">
          {viewMode === 'SINGLE' && activeQuestion ? (
            <>
              {renderQuestionCard(activeQuestion)}

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> ข้อก่อนหน้า
                </button>

                {currentIdx < totalCount - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(totalCount - 1, i + 1))}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rtp-navy text-white text-sm font-semibold hover:bg-rtp-navyLight"
                  >
                    ข้อถัดไป <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || answeredCount < totalCount}
                    onClick={() => setConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rtp-maroon text-white text-sm font-bold hover:bg-rtp-maroonDark disabled:opacity-40"
                  >
                    <FileCheck2 className="w-4 h-4" /> ส่งข้อสอบเพื่อตรวจคะแนน
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-5">{questions.map(renderQuestionCard)}</div>
          )}
        </div>

        {/* Question Navigator Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="font-bold text-sm text-rtp-navy">กระดาษคำตอบ (เลือกข้ามข้อได้)</div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = viewMode === 'SINGLE' && idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setViewMode('SINGLE');
                      setCurrentIdx(idx);
                    }}
                    className={`h-10 rounded-xl text-xs font-bold border transition flex flex-col items-center justify-center ${
                      isCurrent
                        ? 'bg-rtp-navy text-white border-rtp-navy ring-2 ring-rtp-gold'
                        : isAnswered
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-rtp-maroon'
                    }`}
                  >
                    <span>{q.index}</span>
                    {isAnswered && (
                      <span className="text-[10px] leading-none">
                        {CHOICE_LABELS[answers[q.id]]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
              <span>เกณฑ์ผ่าน: {exam?.passingScore}%</span>
              <span>
                {draftSavedAt ? `บันทึกอัตโนมัติ ${draftSavedAt}` : `ตอบแล้ว ${answeredCount}/${totalCount} ข้อ`}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting || answeredCount < totalCount}
              onClick={() => setConfirmOpen(true)}
              className="w-full py-3 rounded-xl bg-rtp-maroon text-white font-bold text-sm hover:bg-rtp-maroonDark transition disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <FileCheck2 className="w-4 h-4" />
              {answeredCount < totalCount
                ? `ยังตอบไม่ครบ (${answeredCount}/${totalCount})`
                : 'ส่งคำตอบและตรวจผลทันที'}
            </button>
          </div>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-rtp-navy">ยืนยันการส่งข้อสอบ?</h3>
            <p className="text-sm text-slate-600">
              คุณตอบคำถามครบทั้ง <strong>{totalCount}</strong> ข้อแล้ว ต้องการส่งคำตอบให้ระบบตรวจคะแนนและออกใบรับรองทันทีหรือไม่?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
              >
                กลับไปทบทวน
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitAnswersNow}
                className="px-5 py-2 rounded-xl bg-rtp-maroon text-white text-sm font-bold hover:bg-rtp-maroonDark"
              >
                {submitting ? 'กำลังตรวจคำตอบ...' : 'ยืนยันส่งคำตอบ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
