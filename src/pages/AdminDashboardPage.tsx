import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Megaphone,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { apiDownloadFile, apiFetch, apiUploadFormData } from '../api/client';
import { Announcement, CertificateRecord } from '../types';
import { PoliceEmblem } from '../components/PoliceEmblem';
import { CourseExamSetModal } from '../components/CourseExamSetModal';

const CATEGORY_LABELS: Record<string, string> = {
  SYNTHESIZER_TYPE_2: 'Synthesizer ประเภท 2',
  EMERGENCY_NET: 'วินัยสื่อสารและภาวะฉุกเฉิน',
  VOLUNTEER_NET: 'อาสาสมัคร / เครือข่ายร่วมข่าย',
};

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

interface AdminOverview {
  kpis: {
    totalUsers: number;
    totalCertificates: number;
    activeCertificates: number;
    revokedCertificates: number;
    totalAttempts: number;
    passRatePercent: number;
  };
  recentLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    detail?: string | null;
    createdAt: string;
    user?: { username: string; firstName: string; lastName: string } | null;
  }>;
}

interface AdminQuestion {
  id: string;
  courseId: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation?: string | null;
  course: { id: string; code: string; title: string };
}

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

export type AdminSection = 'OVERVIEW' | 'COURSES' | 'CERTIFICATES' | 'ANNOUNCEMENTS' | 'QUESTIONS';

