import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Maximize2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LessonItem } from '../types';

interface VideoLessonPlayerProps {
  lesson: LessonItem;
  courseCode: string;
  isLoggedIn: boolean;
  onRequireLogin: () => void;
  onSyncProgress: (watchedSeconds: number) => Promise<void>;
  onVideoCompleted: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function isDirectVideoFile(url?: string | null): boolean {
  if (!url) return false;
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

function extractYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
  );
  if (!match) return null;
  return `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1`;
}

function wrapThaiLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n').filter((p) => p.trim().length > 0);
  const lines: string[] = [];

  for (const para of paragraphs) {
    let current = '';
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export const VideoLessonPlayer: React.FC<VideoLessonPlayerProps> = ({
  lesson,
  courseCode,
  isLoggedIn,
  onRequireLogin,
  onSyncProgress,
  onVideoCompleted,
}) => {
  const duration = Math.max(5, lesson.videoDurationSec || 15);
  const directVideo = isDirectVideoFile(lesson.videoUrl);
  const youtubeEmbedUrl = extractYouTubeEmbedUrl(lesson.videoUrl);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(
    lesson.completed ? 0 : Math.min(lesson.watchedSeconds || 0, duration),
  );
  const [maxWatched, setMaxWatched] = useState<number>(
    lesson.completed ? duration : lesson.watchedSeconds || 0,
  );
  const [muted, setMuted] = useState(false);
  const [skipWarning, setSkipWarning] = useState(false);
  const [justFinished, setJustFinished] = useState(false);

  const lastSyncedRef = useRef<number>(lesson.watchedSeconds || 0);
  const completedFiredRef = useRef<boolean>(lesson.completed);
  const activeLessonIdRef = useRef<string>(lesson.id);

  // Split lesson content into timed slides for the HD lecture canvas video
  const slides = useMemo(() => {
    const rawParts = lesson.content
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (rawParts.length === 0) {
      return [{ heading: lesson.title, body: lesson.summary }];
    }
    return rawParts.map((part, idx) => ({
      heading: `สาระสำคัญส่วนที่ ${idx + 1}/${rawParts.length}`,
      body: part,
    }));
  }, [lesson.content, lesson.title, lesson.summary]);

  const currentSlideIndex = Math.min(
    slides.length - 1,
    Math.floor((currentTime / duration) * slides.length),
  );
  const currentSlide = slides[currentSlideIndex];

  // Reset player ONLY when switching to a different lesson (BUG-001 fix: never pause on progress heartbeat!)
  useEffect(() => {
    if (activeLessonIdRef.current === lesson.id) {
      return;
    }
    activeLessonIdRef.current = lesson.id;
    setIsPlaying(false);
    setJustFinished(false);
    setSkipWarning(false);
    const initialMax = lesson.completed ? duration : lesson.watchedSeconds || 0;
    setMaxWatched(initialMax);
    setCurrentTime(lesson.completed ? 0 : Math.min(initialMax, Math.max(0, duration - 1)));
    lastSyncedRef.current = initialMax;
    completedFiredRef.current = lesson.completed;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  // Gently sync higher server-reported progress without interrupting active playback
  useEffect(() => {
    const serverWatched = lesson.completed ? duration : lesson.watchedSeconds || 0;
    setMaxWatched((prev) => Math.max(prev, serverWatched));
    if (lesson.completed) {
      completedFiredRef.current = true;
    }
  }, [lesson.watchedSeconds, lesson.completed, duration]);

  // Thai Web Speech narration synced with lecture slides (optional & muteable)
  useEffect(() => {
    if (directVideo || youtubeEmbedUrl || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!isPlaying || muted || !currentSlide) return;

    try {
      const utterance = new SpeechSynthesisUtterance(currentSlide.body.replace(/\n/g, ' '));
      utterance.lang = 'th-TH';
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore if browser blocks speech synthesis
    }

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isPlaying, muted, currentSlideIndex, directVideo, currentSlide]);

  // Track real watch time while YouTube iframe session is active
  useEffect(() => {
    if (!youtubeEmbedUrl || !isPlaying) return;
    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        const next = Math.min(duration, prev + 1);
        setMaxWatched((mw) => Math.max(mw, next));
        if (next >= duration) {
          setIsPlaying(false);
          setJustFinished(true);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [youtubeEmbedUrl, isPlaying, duration]);

  // Built-in HD Lecture Video Clock + Canvas Renderer (60fps smooth radio waveform + slides)
  useEffect(() => {
    if (directVideo || youtubeEmbedUrl) return;

    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.25, (ts - lastTs) / 1000);
      lastTs = ts;

      if (isPlaying) {
        setCurrentTime((prev) => {
          const next = Math.min(duration, prev + dt);
          setMaxWatched((mw) => Math.max(mw, next));
          if (next >= duration) {
            setIsPlaying(false);
            setJustFinished(true);
          }
          return next;
        });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;

          // Deep Royal Thai Police Navy/Maroon Gradient Broadcast Background
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, '#0B1933');
          grad.addColorStop(0.65, '#162849');
          grad.addColorStop(1, '#4C0D18');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Subtle Radio Grid Lines
          ctx.strokeStyle = 'rgba(229, 195, 106, 0.08)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < w; gx += 64) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
          }

          // Animated Synthesizer RF Waveform along bottom behind subtitle
          ctx.strokeStyle = isPlaying ? 'rgba(229, 195, 106, 0.35)' : 'rgba(229, 195, 106, 0.14)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          const phase = ts * 0.004;
          for (let x = 0; x <= w; x += 8) {
            const amp = isPlaying ? 18 : 5;
            const y =
              h - 115 + Math.sin(x * 0.02 + phase) * amp * Math.sin((x / w) * Math.PI);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Top Broadcast Header Bar
          ctx.fillStyle = 'rgba(122, 18, 33, 0.92)';
          ctx.fillRect(0, 0, w, 74);
          ctx.fillStyle = '#C99A2E';
          ctx.fillRect(0, 74, w, 3);

          // Header Badge & Course Info
          ctx.fillStyle = '#E5C36A';
          ctx.font = 'bold 20px Prompt, Sarabun, sans-serif';
          ctx.fillText(`MRTC E-LEARNING  •  ${courseCode}`, 36, 36);

          ctx.fillStyle = '#F8FAFC';
          ctx.font = '500 18px Prompt, Sarabun, sans-serif';
          ctx.fillText('กองตำรวจสื่อสาร สำนักงานตำรวจแห่งชาติ (Royal Thai Police)', 36, 60);

          // LIVE / PLAYING Pill
          ctx.fillStyle = isPlaying ? '#10B981' : '#64748B';
          ctx.beginPath();
          ctx.arc(w - 170, 38, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 16px Prompt, sans-serif';
          ctx.fillText(isPlaying ? 'HD VIDEO PLAY' : 'PAUSED', w - 152, 44);

          // Lesson Title
          ctx.fillStyle = '#E5C36A';
          ctx.font = 'bold 24px Prompt, Sarabun, sans-serif';
          ctx.fillText(`บทเรียนที่ ${lesson.sortOrder}  |  ${currentSlide?.heading ?? ''}`, 48, 128);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 28px Prompt, Sarabun, sans-serif';
          const titleLines = wrapThaiLines(ctx, lesson.title, w - 96).slice(0, 2);
          titleLines.forEach((line, i) => {
            ctx.fillText(line, 48, 168 + i * 38);
          });

          // Main Slide Content Card
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.strokeStyle = 'rgba(229, 195, 106, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(48, 232, w - 96, 325, 16);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#F1F5F9';
          ctx.font = '400 24px Sarabun, Prompt, sans-serif';
          const bodyLines = wrapThaiLines(ctx, currentSlide?.body ?? lesson.summary, w - 156).slice(0, 7);
          bodyLines.forEach((line, i) => {
            ctx.fillText(line, 78, 282 + i * 39);
          });

          // Bottom Caption Strip
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(0, h - 78, w, 78);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '400 18px Sarabun, Prompt, sans-serif';
          ctx.fillText(
            `คำบรรยาย: ${lesson.summary.slice(0, 95)}`,
            36,
            h - 32,
          );
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [directVideo, isPlaying, duration, courseCode, lesson.sortOrder, lesson.title, lesson.summary, currentSlide]);

  // Periodically persist watchedSeconds to backend & trigger auto-completion at >= 95%
  useEffect(() => {
    if (!isLoggedIn) return;
    const rounded = Math.floor(maxWatched);
    const hitCompletion = rounded >= Math.floor(duration * 0.95);

    if (hitCompletion && !completedFiredRef.current) {
      completedFiredRef.current = true;
      lastSyncedRef.current = duration;
      onSyncProgress(duration).then(() => {
        onVideoCompleted();
      });
      return;
    }

    if (rounded - lastSyncedRef.current >= 2) {
      lastSyncedRef.current = rounded;
      onSyncProgress(rounded).catch(() => null);
    }
  }, [maxWatched, duration, isLoggedIn, onSyncProgress, onVideoCompleted]);

  const togglePlay = () => {
    if (!isLoggedIn) {
      onRequireLogin();
      return;
    }
    if (directVideo && videoElRef.current) {
      if (videoElRef.current.paused) {
        videoElRef.current.play();
        setIsPlaying(true);
      } else {
        videoElRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (currentTime >= duration) {
      setCurrentTime(0);
      setJustFinished(false);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleSeekBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetSec = ratio * duration;

    // Anti-skip enforcement: trainees cannot skip ahead of what they have actually watched
    if (!lesson.completed && targetSec > maxWatched + 0.5) {
      setSkipWarning(true);
      setTimeout(() => setSkipWarning(false), 3000);
      return;
    }

    setCurrentTime(targetSec);
    if (directVideo && videoElRef.current) {
      videoElRef.current.currentTime = targetSec;
    }
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => null);
    } else {
      containerRef.current.requestFullscreen().catch(() => null);
    }
  };

  const watchedPercent = Math.min(100, Math.round((maxWatched / duration) * 100));
  const playheadPercent = Math.min(100, (currentTime / duration) * 100);

  return (
    <div ref={containerRef} className="bg-slate-950 rounded-2xl overflow-hidden shadow-xl border border-slate-800">
      {/* 16:9 Video Stage */}
      <div className="relative aspect-video bg-black select-none">
        {directVideo ? (
          <video
            ref={videoElRef}
            src={lesson.videoUrl || ''}
            poster={lesson.thumbnailUrl || undefined}
            playsInline
            preload="metadata"
            className="w-full h-full object-contain"
            muted={muted}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              if (!lesson.completed && t > maxWatched + 1.5) {
                e.currentTarget.currentTime = maxWatched;
                setSkipWarning(true);
                setTimeout(() => setSkipWarning(false), 3000);
                return;
              }
              setCurrentTime(t);
              setMaxWatched((mw) => Math.max(mw, t));
            }}
            onEnded={() => {
              setIsPlaying(false);
              setMaxWatched(duration);
              setJustFinished(true);
            }}
          />
        ) : youtubeEmbedUrl ? (
          <iframe
            src={isPlaying ? `${youtubeEmbedUrl}&autoplay=1` : youtubeEmbedUrl}
            title={lesson.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={togglePlay}
            className="w-full h-full object-contain cursor-pointer"
          />
        )}

        {/* Center Play Overlay when Paused */}
        {!isPlaying && !justFinished && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 hover:bg-black/25 transition group overflow-hidden"
          >
            {lesson.thumbnailUrl && !directVideo && currentTime === 0 && (
              <img
                src={lesson.thumbnailUrl}
                alt={lesson.title}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="relative z-10 w-20 h-20 rounded-full bg-rtp-maroon/95 border-2 border-rtp-goldLight text-white flex items-center justify-center shadow-2xl group-hover:scale-105 transition">
              <Play className="w-9 h-9 fill-current ml-1" />
            </div>
            <span className="relative z-10 mt-3 px-4 py-1.5 rounded-full bg-black/75 text-white text-xs font-medium">
              {isLoggedIn
                ? currentTime > 0
                  ? 'คลิกเพื่อรับชมวิดีโอบทเรียนต่อ'
                  : 'คลิกเพื่อเริ่มรับชมวิดีโออบรม'
                : 'กรุณาเข้าสู่ระบบเพื่อเริ่มรับชมวิดีโอและบันทึกผล'}
            </span>
          </button>
        )}

        {/* Completed Overlay */}
        {justFinished && (
          <div className="absolute inset-0 bg-rtp-navy/90 flex flex-col items-center justify-center text-center p-6 text-white space-y-3">
            <CheckCircle2 className="w-14 h-14 text-emerald-400" />
            <div className="text-xl font-bold">รับชมวิดีโอบทเรียนนี้ครบเรียบร้อยแล้ว!</div>
            <p className="text-xs text-slate-300 max-w-md">
              ระบบได้บันทึกประวัติการรับชมสื่อวิดีโอของคุณลงฐานข้อมูลเรียบร้อยแล้ว
            </p>
            <button
              type="button"
              onClick={() => {
                setCurrentTime(0);
                setJustFinished(false);
                setIsPlaying(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold"
            >
              <RotateCcw className="w-4 h-4" /> รับชมวิดีโอซ้ำอีกครั้ง
            </button>
          </div>
        )}

        {/* Anti-Skip Warning Toast */}
        {skipWarning && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-red-700/95 text-white text-xs font-semibold flex items-center gap-2 shadow-lg">
            <Lock className="w-4 h-4 text-amber-300" />
            ระบบป้องกันการกดข้ามวิดีโอ: กรุณารับชมวิดีโอตามลำดับให้จบเพื่อปลดล็อกบทเรียน
          </div>
        )}
      </div>

      {/* Video Control Bar */}
      <div className="bg-slate-900 px-4 py-3 space-y-2 text-white">
        {/* Progress Bar */}
        <div
          onClick={handleSeekBarClick}
          className="relative h-2.5 bg-slate-700 rounded-full cursor-pointer overflow-hidden"
          title="แถบความคืบหน้าวิดีโอ (ห้ามกดข้ามก่อนดูจบ)"
        >
          {/* Watched region */}
          <div
            className="absolute inset-y-0 left-0 bg-amber-500/40"
            style={{ width: `${watchedPercent}%` }}
          />
          {/* Current playhead */}
          <div
            className="absolute inset-y-0 left-0 bg-rtp-goldLight rounded-full transition-all"
            style={{ width: `${playheadPercent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rtp-maroon hover:bg-rtp-maroonLight font-semibold transition"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'หยุดชั่วคราว' : 'เล่นวิดีโอ'}
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              title={muted ? 'เปิดเสียงบรรยาย' : 'ปิดเสียงบรรยาย'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <span className="font-mono text-slate-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {lesson.completed ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> รับชมครบ 100% แล้ว
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                รับชมแล้ว {watchedPercent}% (ดูให้จบเพื่อผ่านบทเรียน)
              </span>
            )}

            <button
              type="button"
              onClick={handleFullscreen}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              title="เต็มหน้าจอ"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
