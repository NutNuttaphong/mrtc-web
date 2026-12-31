import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  CopyPlus,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Plus,
  Save,
  Search,
  Settings2,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { apiFetch, apiUploadFormData } from '../../api/client';
import { PoliceEmblem } from '../../components/PoliceEmblem';

interface AdminLesson {
  id: string;
  courseId: string;
  title: string;
  summary: string;
  content: string;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  videoDurationSec: number;
  durationMinutes: number;
  sortOrder: number;
}

interface AdminCourse {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  durationMinutes: number;
  passingScore: number;
  examQuestionCount: number;
  examDurationMin: number;
  isPublished: boolean;
  thumbnailUrl?: string | null;
  lessons: AdminLesson[];
  activeQuestionCount?: number;
  _count: { questions: number; certificates: number };
}

interface QuestionItem {
  id: string;
  courseId: string;
  examSetName?: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation?: string | null;
  isActive: boolean;
  course?: { id: string; code: string; title: string };
}

interface CourseQuestionSetResponse {
  course: {
    id: string;
    code: string;
    title: string;
    examQuestionCount: number;
    passingScore: number;
    examDurationMin: number;
  };
  courseQuestions: QuestionItem[];
  otherCourseQuestions: QuestionItem[];
}

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export const AdminCourseEditPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<AdminCourse | null>(null);
  const [questionData, setQuestionData] = useState<CourseQuestionSetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'INFO' | 'VIDEOS' | 'EXAM'>('INFO');

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Course Info Form
  const [courseForm, setCourseForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    category: 'SYNTHESIZER_TYPE_2',
    durationMinutes: 60,
    passingScore: 80,
    examQuestionCount: 10,
    examDurationMin: 30,
    isPublished: true,
  });
  const [savingCourse, setSavingCourse] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Lesson Modal & Upload States
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [videoSourceMode, setVideoSourceMode] = useState<'UPLOAD' | 'URL' | 'LECTURE'>('UPLOAD');
  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [selectedThumbFile, setSelectedThumbFile] = useState<File | null>(null);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    summary: '',
    content: '',
    videoUrl: '',
    videoDurationSec: 15,
  });
  const [savingLesson, setSavingLesson] = useState(false);
  const [modalError, setModalError] = useState('');
  const [uploadingLessonId, setUploadingLessonId] = useState<string | null>(null);
  const [uploadingThumbId, setUploadingThumbId] = useState<string | null>(null);

  // Exam Set States
  const [examInnerTab, setExamInnerTab] = useState<'COURSE' | 'IMPORT' | 'NEW'>('COURSE');
  const [qSearch, setQSearch] = useState('');
  const [selectedActiveIds, setSelectedActiveIds] = useState<Set<string>>(new Set());
  const [selectedImportIds, setSelectedImportIds] = useState<Set<string>>(new Set());
  const [savingExamSet, setSavingExamSet] = useState(false);

  const [newQText, setNewQText] = useState('');
  const [newOpts, setNewOpts] = useState(['', '', '', '']);
  const [newCorrectIdx, setNewCorrectIdx] = useState(0);
  const [newExplanation, setNewExplanation] = useState('');
  const [creatingQ, setCreatingQ] = useState(false);

  const flash = (msg: string) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const flashError = (msg: string) => {
    setNotice('');
    setError(msg);
  };

  const loadAll = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const [allCourses, qSet] = await Promise.all([
        apiFetch<AdminCourse[]>('/admin/courses'),
        apiFetch<CourseQuestionSetResponse>(`/admin/courses/${courseId}/questions`),
      ]);
      const found = allCourses.find((c) => c.id === courseId) || null;
      if (!found) {
        flashError('ไม่พบหลักสูตรที่ระบุ');
        setCourse(null);
        return;
      }
      setCourse(found);
      setCourseForm({
        title: found.title,
        subtitle: found.subtitle,
        description: found.description,
        category: found.category,
        durationMinutes: found.durationMinutes,
        passingScore: found.passingScore,
        examQuestionCount: found.examQuestionCount,
        examDurationMin: found.examDurationMin,
        isPublished: found.isPublished,
      });
      setQuestionData(qSet);
      setSelectedActiveIds(
        new Set(qSet.courseQuestions.filter((q) => q.isActive).map((q) => q.id)),
      );
      setSelectedImportIds(new Set());
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลหลักสูตรได้');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveCourseInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setSavingCourse(true);
    setError('');
    try {
      await apiFetch(`/admin/courses/${courseId}`, {
        method: 'PATCH',
        body: JSON.stringify(courseForm),
      });
      flash('บันทึกข้อมูลหลักสูตรเรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลหลักสูตรได้');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleUploadCourseCover = async (file: File) => {
    if (!courseId) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      await apiUploadFormData(`/admin/courses/${courseId}/upload-thumbnail`, fd);
      flash('อัปโหลดรูปปกหลักสูตรเรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'อัปโหลดรูปปกไม่สำเร็จ');
    } finally {
      setUploadingCover(false);
    }
  };

  const handlePickVideoFile = (file: File | null) => {
    setSelectedVideoFile(file);
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.onloadedmetadata = () => {
      if (Number.isFinite(tempVideo.duration) && tempVideo.duration >= 5) {
        setLessonForm((prev) => ({
          ...prev,
          videoDurationSec: Math.min(7200, Math.round(tempVideo.duration)),
        }));
      }
      URL.revokeObjectURL(objectUrl);
    };
    tempVideo.onerror = () => URL.revokeObjectURL(objectUrl);
    tempVideo.src = objectUrl;
  };

  const openAddLessonModal = () => {
    setEditingLessonId(null);
    setSelectedVideoFile(null);
    setSelectedThumbFile(null);
    setModalError('');
    setVideoSourceMode('UPLOAD');
    setLessonForm({ title: '', summary: '', content: '', videoUrl: '', videoDurationSec: 15 });
    setLessonModalOpen(true);
  };

  const openEditLessonModal = (lesson: AdminLesson) => {
    setEditingLessonId(lesson.id);
    setSelectedVideoFile(null);
    setSelectedThumbFile(null);
    setModalError('');
    const isLecture = !lesson.videoUrl || lesson.videoUrl.startsWith('mrtc-lecture://');
    const isUploaded = Boolean(lesson.videoUrl?.startsWith('/uploads/'));
    setVideoSourceMode(isUploaded ? 'UPLOAD' : isLecture ? 'LECTURE' : 'URL');
    setLessonForm({
      title: lesson.title,
      summary: lesson.summary,
      content: lesson.content,
      videoUrl: isLecture ? '' : lesson.videoUrl || '',
      videoDurationSec: lesson.videoDurationSec || 15,
    });
    setLessonModalOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setModalError('');

    const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
    if (videoSourceMode === 'UPLOAD' && !editingLessonId && !selectedVideoFile) {
      setModalError('กรุณาเลือกไฟล์วิดีโอ (.mp4, .webm, .ogg) หรือเปลี่ยนแท็บเป็นใส่ลิงก์/บรรยาย');
      return;
    }
    if (videoSourceMode === 'UPLOAD' && selectedVideoFile && selectedVideoFile.size > MAX_VIDEO_BYTES) {
      setModalError('ไฟล์วิดีโอต้องมีขนาดไม่เกิน 500 MB');
      return;
    }
    if (videoSourceMode === 'URL' && !lessonForm.videoUrl.trim()) {
      setModalError('กรุณากรอกลิงก์วิดีโอ (YouTube หรือ MP4 URL)');
      return;
    }

    setSavingLesson(true);
    let createdLessonIdForRollback: string | null = null;
    try {
      const durationSec = Math.max(5, Number(lessonForm.videoDurationSec) || 15);
      const resolvedVideoUrl =
        videoSourceMode === 'URL'
          ? lessonForm.videoUrl.trim()
          : videoSourceMode === 'LECTURE'
            ? `mrtc-lecture://custom-${Date.now()}`
            : undefined;

      let targetLessonId = editingLessonId;
      if (editingLessonId) {
        await apiFetch(`/admin/lessons/${editingLessonId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: lessonForm.title,
            summary: lessonForm.summary,
            content: lessonForm.content,
            ...(resolvedVideoUrl ? { videoUrl: resolvedVideoUrl } : {}),
            videoDurationSec: durationSec,
          }),
        });
      } else {
        const created = await apiFetch<AdminLesson>(`/admin/courses/${courseId}/lessons`, {
          method: 'POST',
          body: JSON.stringify({
            title: lessonForm.title,
            summary: lessonForm.summary,
            content: lessonForm.content,
            ...(resolvedVideoUrl ? { videoUrl: resolvedVideoUrl } : {}),
            videoDurationSec: durationSec,
          }),
        });
        targetLessonId = created.id;
        createdLessonIdForRollback = created.id;
      }

      if (targetLessonId && videoSourceMode === 'UPLOAD' && selectedVideoFile) {
        const fd = new FormData();
        fd.append('video', selectedVideoFile);
        fd.append('videoDurationSec', String(durationSec));
        await apiUploadFormData(`/admin/lessons/${targetLessonId}/upload-video`, fd);
      }

      if (targetLessonId && selectedThumbFile) {
        const fdImg = new FormData();
        fdImg.append('image', selectedThumbFile);
        await apiUploadFormData(`/admin/lessons/${targetLessonId}/upload-thumbnail`, fdImg);
      }

      setLessonModalOpen(false);
      flash(editingLessonId ? 'แก้ไขบทเรียนวิดีโอเรียบร้อยแล้ว' : 'เพิ่มบทเรียนวิดีโอใหม่เรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      if (createdLessonIdForRollback) {
        await apiFetch(`/admin/lessons/${createdLessonIdForRollback}`, { method: 'DELETE' }).catch(
          () => null,
        );
      }
      setModalError(err instanceof Error ? err.message : 'บันทึกบทเรียนไม่สำเร็จ');
    } finally {
      setSavingLesson(false);
    }
  };

  const handleUploadVideoFile = async (lessonId: string, file: File) => {
    setUploadingLessonId(lessonId);
    try {
      const fd = new FormData();
      fd.append('video', file);
      await apiUploadFormData(`/admin/lessons/${lessonId}/upload-video`, fd);
      flash(`อัปโหลดวิดีโอ "${file.name}" เรียบร้อยแล้ว`);
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'อัปโหลดวิดีโอไม่สำเร็จ');
    } finally {
      setUploadingLessonId(null);
    }
  };

  const handleUploadLessonThumb = async (lessonId: string, file: File) => {
    setUploadingThumbId(lessonId);
    try {
      const fd = new FormData();
      fd.append('image', file);
      await apiUploadFormData(`/admin/lessons/${lessonId}/upload-thumbnail`, fd);
      flash('อัปโหลดรูปประกอบบทเรียนเรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'อัปโหลดรูปไม่สำเร็จ');
    } finally {
      setUploadingThumbId(null);
    }
  };

  const handleUpdateLessonDuration = async (lesson: AdminLesson, sec: number) => {
    if (!Number.isFinite(sec) || sec < 5) return;
    try {
      await apiFetch(`/admin/lessons/${lesson.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ videoDurationSec: Math.round(sec) }),
      });
      flash('ปรับเกณฑ์เวลารับชมวิดีโอเรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ปรับเกณฑ์รับชมไม่สำเร็จ');
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!window.confirm('ยืนยันการลบบทเรียนวิดีโอนี้?')) return;
    try {
      await apiFetch(`/admin/lessons/${lessonId}`, { method: 'DELETE' });
      flash('ลบบทเรียนวิดีโอเรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ลบบทเรียนไม่สำเร็จ');
    }
  };

  const handleSaveExamSet = async () => {
    if (!courseId) return;
    setSavingExamSet(true);
    try {
      await apiFetch(`/admin/courses/${courseId}/question-set`, {
        method: 'PATCH',
        body: JSON.stringify({
          activeQuestionIds: Array.from(selectedActiveIds),
          importQuestionIds: Array.from(selectedImportIds),
          examQuestionCount: Math.max(1, Number(courseForm.examQuestionCount) || 1),
          passingScore: Math.min(100, Math.max(50, Number(courseForm.passingScore) || 80)),
          examDurationMin: Math.min(180, Math.max(5, Number(courseForm.examDurationMin) || 30)),
        }),
      });
      flash(
        `บันทึกชุดข้อสอบและเกณฑ์สอบเรียบร้อยแล้ว (เปิดใช้ ${selectedActiveIds.size + selectedImportIds.size} ข้อ)`,
      );
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'บันทึกชุดข้อสอบไม่สำเร็จ');
    } finally {
      setSavingExamSet(false);
    }
  };

  const handleQuickCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    if (!newQText.trim() || newOpts.some((o) => !o.trim())) {
      flashError('กรุณากรอกคำถามและตัวเลือก ก. ข. ค. ง. ให้ครบทั้ง 4 ข้อ');
      return;
    }
    setCreatingQ(true);
    try {
      await apiFetch('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          questionText: newQText.trim(),
          options: newOpts.map((o) => o.trim()),
          correctIndex: newCorrectIdx,
          explanation: newExplanation.trim() || undefined,
        }),
      });
      setNewQText('');
      setNewOpts(['', '', '', '']);
      setNewCorrectIdx(0);
      setNewExplanation('');
      setExamInnerTab('COURSE');
      flash('เพิ่มข้อสอบใหม่เข้าหลักสูตรเรียบร้อยแล้ว');
      await loadAll();
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'เพิ่มข้อสอบไม่สำเร็จ');
    } finally {
      setCreatingQ(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!course) return;
    if (!window.confirm(`ยืนยันการลบหลักสูตร "${course.code} — ${course.title}"?`)) return;
    try {
      await apiFetch(`/admin/courses/${course.id}`, { method: 'DELETE' });
      navigate('/admin/courses');
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ไม่สามารถลบหลักสูตรนี้ได้');
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-[#5B6475] dark:text-[#A6B2D3]">
        กำลังโหลดรายละเอียดหลักสูตร...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-10 text-center space-y-3">
        <div className="text-red-600 font-semibold">{error || 'ไม่พบข้อมูลหลักสูตร'}</div>
        <Link
          to="/admin/courses"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> กลับรายการหลักสูตร
        </Link>
      </div>
    );
  }

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs text-[#0B101E] dark:text-[#F1F4F9] focus:outline-none focus:ring-2 focus:ring-[#0083FF]/30 focus:border-[#0083FF]';

  const qSearchNorm = qSearch.trim().toLowerCase();
  const filteredCourseQs = (questionData?.courseQuestions || []).filter(
    (q) => !qSearchNorm || q.questionText.toLowerCase().includes(qSearchNorm),
  );
  const filteredOtherQs = (questionData?.otherCourseQuestions || []).filter(
    (q) =>
      !qSearchNorm ||
      q.questionText.toLowerCase().includes(qSearchNorm) ||
      (q.course?.code || '').toLowerCase().includes(qSearchNorm),
  );

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Course Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/courses"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#214B9E] dark:text-[#66A3F0] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> กลับรายการหลักสูตรทั้งหมด
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to={`/courses/${course.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-white dark:bg-[#162049] text-xs font-medium hover:border-[#0083FF] transition"
          >
            <ExternalLink className="w-3.5 h-3.5" /> ดูหน้าผู้เข้าอบรม
          </Link>
          <button
            type="button"
            onClick={handleDeleteCourse}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-100 transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> ลบหลักสูตร
          </button>
        </div>
      </div>

      {/* Course Identity Summary Banner */}
      <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] overflow-hidden shadow-sm">
        <div className="h-1 w-full mrtc-crimson-stripe" />
        <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-28 h-16 rounded-xl overflow-hidden mrtc-brand-grid flex items-center justify-center shrink-0 border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
              {course.thumbnailUrl ? (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <PoliceEmblem className="w-11 h-11" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#731B2F] text-white text-[11px] font-bold">
                  {course.code}
                </span>
                {course.isPublished ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-semibold">
                    เผยแพร่แล้ว
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                    ฉบับร่าง (Draft)
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-[#131D42] dark:text-[#F1F4F9] mt-1 truncate">
                {course.title}
              </h2>
              <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] truncate">{course.subtitle}</p>
            </div>
          </div>

          <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] bg-[#F5F7F9] dark:bg-[#101736] hover:border-[#0083FF] text-xs font-semibold cursor-pointer shrink-0 transition">
            <ImageIcon className="w-4 h-4 text-[#0083FF]" />
            {uploadingCover ? 'กำลังอัปโหลด...' : course.thumbnailUrl ? 'เปลี่ยนรูปปกหลักสูตร' : 'อัปโหลดรูปปกหลักสูตร'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploadingCover}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadCourseCover(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        {/* Section Tabs */}
        <div className="px-5 border-t border-[#D4D9E0] dark:border-[#2E3D70] bg-[#F5F7F9]/70 dark:bg-[#101736]/70 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('INFO')}
            className={`inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 transition ${
              activeTab === 'INFO'
                ? 'border-[#0083FF] text-[#0083FF]'
                : 'border-transparent text-[#5B6475] dark:text-[#A6B2D3]'
            }`}
          >
            <Settings2 className="w-4 h-4" /> 1. ข้อมูลหลักสูตรและเกณฑ์สอบ
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('VIDEOS')}
            className={`inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 transition ${
              activeTab === 'VIDEOS'
                ? 'border-[#0083FF] text-[#0083FF]'
                : 'border-transparent text-[#5B6475] dark:text-[#A6B2D3]'
            }`}
          >
            <Video className="w-4 h-4" /> 2. สื่อวิดีโอบทเรียน ({course.lessons.length} บทเรียน)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('EXAM')}
            className={`inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold border-b-2 transition ${
              activeTab === 'EXAM'
                ? 'border-[#0083FF] text-[#0083FF]'
                : 'border-transparent text-[#5B6475] dark:text-[#A6B2D3]'
            }`}
          >
            <ClipboardList className="w-4 h-4" /> 3. เลือกชุดข้อสอบ (เปิดใช้ {selectedActiveIds.size}/
            {questionData?.courseQuestions.length ?? 0} ข้อ)
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* TAB 1: COURSE INFO */}
      {activeTab === 'INFO' && (
        <form
          onSubmit={handleSaveCourseInfo}
          className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                รหัสหลักสูตร
              </label>
              <input type="text" disabled value={course.code} className={`${inputClass} opacity-60 font-mono`} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                หมวดหมู่หลักสูตร
              </label>
              <select
                value={courseForm.category}
                onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                className={inputClass}
              >
                <option value="SYNTHESIZER_TYPE_2">Synthesizer ประเภท 2</option>
                <option value="EMERGENCY_NET">วินัยสื่อสารและภาวะฉุกเฉิน</option>
                <option value="VOLUNTEER_NET">อาสาสมัคร / เครือข่ายร่วมข่าย</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              ชื่อหลักสูตรอบรม *
            </label>
            <input
              type="text"
              required
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              คำโปรย / หัวข้อย่อย *
            </label>
            <input
              type="text"
              required
              value={courseForm.subtitle}
              onChange={(e) => setCourseForm({ ...courseForm, subtitle: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
              รายละเอียดหลักสูตร *
            </label>
            <textarea
              rows={4}
              required
              value={courseForm.description}
              onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เวลารวม (นาที)
              </label>
              <input
                type="number"
                min={5}
                max={1200}
                value={courseForm.durationMinutes}
                onChange={(e) => setCourseForm({ ...courseForm, durationMinutes: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เกณฑ์ผ่าน (%)
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={courseForm.passingScore}
                onChange={(e) => setCourseForm({ ...courseForm, passingScore: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                สุ่มข้อสอบ (ข้อ)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={courseForm.examQuestionCount}
                onChange={(e) => setCourseForm({ ...courseForm, examQuestionCount: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                เวลาสอบ (นาที)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={courseForm.examDurationMin}
                onChange={(e) => setCourseForm({ ...courseForm, examDurationMin: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={courseForm.isPublished}
              onChange={(e) => setCourseForm({ ...courseForm, isPublished: e.target.checked })}
              className="h-4 w-4 rounded accent-[#0083FF]"
            />
            เปิดเผยแพร่หลักสูตรให้ผู้เข้าอบรมมองเห็นและเข้าเรียนได้ทันที
          </label>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingCourse}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingCourse ? 'กำลังบันทึก...' : 'บันทึกข้อมูลหลักสูตร'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: VIDEO LESSONS LIST */}
      {activeTab === 'VIDEOS' && (
        <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-[#131D42] dark:text-[#F1F4F9]">
                สื่อวิดีโอบทเรียนทั้งหมดในหลักสูตร {course.code} ({course.lessons.length} บทเรียน)
              </h3>
              <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
                เพิ่มได้หลายวิดีโอในหลักสูตรนี้ พร้อมอัปโหลดไฟล์ .mp4 / .webm หรือใส่ลิงก์ YouTube และตั้งเวลาบังคับรับชม
              </p>
            </div>
            <button
              type="button"
              onClick={openAddLessonModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> เพิ่มวิดีโอบทเรียนใหม่
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70]">
            <table className="w-full min-w-[760px] table-fixed text-xs text-left">
              <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
                <tr>
                  <th className="py-3 px-4 w-[48%] font-semibold">บทเรียนวิดีโอ</th>
                  <th className="py-3 px-3 w-[22%] font-semibold">สื่อวิดีโอ</th>
                  <th className="py-3 px-3 w-[12%] font-semibold text-center">เกณฑ์รับชม</th>
                  <th className="py-3 px-4 w-[18%] font-semibold text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4D9E0]/60 dark:divide-[#2E3D70]">
                {course.lessons.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                      ยังไม่มีวิดีโอบทเรียนในหลักสูตรนี้ กดปุ่ม &ldquo;+ เพิ่มวิดีโอบทเรียนใหม่&rdquo; ด้านบนเพื่อเริ่มต้น
                    </td>
                  </tr>
                ) : (
                  course.lessons.map((lesson) => {
                    const isUploadedMp4 = Boolean(lesson.videoUrl?.match(/\.(mp4|webm|ogg)(\?.*)?$/i));
                    const isYouTube = Boolean(lesson.videoUrl?.match(/(youtube\.com|youtu\.be)/i));
                    const shortSrc = lesson.videoUrl
                      ? lesson.videoUrl.replace(/^\/uploads\/videos\//, '')
                      : '-';

                    return (
                      <tr key={lesson.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                        <td className="py-3 px-4 align-middle">
                          <div className="flex items-center gap-3 min-w-0">
                            <label
                              className="relative w-16 h-10 rounded-lg overflow-hidden bg-slate-100 dark:bg-[#101736] border border-[#D4D9E0] dark:border-[#2E3D70] flex items-center justify-center shrink-0 cursor-pointer"
                              title="อัปโหลดรูปประกอบบทเรียน"
                            >
                              {lesson.thumbnailUrl ? (
                                <img src={lesson.thumbnailUrl} alt={lesson.title} className="w-full h-full object-cover" />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-slate-400" />
                              )}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                disabled={uploadingThumbId === lesson.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadLessonThumb(lesson.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] font-bold text-[10px]">
                                  บทที่ {lesson.sortOrder}
                                </span>
                                <span className="font-semibold text-[#0B101E] dark:text-[#F1F4F9] truncate">
                                  {lesson.title}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3] truncate">
                                {lesson.summary}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 align-middle">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full font-semibold text-[10px] ${
                              isUploadedMp4
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : isYouTube
                                  ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                                  : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            }`}
                          >
                            {isUploadedMp4 ? 'MP4 / WebM' : isYouTube ? 'YouTube' : 'MRTC HD Lecture'}
                          </span>
                          <div className="font-mono text-[10px] text-[#5B6475] dark:text-[#A6B2D3] mt-0.5 truncate">
                            {shortSrc}
                          </div>
                        </td>
                        <td className="py-3 px-3 align-middle text-center">
                          <button
                            type="button"
                            onClick={() => {
                              const v = window.prompt('กำหนดเวลาบังคับรับชม (วินาที):', String(lesson.videoDurationSec));
                              if (v) handleUpdateLessonDuration(lesson, Number(v));
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#F5F7F9] dark:bg-[#101736] font-semibold"
                          >
                            {lesson.videoDurationSec} วิ
                          </button>
                        </td>
                        <td className="py-3 px-4 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#131D42] dark:bg-[#0083FF] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap">
                              <Upload className="w-3 h-3" />
                              {uploadingLessonId === lesson.id ? '...' : 'MP4'}
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/ogg"
                                className="hidden"
                                disabled={uploadingLessonId === lesson.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadVideoFile(lesson.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => openEditLessonModal(lesson)}
                              className="p-1.5 rounded-lg border border-[#D4D9E0] dark:border-[#2E3D70]"
                              title="แก้ไขบทเรียน"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(lesson.id)}
                              className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg"
                              title="ลบบทเรียน"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EXAM QUESTION SET */}
      {activeTab === 'EXAM' && questionData && (
        <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] overflow-hidden shadow-sm">
          <div className="px-6 py-4 bg-[#F5F7F9] dark:bg-[#101736] border-b border-[#D4D9E0] dark:border-[#2E3D70] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setExamInnerTab('COURSE')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  examInnerTab === 'COURSE'
                    ? 'bg-[#0083FF] text-white'
                    : 'bg-white dark:bg-[#162049] border border-[#D4D9E0] dark:border-[#2E3D70]'
                }`}
              >
                ข้อสอบในหลักสูตรนี้ ({selectedActiveIds.size}/{questionData.courseQuestions.length})
              </button>
              <button
                type="button"
                onClick={() => setExamInnerTab('IMPORT')}
                className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  examInnerTab === 'IMPORT'
                    ? 'bg-[#0083FF] text-white'
                    : 'bg-white dark:bg-[#162049] border border-[#D4D9E0] dark:border-[#2E3D70]'
                }`}
              >
                <CopyPlus className="w-3.5 h-3.5" /> ดึงจากหลักสูตรอื่น ({selectedImportIds.size})
              </button>
              <button
                type="button"
                onClick={() => setExamInnerTab('NEW')}
                className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  examInnerTab === 'NEW'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-[#162049] border border-[#D4D9E0] dark:border-[#2E3D70]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> เพิ่มข้อสอบใหม่
              </button>
            </div>

            {examInnerTab !== 'NEW' && (
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="ค้นหาคำถาม..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#162049] text-xs w-48"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingExamSet}
                  onClick={handleSaveExamSet}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingExamSet ? 'กำลังบันทึก...' : 'บันทึกชุดข้อสอบ'}
                </button>
              </div>
            )}
          </div>

          <div className="p-6 space-y-3">
            {examInnerTab === 'COURSE' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-[#D4D9E0]/60 dark:border-[#2E3D70]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#5B6475] dark:text-[#A6B2D3] font-medium">เลือกตามชุด:</span>
                    {Array.from(
                      new Set(questionData.courseQuestions.map((q) => q.examSetName || 'ชุดที่ 1')),
                    ).map((setName) => {
                      const setIds = questionData.courseQuestions
                        .filter((q) => (q.examSetName || 'ชุดที่ 1') === setName)
                        .map((q) => q.id);
                      const allSelected = setIds.every((id) => selectedActiveIds.has(id));
                      return (
                        <button
                          key={setName}
                          type="button"
                          onClick={() =>
                            setSelectedActiveIds((prev) => {
                              const next = new Set(prev);
                              if (allSelected) {
                                setIds.forEach((id) => next.delete(id));
                              } else {
                                setIds.forEach((id) => next.add(id));
                              }
                              return next;
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                            allSelected
                              ? 'bg-[#0083FF] text-white'
                              : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#0B101E] dark:text-[#F1F4F9] border border-[#D4D9E0] dark:border-[#2E3D70]'
                          }`}
                        >
                          {setName} ({setIds.length} ข้อ)
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedActiveIds(new Set(questionData.courseQuestions.map((q) => q.id)))
                      }
                      className="text-[#0083FF] font-semibold hover:underline"
                    >
                      เลือกทั้งหมด
                    </button>
                    <span>|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedActiveIds(new Set())}
                      className="text-red-600 font-semibold hover:underline"
                    >
                      ยกเลิกทั้งหมด
                    </button>
                  </div>
                </div>
                {filteredCourseQs.map((q, idx) => {
                  const checked = selectedActiveIds.has(q.id);
                  return (
                    <label
                      key={q.id}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition text-xs ${
                        checked
                          ? 'border-[#0083FF] bg-[#0083FF]/5 dark:bg-[#0083FF]/10'
                          : 'border-[#D4D9E0] dark:border-[#2E3D70] opacity-70'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedActiveIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(q.id)) next.delete(q.id);
                            else next.add(q.id);
                            return next;
                          })
                        }
                        className="mt-1 h-4 w-4 accent-[#0083FF]"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] text-[10px] font-bold">
                            {q.examSetName || 'ชุดที่ 1'}
                          </span>
                          <span className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                            {idx + 1}. {q.questionText}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                          {q.options.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className={
                                oIdx === q.correctIndex
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : ''
                              }
                            >
                              {CHOICE_LABELS[oIdx]}. {opt}
                              {oIdx === q.correctIndex ? ' ✓' : ''}
                            </div>
                          ))}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </>
            ) : examInnerTab === 'IMPORT' ? (
              filteredOtherQs.map((q) => {
                const checked = selectedImportIds.has(q.id);
                return (
                  <label
                    key={q.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition text-xs ${
                      checked
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-[#D4D9E0] dark:border-[#2E3D70]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedImportIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(q.id)) next.delete(q.id);
                          else next.add(q.id);
                          return next;
                        })
                      }
                      className="mt-1 h-4 w-4 accent-emerald-600"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#731B2F]/10 text-[#731B2F] dark:text-[#F1C4CE] text-[10px] font-bold">
                          จาก {q.course?.code}
                        </span>
                        <span className="font-semibold text-[#0B101E] dark:text-[#F1F4F9]">
                          {q.questionText}
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        เฉลย: {CHOICE_LABELS[q.correctIndex]}. {q.options[q.correctIndex]}
                      </div>
                    </div>
                  </label>
                );
              })
            ) : (
              <form onSubmit={handleQuickCreateQuestion} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                    คำถามปรนัย *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newQText}
                    onChange={(e) => setNewQText(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {newOpts.map((val, idx) => (
                    <div key={idx}>
                      <label className="block font-medium text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                        ตัวเลือก {CHOICE_LABELS[idx]}. *
                      </label>
                      <input
                        type="text"
                        required
                        value={val}
                        onChange={(e) => {
                          const next = [...newOpts];
                          next[idx] = e.target.value;
                          setNewOpts(next);
                        }}
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                      เฉลยข้อที่ถูกต้อง
                    </label>
                    <select
                      value={newCorrectIdx}
                      onChange={(e) => setNewCorrectIdx(Number(e.target.value))}
                      className={inputClass}
                    >
                      {CHOICE_LABELS.map((lbl, idx) => (
                        <option key={idx} value={idx}>
                          ข้อ {lbl}.
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                      คำอธิบายเฉลย (ไม่บังคับ)
                    </label>
                    <input
                      type="text"
                      value={newExplanation}
                      onChange={(e) => setNewExplanation(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={creatingQ}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {creatingQ ? 'กำลังเพิ่มข้อสอบ...' : 'เพิ่มข้อสอบเข้าหลักสูตรนี้'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Video Lesson Modal */}
      {lessonModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveLesson}
            className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] max-w-xl w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#D4D9E0] dark:border-[#2E3D70]">
              <h3 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9]">
                {editingLessonId ? 'แก้ไขบทเรียนวิดีโอ' : `เพิ่มวิดีโอบทเรียนใหม่ (${course.code})`}
              </h3>
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="p-1.5 rounded-lg text-[#5B6475] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {modalError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  ชื่อบทเรียนวิดีโอ *
                </label>
                <input
                  type="text"
                  required
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  คำอธิบายย่อ *
                </label>
                <input
                  type="text"
                  required
                  value={lessonForm.summary}
                  onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                  เนื้อหาสรุปประกอบบทเรียน *
                </label>
                <textarea
                  rows={3}
                  required
                  value={lessonForm.content}
                  onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['UPLOAD', 'URL', 'LECTURE'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setVideoSourceMode(mode)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition ${
                      videoSourceMode === mode
                        ? 'bg-[#0083FF] text-white border-[#0083FF]'
                        : 'border-[#D4D9E0] dark:border-[#2E3D70]'
                    }`}
                  >
                    {mode === 'UPLOAD' ? 'อัปโหลด MP4' : mode === 'URL' ? 'ลิงก์ YouTube/MP4' : 'HD Lecture'}
                  </button>
                ))}
              </div>

              {videoSourceMode === 'UPLOAD' && (
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/ogg"
                  onChange={(e) => handlePickVideoFile(e.target.files?.[0] || null)}
                  className={inputClass}
                />
              )}

              {videoSourceMode === 'URL' && (
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... หรือลิงก์ .mp4"
                  value={lessonForm.videoUrl}
                  onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                  className={inputClass}
                />
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                    เกณฑ์บังคับรับชม (วินาที)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={7200}
                    value={lessonForm.videoDurationSec}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, videoDurationSec: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B6475] dark:text-[#A6B2D3] mb-1">
                    รูปประกอบบทเรียน (ไม่บังคับ)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setSelectedThumbFile(e.target.files?.[0] || null)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D4D9E0] dark:border-[#2E3D70]">
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] text-xs font-medium"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingLesson}
                className="px-5 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingLesson ? 'กำลังบันทึก...' : 'บันทึกบทเรียน'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