export const AdminDashboardPage: React.FC<{ section: AdminSection }> = ({ section }) => {
  const navigate = useNavigate();
  const tab = section;
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Paginated Certificates
  const [certs, setCerts] = useState<CertificateRecord[]>([]);
  const [certMeta, setCertMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [certSearch, setCertSearch] = useState('');
  const [debouncedCertSearch, setDebouncedCertSearch] = useState('');
  const [certStatus, setCertStatus] = useState('ALL');
  const [certPage, setCertPage] = useState(1);

  // Paginated Questions
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [qMeta, setQMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 8, totalPages: 1 });
  const [qSearch, setQSearch] = useState('');
  const [debouncedQSearch, setDebouncedQSearch] = useState('');
  const [qCourseFilter, setQCourseFilter] = useState('ALL');
  const [qPage, setQPage] = useState(1);

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [lessonSearch, setLessonSearch] = useState('');
  const [examSetCourseId, setExamSetCourseId] = useState<string | null>(null);
  const [addLessonModalOpen, setAddLessonModalOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [videoSourceMode, setVideoSourceMode] = useState<'UPLOAD' | 'URL' | 'LECTURE'>('UPLOAD');
  const [selectedVideoFile, setSelectedVideoFile] = useState<File | null>(null);
  const [selectedThumbFile, setSelectedThumbFile] = useState<File | null>(null);
  const [modalError, setModalError] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);

  // Create / Edit Course Modal
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseModalError, setCourseModalError] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);
  const [selectedCourseCoverFile, setSelectedCourseCoverFile] = useState<File | null>(null);
  const [courseForm, setCourseForm] = useState({
    code: '',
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

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // New Announcement Form
  const [annForm, setAnnForm] = useState({
    title: '',
    summary: '',
    content: '',
    category: 'NEWS',
    isPinned: false,
  });

  // New Question Form
  const [qForm, setQForm] = useState({
    courseId: '',
    questionText: '',
    opt0: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIndex: 0,
    explanation: '',
  });

  // New Lesson Form
  const [lessonForm, setLessonForm] = useState({
    courseId: '',
    title: '',
    summary: '',
    content: '',
    videoUrl: '',
    videoDurationSec: 15,
  });

  const flash = (msg: string) => {
    setErrorMsg('');
    setMessage(msg);
    setTimeout(() => setMessage(''), 4000);
  };

  const flashError = (msg: string) => {
    setMessage('');
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 5000);
  };

  const loadCore = useCallback(async () => {
    const [ov, crs, anns] = await Promise.all([
      apiFetch<AdminOverview>('/admin/overview'),
      apiFetch<AdminCourse[]>('/admin/courses'),
      apiFetch<Announcement[]>('/portal/announcements'),
    ]);
    setOverview(ov);
    setCourses(crs);
    setAnnouncements(anns);
    if (crs.length > 0) {
      setQForm((prev) => (prev.courseId ? prev : { ...prev, courseId: crs[0].id }));
      setLessonForm((prev) => (prev.courseId ? prev : { ...prev, courseId: crs[0].id }));
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCertSearch(certSearch), 300);
    return () => clearTimeout(t);
  }, [certSearch]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQSearch(qSearch), 300);
    return () => clearTimeout(t);
  }, [qSearch]);

  const loadCertificates = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(certPage),
      limit: '10',
      status: certStatus,
    });
    if (debouncedCertSearch.trim()) params.set('search', debouncedCertSearch.trim());

    const res = await apiFetch<PaginatedResponse<CertificateRecord>>(
      `/admin/certificates?${params.toString()}`,
    );
    setCerts(res.items);
    setCertMeta(res.meta);
  }, [certPage, certStatus, debouncedCertSearch]);

  const loadQuestions = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(qPage),
      limit: '8',
      courseId: qCourseFilter,
    });
    if (debouncedQSearch.trim()) params.set('search', debouncedQSearch.trim());

    const res = await apiFetch<PaginatedResponse<AdminQuestion>>(
      `/admin/questions?${params.toString()}`,
    );
    setQuestions(res.items);
    setQMeta(res.meta);
  }, [qPage, qCourseFilter, debouncedQSearch]);

  useEffect(() => {
    loadCore().catch((err) =>
      flashError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลภาพรวมได้'),
    );
  }, [loadCore]);

  useEffect(() => {
    loadCertificates().catch((err) =>
      flashError(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายการใบรับรองได้'),
    );
  }, [loadCertificates]);

  useEffect(() => {
    loadQuestions().catch((err) =>
      flashError(err instanceof Error ? err.message : 'ไม่สามารถโหลดคลังข้อสอบได้'),
    );
  }, [loadQuestions]);

  const handleToggleCertStatus = async (cert: CertificateRecord) => {
    const nextStatus = cert.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
    const revokedReason =
      nextStatus === 'REVOKED' ? 'เพิกถอนสิทธิ์โดยเจ้าหน้าที่กองตำรวจสื่อสาร' : undefined;

    try {
      await apiFetch(`/admin/certificates/${cert.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, revokedReason }),
      });
      await Promise.all([loadCore(), loadCertificates()]);
      flash(`อัปเดตสถานะใบรับรอง ${cert.certificateNo} เป็น ${nextStatus} เรียบร้อยแล้ว`);
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'อัปเดตสถานะใบรับรองไม่สำเร็จ');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/announcements', {
        method: 'POST',
        body: JSON.stringify(annForm),
      });
      setAnnForm({ title: '', summary: '', content: '', category: 'NEWS', isPinned: false });
      await loadCore();
      flash('เผยแพร่ข่าวประกาศใหม่เรียบร้อยแล้ว');
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'เผยแพร่ข่าวประกาศไม่สำเร็จ');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm('ยืนยันการลบข่าวประกาศนี้ถาวร?')) return;
    try {
      await apiFetch(`/admin/announcements/${id}`, { method: 'DELETE' });
      await loadCore();
      flash('ลบข่าวประกาศแล้ว');
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ลบข่าวประกาศไม่สำเร็จ');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          courseId: qForm.courseId,
          questionText: qForm.questionText,
          options: [qForm.opt0, qForm.opt1, qForm.opt2, qForm.opt3],
          correctIndex: Number(qForm.correctIndex),
          explanation: qForm.explanation,
        }),
      });
      setQForm((prev) => ({
        ...prev,
        questionText: '',
        opt0: '',
        opt1: '',
        opt2: '',
        opt3: '',
        correctIndex: 0,
        explanation: '',
      }));
      await Promise.all([loadCore(), loadQuestions()]);
      flash('เพิ่มข้อสอบใหม่เข้าสู่คลังข้อสอบเรียบร้อยแล้ว');
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'เพิ่มข้อสอบไม่สำเร็จ');
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!window.confirm('ยืนยันการลบข้อสอบนี้ออกจากคลัง?')) return;
    try {
      await apiFetch(`/admin/questions/${id}`, { method: 'DELETE' });
      await Promise.all([loadCore(), loadQuestions()]);
      flash('ลบข้อสอบออกจากคลังแล้ว');
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ลบข้อสอบไม่สำเร็จ');
    }
  };

  const detectLocalVideoDuration = (file: File) => {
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

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
    if (videoSourceMode === 'UPLOAD' && !editingLessonId && !selectedVideoFile) {
      setModalError('กรุณาเลือกไฟล์วิดีโอ (.mp4, .webm, .ogg) จากเครื่อง หรือเปลี่ยนแท็บเป็นใส่ลิงก์วิดีโอ');
      return;
    }
    if (videoSourceMode === 'UPLOAD' && selectedVideoFile && selectedVideoFile.size > MAX_VIDEO_BYTES) {
      setModalError(
        `ไฟล์วิดีโอมีขนาด ${(selectedVideoFile.size / (1024 * 1024)).toFixed(1)} MB ซึ่งเกินขีดจำกัดสูงสุด 500 MB`,
      );
      return;
    }
    if (selectedThumbFile && selectedThumbFile.size > 5 * 1024 * 1024) {
      setModalError('ไฟล์รูปภาพประกอบต้องมีขนาดไม่เกิน 5 MB');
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
        const created = await apiFetch<{ id: string }>(`/admin/courses/${lessonForm.courseId}/lessons`, {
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

      if (videoSourceMode === 'UPLOAD' && selectedVideoFile && targetLessonId) {
        const formData = new FormData();
        formData.append('video', selectedVideoFile);
        formData.append('videoDurationSec', String(durationSec));
        await apiUploadFormData(`/admin/lessons/${targetLessonId}/upload-video`, formData);
      }

      if (selectedThumbFile && targetLessonId) {
        const thumbData = new FormData();
        thumbData.append('image', selectedThumbFile);
        await apiUploadFormData(`/admin/lessons/${targetLessonId}/upload-thumbnail`, thumbData);
      }

      setAddLessonModalOpen(false);
      setEditingLessonId(null);
      setSelectedVideoFile(null);
      setSelectedThumbFile(null);
      setModalError('');
      await loadCore();
      flash(
        editingLessonId
          ? 'อัปเดตบทเรียนและสื่อวิดีโอเรียบร้อยแล้ว'
          : 'เพิ่มบทเรียนและวิดีโอใหม่ในหลักสูตรเรียบร้อยแล้ว',
      );
    } catch (err) {
      if (createdLessonIdForRollback) {
        await apiFetch(`/admin/lessons/${createdLessonIdForRollback}`, { method: 'DELETE' }).catch(
          () => null,
        );
      }
      const msg = err instanceof Error ? err.message : 'บันทึกบทเรียนไม่สำเร็จ';
      setModalError(msg);
      flashError(msg);
    } finally {
      setSavingLesson(false);
    }
  };

  const openAddCourseModal = () => {
    setEditingCourseId(null);
    setCourseModalError('');
    setSelectedCourseCoverFile(null);
    setCourseForm({
      code: `MRTC-SYN-${String(courses.length + 1).padStart(2, '0')}`,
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
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseModalError('');

    if (selectedCourseCoverFile && selectedCourseCoverFile.size > 5 * 1024 * 1024) {
      setCourseModalError('ไฟล์รูปปกหลักสูตรต้องมีขนาดไม่เกิน 5 MB');
      return;
    }

    setSavingCourse(true);
    try {
      let targetCourseId = editingCourseId;
      if (editingCourseId) {
        await apiFetch(`/admin/courses/${editingCourseId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: courseForm.title,
            subtitle: courseForm.subtitle,
            description: courseForm.description,
            category: courseForm.category,
            durationMinutes: Number(courseForm.durationMinutes) || 60,
            passingScore: Number(courseForm.passingScore) || 80,
            examQuestionCount: Number(courseForm.examQuestionCount) || 10,
            examDurationMin: Number(courseForm.examDurationMin) || 30,
            isPublished: courseForm.isPublished,
          }),
        });
      } else {
        const created = await apiFetch<{ id: string }>('/admin/courses', {
          method: 'POST',
          body: JSON.stringify({
            code: courseForm.code,
            title: courseForm.title,
            subtitle: courseForm.subtitle,
            description: courseForm.description,
            category: courseForm.category,
            durationMinutes: Number(courseForm.durationMinutes) || 60,
            passingScore: Number(courseForm.passingScore) || 80,
            examQuestionCount: Number(courseForm.examQuestionCount) || 10,
            examDurationMin: Number(courseForm.examDurationMin) || 30,
            isPublished: courseForm.isPublished,
          }),
        });
        targetCourseId = created.id;
      }

      if (selectedCourseCoverFile && targetCourseId) {
        const formData = new FormData();
        formData.append('image', selectedCourseCoverFile);
        await apiUploadFormData(`/admin/courses/${targetCourseId}/upload-thumbnail`, formData);
      }

      setCourseModalOpen(false);
      setEditingCourseId(null);
      setSelectedCourseCoverFile(null);
      await loadCore();
      if (!editingCourseId && targetCourseId) {
        navigate(`/admin/courses/${targetCourseId}/edit`);
        return;
      }
      flash('อัปเดตข้อมูลหลักสูตรอบรมเรียบร้อยแล้ว');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'บันทึกหลักสูตรไม่สำเร็จ';
      setCourseModalError(msg);
      flashError(msg);
    } finally {
      setSavingCourse(false);
    }
  };

  const handleDeleteCourse = async (course: AdminCourse) => {
    const confirmed = window.confirm(
      `ยืนยันการลบหลักสูตร "${course.code} — ${course.title}"?\n(บทเรียนและข้อสอบในหลักสูตรนี้จะถูกลบไปด้วย)`,
    );
    if (!confirmed) return;
    try {
      await apiFetch(`/admin/courses/${course.id}`, { method: 'DELETE' });
      if (courseFilter === course.id) setCourseFilter('ALL');
      await Promise.all([loadCore(), loadQuestions()]);
      flash(`ลบหลักสูตร ${course.code} เรียบร้อยแล้ว`);
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'ลบหลักสูตรไม่สำเร็จ');
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-300 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {/* TAB: OVERVIEW */}
      {tab === 'OVERVIEW' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>ผู้ลงทะเบียนทั้งหมด</span>
                <Users className="w-4 h-4 text-rtp-navy" />
              </div>
              <div className="text-2xl font-bold text-rtp-navy mt-2">{overview.kpis.totalUsers}</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>ใบรับรองที่มีผล (ACTIVE)</span>
                <Award className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-2">
                {overview.kpis.activeCertificates}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>ใบรับรองถูกเพิกถอน</span>
                <ShieldAlert className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-2xl font-bold text-red-600 mt-2">
                {overview.kpis.revokedCertificates}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>อัตราการสอบผ่าน</span>
                <ClipboardList className="w-4 h-4 text-rtp-maroon" />
              </div>
              <div className="text-2xl font-bold text-rtp-maroon mt-2">
                {overview.kpis.passRatePercent}%
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-bold text-base text-rtp-navy mb-4">ประวัติการใช้งานระบบล่าสุด (Audit Log)</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3">เวลา</th>
                    <th className="py-2.5 px-3">กิจกรรม</th>
                    <th className="py-2.5 px-3">ผู้ดำเนินการ</th>
                    <th className="py-2.5 px-3">รายละเอียด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('th-TH')}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-rtp-navy">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-3">
                        {log.user ? `${log.user.username} (${log.user.firstName})` : 'SYSTEM'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{log.detail || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: COURSES & VIDEO UPLOAD (TABLE LIST) */}
      {tab === 'COURSES' && (() => {
        const categoriesInUse = Array.from(new Set(courses.map((c) => c.category)));
        const q = lessonSearch.trim().toLowerCase();

        const visibleCourses = courses.filter((course) => {
          if (categoryFilter !== 'ALL' && course.category !== categoryFilter) return false;
          if (courseFilter !== 'ALL' && course.id !== courseFilter) return false;
          if (!q) return true;
          const matchesCourse =
            course.code.toLowerCase().includes(q) ||
            course.title.toLowerCase().includes(q) ||
            course.subtitle.toLowerCase().includes(q);
          const matchesLesson = course.lessons.some(
            (l) =>
              l.title.toLowerCase().includes(q) ||
              l.summary.toLowerCase().includes(q) ||
              (l.videoUrl || '').toLowerCase().includes(q),
          );
          return matchesCourse || matchesLesson;
        });

        const totalLessonsCount = visibleCourses.reduce((sum, c) => sum + c.lessons.length, 0);

        return (
          <div className="space-y-5">
            {/* Top Category Filter & Course Actions Bar */}
            <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-[#0083FF]" />
                    จัดการหลักสูตรแยกตามหมวดหมู่ ({visibleCourses.length} หลักสูตร • {totalLessonsCount} วิดีโอบทเรียน)
                  </h2>
                  <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
                    1 หลักสูตรสามารถเพิ่มสื่อวิดีโอได้หลายบทเรียน และเลือกชุดข้อสอบประจำหลักสูตรได้ทันทีในแต่ละหมวดหมู่
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCourseModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
                >
                  <Plus className="w-4 h-4" /> เพิ่มหลักสูตรอบรมใหม่
                </button>
              </div>

              {/* Category Tabs + Search */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D4D9E0]/60 dark:border-[#2E3D70]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('ALL');
                      setCourseFilter('ALL');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      categoryFilter === 'ALL'
                        ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                        : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] hover:text-[#131D42]'
                    }`}
                  >
                    ทุกหมวดหมู่ ({courses.length})
                  </button>
                  {categoriesInUse.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat);
                        setCourseFilter('ALL');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        categoryFilter === cat
                          ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                          : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] hover:text-[#131D42]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat] || cat} ({courses.filter((c) => c.category === cat).length})
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs"
                  >
                    <option value="ALL">แสดงทุกหลักสูตร</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} ({c.lessons.length} วิดีโอ)
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={lessonSearch}
                    onChange={(e) => setLessonSearch(e.target.value)}
                    placeholder="ค้นหาหลักสูตร / ชื่อวิดีโอบทเรียน..."
                    className="px-3.5 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-60"
                  />
                </div>
              </div>
            </div>

            {/* Clean Course Table List — click Edit to open dedicated /admin/courses/:courseId/edit page */}
            <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-xs text-left">
                  <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
                    <tr>
                      <th className="py-3 px-4 font-semibold w-[44%]">หลักสูตร / หมวดหมู่</th>
                      <th className="py-3 px-3 font-semibold text-center w-[13%]">วิดีโอบทเรียน</th>
                      <th className="py-3 px-3 font-semibold w-[19%]">ชุดข้อสอบ & เกณฑ์</th>
                      <th className="py-3 px-3 font-semibold text-center w-[10%]">สถานะ</th>
                      <th className="py-3 px-4 font-semibold text-right w-[14%]">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4D9E0]/70 dark:divide-[#2E3D70]">
                    {visibleCourses.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                          ไม่พบหลักสูตรที่ตรงกับเงื่อนไขการค้นหา
                        </td>
                      </tr>
                    ) : (
                      visibleCourses.map((course) => {
                        const activeQs = course.activeQuestionCount ?? course._count.questions;

                        return (
                          <tr
                            key={course.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                          >
                            <td className="py-3.5 px-4 align-middle">
                              <Link
                                to={`/admin/courses/${course.id}/edit`}
                                className="flex items-center gap-3 min-w-0 group"
                              >
                                <div className="w-16 h-10 rounded-lg overflow-hidden mrtc-brand-grid flex items-center justify-center shrink-0 border border-[#D4D9E0]/60 dark:border-[#2E3D70]">
                                  {course.thumbnailUrl ? (
                                    <img
                                      src={course.thumbnailUrl}
                                      alt={course.title}
                                      className="w-full h-full object-cover group-hover:scale-105 transition"
                                    />
                                  ) : (
                                    <PoliceEmblem className="w-7 h-7" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="px-2 py-0.5 rounded bg-[#731B2F] text-white text-[10px] font-bold">
                                      {course.code}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] text-[10px] font-semibold">
                                      {CATEGORY_LABELS[course.category] || course.category}
                                    </span>
                                  </div>
                                  <div
                                    className="font-bold text-[13px] text-[#131D42] dark:text-[#F1F4F9] group-hover:text-[#0083FF] mt-1 truncate transition"
                                    title={course.title}
                                  >
                                    {course.title}
                                  </div>
                                </div>
                              </Link>
                            </td>

                            <td className="py-3.5 px-3 align-middle text-center">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#214B9E]/10 dark:bg-[#66A3F0]/15 text-[#214B9E] dark:text-[#66A3F0] font-semibold whitespace-nowrap">
                                <Video className="w-3.5 h-3.5" />
                                {course.lessons.length} บทเรียน
                              </span>
                            </td>

                            <td className="py-3.5 px-3 align-middle">
                              <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                                เปิดใช้ {activeQs}/{course._count.questions} ข้อ
                              </div>
                              <div className="text-[11px] text-[#5B6475] dark:text-[#A6B2D3]">
                                สุ่มสอบ {course.examQuestionCount} ข้อ • เกณฑ์ {course.passingScore}%
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-middle text-center">
                              {course.isPublished ? (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold text-[11px]">
                                  เผยแพร่
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold text-[11px]">
                                  ฉบับร่าง
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 align-middle text-right">
                              <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                                <Link
                                  to={`/admin/courses/${course.id}/edit`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white text-xs font-semibold shadow-sm transition"
                                >
                                  <Pencil className="w-3.5 h-3.5" /> แก้ไข
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCourse(course)}
                                  className="inline-flex items-center p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl transition"
                                  title="ลบหลักสูตร"
                                >
                                  <Trash2 className="w-4 h-4" />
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

            {/* Per-Course Exam Question Set Selector Modal */}
            {examSetCourseId && (
              <CourseExamSetModal
                courseId={examSetCourseId}
                onClose={() => setExamSetCourseId(null)}
                onSaved={(msg) => {
                  flash(msg);
                  loadCore();
                  loadQuestions().catch(() => null);
                }}
              />
            )}

            {/* Create / Edit Course Modal */}
            {courseModalOpen && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                <form
                  onSubmit={handleSaveCourse}
                  className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-8"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h3 className="font-bold text-base text-rtp-navy flex items-center gap-2">
                      <Plus className="w-4 h-4 text-rtp-maroon" />
                      {editingCourseId ? 'แก้ไขข้อมูลหลักสูตรอบรม' : 'เพิ่มหลักสูตรอบรมใหม่'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCourseModalOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {courseModalError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                      {courseModalError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        รหัสหลักสูตร *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={Boolean(editingCourseId)}
                        placeholder="เช่น MRTC-SYN-03"
                        value={courseForm.code}
                        onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        หมวดหมู่
                      </label>
                      <select
                        value={courseForm.category}
                        onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      >
                        <option value="SYNTHESIZER_TYPE_2">Synthesizer ประเภท 2</option>
                        <option value="EMERGENCY_NET">วินัยสื่อสารและภาวะฉุกเฉิน</option>
                        <option value="VOLUNTEER_NET">อาสาสมัคร / เครือข่ายร่วมข่าย</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        ชื่อหลักสูตรอบรม *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="เช่น หลักสูตรการใช้เครื่องวิทยุสื่อสารสำหรับอาสาสมัคร"
                        value={courseForm.title}
                        onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        คำโปรย / หัวข้อย่อย *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="สรุปวัตถุประสงค์ของหลักสูตรสั้นๆ"
                        value={courseForm.subtitle}
                        onChange={(e) => setCourseForm({ ...courseForm, subtitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        รายละเอียดหลักสูตร *
                      </label>
                      <textarea
                        required
                        rows={3}
                        placeholder="อธิบายเนื้อหาและเงื่อนไขการรับใบรับรองของหลักสูตรนี้"
                        value={courseForm.description}
                        onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        เวลารวม (นาที)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={1200}
                        value={courseForm.durationMinutes}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, durationMinutes: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        เกณฑ์ผ่าน (%)
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={100}
                        value={courseForm.passingScore}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, passingScore: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        จำนวนข้อสอบ
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={courseForm.examQuestionCount}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, examQuestionCount: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        เวลาสอบ (นาที)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={courseForm.examDurationMin}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, examDurationMin: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      รูปปกหลักสูตร (ไม่บังคับ — .jpg, .png, .webp สูงสุด 5 MB)
                    </label>
                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-rtp-maroon bg-slate-50 cursor-pointer text-xs">
                      <span className="flex items-center gap-2 text-slate-700 truncate">
                        <ImageIcon className="w-4 h-4 text-rtp-maroon shrink-0" />
                        {selectedCourseCoverFile
                          ? `เลือกรูปแล้ว: ${selectedCourseCoverFile.name}`
                          : 'คลิกเพื่ออัปโหลดรูปปกหลักสูตร'}
                      </span>
                      <span className="text-[11px] font-semibold text-rtp-maroon shrink-0">
                        เลือกรูป
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => setSelectedCourseCoverFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                    <input
                      type="checkbox"
                      checked={courseForm.isPublished}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, isPublished: e.target.checked })
                      }
                      className="accent-rtp-maroon w-4 h-4"
                    />
                    <span>เผยแพร่หลักสูตรให้ผู้เข้าอบรมมองเห็นและเข้าเรียนได้ (Published)</span>
                  </label>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={savingCourse}
                      onClick={() => setCourseModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={savingCourse}
                      className="px-5 py-2 rounded-xl bg-rtp-navy text-white font-semibold text-xs flex items-center gap-1.5 hover:bg-rtp-navyLight disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      {savingCourse
                        ? 'กำลังบันทึก...'
                        : editingCourseId
                          ? 'บันทึกการแก้ไขหลักสูตร'
                          : 'สร้างหลักสูตรอบรม'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Add / Edit Video Lesson Modal */}
            {addLessonModalOpen && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                <form
                  onSubmit={handleSaveLesson}
                  className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-8"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h3 className="font-bold text-base text-rtp-navy flex items-center gap-2">
                      <Video className="w-4 h-4 text-rtp-maroon" />
                      {editingLessonId ? 'แก้ไขบทเรียนและสื่อวิดีโอ' : 'เพิ่มบทเรียนวิดีโอใหม่'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setAddLessonModalOpen(false)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {modalError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                      {modalError}
                    </div>
                  )}

                  {!editingLessonId && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        หลักสูตร
                      </label>
                      <select
                        value={lessonForm.courseId}
                        onChange={(e) => setLessonForm({ ...lessonForm, courseId: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      >
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.code} — {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <input
                      type="text"
                      required
                      placeholder="ชื่อบทเรียน *"
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="คำอธิบายสั้นๆ *"
                      value={lessonForm.summary}
                      onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="เนื้อหาสรุปประกอบวิดีโอ (Transcript) *"
                      value={lessonForm.content}
                      onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  {/* Video Source Picker */}
                  <div className="space-y-3 pt-1">
                    <label className="block text-xs font-bold text-rtp-navy">
                      เลือกวิธีเพิ่มวิดีโอการเรียน *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'UPLOAD', label: 'อัปโหลดไฟล์ MP4' },
                        { id: 'URL', label: 'ลิงก์ YouTube / MP4' },
                        { id: 'LECTURE', label: 'สไลด์ MRTC อัตโนมัติ' },
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setVideoSourceMode(mode.id as typeof videoSourceMode)}
                          className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition ${
                            videoSourceMode === mode.id
                              ? 'bg-rtp-maroon text-white border-rtp-maroon'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-rtp-maroon'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>

                    {videoSourceMode === 'UPLOAD' && (
                      <label className="block border-2 border-dashed border-rtp-navy/30 hover:border-rtp-maroon bg-slate-50 rounded-xl p-5 text-center cursor-pointer transition">
                        <Upload className="w-7 h-7 text-rtp-maroon mx-auto mb-1.5" />
                        {selectedVideoFile ? (
                          <div className="space-y-0.5">
                            <div className="text-xs font-bold text-emerald-700">
                              เลือกไฟล์แล้ว: {selectedVideoFile.name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              ขนาด {(selectedVideoFile.size / (1024 * 1024)).toFixed(2)} MB • คลิกเพื่อเปลี่ยนไฟล์
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div className="text-xs font-bold text-rtp-navy">
                              คลิกเพื่อเลือกไฟล์วิดีโอจากเครื่องของคุณ
                            </div>
                            <div className="text-[11px] text-slate-500">
                              รองรับ .mp4, .webm, .ogg (ขนาดสูงสุด 500 MB) — ระบบอ่านความยาววิดีโอให้อัตโนมัติ
                            </div>
                            {editingLessonId && lessonForm.videoUrl && (
                              <div className="text-[11px] text-emerald-700 pt-1 font-mono">
                                ไฟล์ปัจจุบัน: {lessonForm.videoUrl}
                              </div>
                            )}
                          </div>
                        )}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            setSelectedVideoFile(file);
                            if (file) detectLocalVideoDuration(file);
                          }}
                        />
                      </label>
                    )}

                    {videoSourceMode === 'URL' && (
                      <div className="space-y-1.5">
                        <input
                          type="url"
                          required
                          placeholder="เช่น https://www.youtube.com/watch?v=... หรือ https://example.com/lesson.mp4"
                          value={lessonForm.videoUrl}
                          onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
                        />
                        <p className="text-[11px] text-slate-500">
                          รองรับลิงก์ YouTube (watch / youtu.be / embed) และลิงก์ไฟล์วิดีโอ .mp4 / .webm โดยตรง
                        </p>
                      </div>
                    )}

                    {videoSourceMode === 'LECTURE' && (
                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                        ระบบจะสร้างวิดีโอบรรยาย MRTC HD (พร้อมเสียงบรรยายภาษาไทย) จากเนื้อหา Transcript ที่กรอกด้านบนโดยอัตโนมัติ
                      </div>
                    )}
                  </div>

                  {/* Optional Lesson Thumbnail Image Upload */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      รูปภาพประกอบบทเรียน / ปกวิดีโอ (ไม่บังคับ — .jpg, .png, .webp สูงสุด 5 MB)
                    </label>
                    <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 hover:border-rtp-maroon bg-slate-50 cursor-pointer text-xs">
                      <span className="flex items-center gap-2 text-slate-700 truncate">
                        <ImageIcon className="w-4 h-4 text-rtp-maroon shrink-0" />
                        {selectedThumbFile
                          ? `เลือกรูปแล้ว: ${selectedThumbFile.name}`
                          : 'คลิกเพื่ออัปโหลดรูปปกประกอบบทเรียน'}
                      </span>
                      <span className="text-[11px] font-semibold text-rtp-maroon shrink-0">
                        เลือกรูป
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => setSelectedThumbFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      ความยาววิดีโอที่ต้องรับชม (วินาที)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={7200}
                      value={lessonForm.videoDurationSec}
                      onChange={(e) =>
                        setLessonForm({ ...lessonForm, videoDurationSec: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={savingLesson}
                      onClick={() => setAddLessonModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={savingLesson}
                      className="px-5 py-2 rounded-xl bg-rtp-maroon text-white font-semibold text-xs flex items-center gap-1.5 hover:bg-rtp-maroonDark disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      {savingLesson
                        ? 'กำลังบันทึกและอัปโหลด...'
                        : editingLessonId
                          ? 'บันทึกการแก้ไข'
                          : 'สร้างบทเรียนและอัปโหลดวิดีโอ'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB: CERTIFICATES (DB PAGINATED — Unified Table List Format) */}
      {tab === 'CERTIFICATES' && (
        <div className="space-y-5">
          {/* Top Toolbar Card */}
          <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-base text-[#131D42] dark:text-[#F1F4F9] flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#0083FF]" />
                  ทะเบียนเอกสารรับรองการเข้าร่วมข่าย ({certMeta.total} รายการ)
                </h2>
                <p className="text-xs text-[#5B6475] dark:text-[#A6B2D3] mt-0.5">
                  ค้นหา ตรวจสอบสถานะ ดาวน์โหลดไฟล์ PDF/CSV ทางการ เพิกถอน หรือคืนสิทธิ์ใบรับรอง
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const qs = new URLSearchParams({
                    ...(certStatus !== 'ALL' ? { status: certStatus } : {}),
                    ...(certSearch.trim() ? { search: certSearch.trim() } : {}),
                  });
                  apiDownloadFile(
                    `/admin/certificates/export?${qs.toString()}`,
                    `mrtc-certificates-${new Date().toISOString().slice(0, 10)}.csv`,
                  ).catch((err) =>
                    flashError(err instanceof Error ? err.message : 'ส่งออกไฟล์ CSV ไม่สำเร็จ'),
                  );
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
              >
                <Download className="w-4 h-4" /> ส่งออก CSV (Excel)
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D4D9E0]/60 dark:border-[#2E3D70]">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL', label: 'ทุกสถานะ' },
                  { key: 'ACTIVE', label: 'ใช้งานได้ (ACTIVE)' },
                  { key: 'REVOKED', label: 'เพิกถอนแล้ว (REVOKED)' },
                  { key: 'EXPIRED', label: 'หมดอายุ (EXPIRED)' },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setCertStatus(s.key);
                      setCertPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      certStatus === s.key
                        ? 'bg-[#131D42] text-white dark:bg-[#0083FF]'
                        : 'bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#5B6475] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={certSearch}
                  onChange={(e) => {
                    setCertSearch(e.target.value);
                    setCertPage(1);
                  }}
                  placeholder="ค้นหาเลขที่ใบรับรอง / ชื่อ / หน่วยงาน..."
                  className="pl-8 pr-3 py-2 rounded-xl border border-[#D4D9E0] dark:border-[#35477F] bg-white dark:bg-[#101736] text-xs w-64"
                />
              </div>
            </div>
          </div>

          {/* Certificates Table List Card */}
          <div className="bg-white dark:bg-[#162049] rounded-2xl border border-[#D4D9E0] dark:border-[#2E3D70] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-xs text-left">
                <thead className="bg-[#F5F7F9] dark:bg-[#101736] text-[#5B6475] dark:text-[#A6B2D3] border-b border-[#D4D9E0] dark:border-[#2E3D70]">
                  <tr>
                    <th className="py-3 px-4 w-14 text-center font-semibold">ลำดับ</th>
                    <th className="py-3 px-4 w-[20%] font-semibold">เลขที่ใบรับรอง</th>
                    <th className="py-3 px-4 w-[22%] font-semibold">ผู้ถือใบรับรอง</th>
                    <th className="py-3 px-3 font-semibold">สังกัด / หน่วยงาน</th>
                    <th className="py-3 px-3 w-20 text-center font-semibold">คะแนน</th>
                    <th className="py-3 px-3 w-28 text-center font-semibold">สถานะ</th>
                    <th className="py-3 px-4 w-44 text-right font-semibold">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4D9E0]/70 dark:divide-[#2E3D70]">
                  {certs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[#5B6475] dark:text-[#A6B2D3]">
                        ไม่พบใบรับรองที่ตรงกับเงื่อนไขการค้นหา
                      </td>
                    </tr>
                  ) : (
                    certs.map((c, idx) => (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                      >
                        <td className="py-3.5 px-4 text-center font-bold text-[#131D42] dark:text-[#F1F4F9] align-middle">
                          {(certMeta.page - 1) * certMeta.limit + idx + 1}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-[#731B2F] dark:text-[#66A3F0] align-middle whitespace-nowrap">
                          {c.certificateNo}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#131D42] dark:text-[#F1F4F9] align-middle">
                          {c.holderFullName}
                        </td>
                        <td className="py-3.5 px-3 text-[#5B6475] dark:text-[#A6B2D3] align-middle">
                          {c.holderOrganization}
                        </td>
                        <td className="py-3.5 px-3 text-center font-bold text-[#131D42] dark:text-[#F1F4F9] align-middle">
                          {c.scorePercent}%
                        </td>
                        <td className="py-3.5 px-3 text-center align-middle">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[11px] whitespace-nowrap ${
                              c.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : c.status === 'EXPIRED'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                            }`}
                          >
                            {c.status === 'ACTIVE' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <ShieldAlert className="w-3 h-3" />
                            )}
                            {c.status === 'ACTIVE'
                              ? 'ใช้งานได้'
                              : c.status === 'EXPIRED'
                                ? 'หมดอายุ'
                                : 'เพิกถอนแล้ว'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right align-middle">
                          <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                apiDownloadFile(
                                  `/certificates/${c.id}/pdf`,
                                  `${c.certificateNo}.pdf`,
                                ).catch((err) =>
                                  flashError(
                                    err instanceof Error ? err.message : 'ดาวน์โหลด PDF ไม่สำเร็จ',
                                  ),
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0083FF] hover:bg-[#006FD6] text-white font-semibold text-xs shadow-sm transition"
                            >
                              <Download className="w-3.5 h-3.5" /> PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleCertStatus(c)}
                              className={`px-3 py-1.5 rounded-xl font-semibold text-xs transition ${
                                c.status === 'ACTIVE'
                                  ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {c.status === 'ACTIVE' ? 'เพิกถอน' : 'คืนสิทธิ์'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-[#D4D9E0] dark:border-[#2E3D70] flex items-center justify-between text-xs text-[#5B6475] dark:text-[#A6B2D3]">
              <span>
                หน้า {certMeta.page} / {certMeta.totalPages} (ทั้งหมด {certMeta.total} รายการ)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={certMeta.page <= 1}
                  onClick={() => setCertPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> ก่อนหน้า
                </button>
                <button
                  type="button"
                  disabled={certMeta.page >= certMeta.totalPages}
                  onClick={() => setCertPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#D4D9E0] dark:border-[#2E3D70] disabled:opacity-40"
                >
                  ถัดไป <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ANNOUNCEMENTS */}
      {tab === 'ANNOUNCEMENTS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateAnnouncement}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 h-fit"
          >
            <h2 className="font-bold text-base text-rtp-navy flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-rtp-maroon" /> เพิ่มข่าวสาร / ประกาศใหม่
            </h2>
            <input
              type="text"
              required
              placeholder="หัวข้อประกาศ"
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <select
              value={annForm.category}
              onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="NEWS">NEWS (ข่าวประชาสัมพันธ์)</option>
              <option value="REGULATION">REGULATION (ระเบียบ/หลักเกณฑ์)</option>
              <option value="SCHEDULE">SCHEDULE (ตารางกำหนดการ)</option>
              <option value="SYSTEM">SYSTEM (ประกาศระบบ)</option>
            </select>
            <input
              type="text"
              required
              placeholder="สรุปสั้นๆ"
              value={annForm.summary}
              onChange={(e) => setAnnForm({ ...annForm, summary: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <textarea
              required
              rows={4}
              placeholder="เนื้อหาประกาศโดยละเอียด"
              value={annForm.content}
              onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={annForm.isPinned}
                onChange={(e) => setAnnForm({ ...annForm, isPinned: e.target.checked })}
                className="accent-rtp-maroon"
              />
              ปักหมุดไว้ด้านบนหน้าแรก
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rtp-maroon text-white font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> เผยแพร่ประกาศ
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="text-[11px] font-semibold text-rtp-maroon">
                    {a.category} {a.isPinned && '• ปักหมุด'}
                  </div>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">{a.title}</div>
                  <div className="text-xs text-slate-500 mt-1">{a.summary}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAnnouncement(a.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                  title="ลบประกาศ"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: QUESTIONS (DB PAGINATED) */}
      {tab === 'QUESTIONS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateQuestion}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 h-fit"
          >
            <h2 className="font-bold text-base text-rtp-navy">เพิ่มข้อสอบเข้าคลัง MRTC</h2>
            <select
              value={qForm.courseId}
              onChange={(e) => setQForm({ ...qForm, courseId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
            <textarea
              required
              rows={2}
              placeholder="คำถาม"
              value={qForm.questionText}
              onChange={(e) => setQForm({ ...qForm, questionText: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            {[0, 1, 2, 3].map((idx) => (
              <input
                key={idx}
                type="text"
                required
                placeholder={`ตัวเลือกที่ ${idx + 1}`}
                value={qForm[`opt${idx}` as 'opt0' | 'opt1' | 'opt2' | 'opt3']}
                onChange={(e) => setQForm({ ...qForm, [`opt${idx}`]: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            ))}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">คำตอบที่ถูกต้อง</label>
              <select
                value={qForm.correctIndex}
                onChange={(e) => setQForm({ ...qForm, correctIndex: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value={0}>ก. (ตัวเลือกที่ 1)</option>
                <option value={1}>ข. (ตัวเลือกที่ 2)</option>
                <option value={2}>ค. (ตัวเลือกที่ 3)</option>
                <option value={3}>ง. (ตัวเลือกที่ 4)</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="คำอธิบายเฉลย (ไม่บังคับ)"
              value={qForm.explanation}
              onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rtp-maroon text-white font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> บันทึกข้อสอบใหม่
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-2 justify-between items-center">
              <select
                value={qCourseFilter}
                onChange={(e) => {
                  setQCourseFilter(e.target.value);
                  setQPage(1);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value="ALL">ทุกหลักสูตร</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={qSearch}
                onChange={(e) => {
                  setQSearch(e.target.value);
                  setQPage(1);
                }}
                placeholder="ค้นหาคำถาม..."
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs w-56"
              />
            </div>

            {questions.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                ไม่พบข้อสอบที่ตรงกับเงื่อนไขการค้นหา
              </div>
            ) : (
              questions.map((q) => (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {q.course.code}
                    </span>
                    <div className="font-semibold text-sm text-slate-900">{q.questionText}</div>
                    <div className="text-xs text-emerald-700">
                      เฉลย: {q.options[q.correctIndex]}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                    title="ลบข้อสอบ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}

            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                หน้า {qMeta.page} / {qMeta.totalPages} (ทั้งหมด {qMeta.total} ข้อ)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={qMeta.page <= 1}
                  onClick={() => setQPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> ก่อนหน้า
                </button>
                <button
                  type="button"
                  disabled={qMeta.page >= qMeta.totalPages}
                  onClick={() => setQPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40"
                >
                  ถัดไป <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
