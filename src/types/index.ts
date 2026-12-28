export interface UserProfile {
  id: string;
  citizenId: string;
  username: string;
  prefix: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string | null;
  organization: string;
  agencyType: 'POLICE' | 'GOVERNMENT' | 'PRIVATE' | 'VOLUNTEER' | string;
  role: 'TRAINEE' | 'OFFICER' | 'ADMIN' | string;
  authMethod: 'STANDARD' | 'THAID' | string;
  phoneVerified: boolean;
  pdpaAcceptedAt: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export interface PortalStats {
  totalUsers: number;
  totalCourses: number;
  totalCertificates: number;
  passedExams: number;
}

export interface Announcement {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'NEWS' | 'SCHEDULE' | 'REGULATION' | 'SYSTEM' | string;
  isPinned: boolean;
  publishedAt: string;
}

export interface KnowledgeArticle {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  category: 'MANUAL' | 'LAW' | 'TECHNICAL' | 'FAQ' | string;
  sortOrder: number;
  createdAt: string;
}

export interface CourseProgress {
  completedLessons: number;
  totalLessons: number;
  percent: number;
  eligibleForExam: boolean;
  certificate?: { id: string; certificateNo: string } | null;
}

export interface CourseSummary {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnailUrl?: string | null;
  category: string;
  durationMinutes: number;
  passingScore: number;
  examQuestionCount: number;
  examDurationMin: number;
  lessonCount: number;
  questionPoolCount: number;
  progress: CourseProgress | null;
}

export interface LessonItem {
  id: string;
  courseId: string;
  title: string;
  summary: string;
  content: string;
  thumbnailUrl?: string | null;
  videoUrl?: string | null;
  videoDurationSec: number;
  watchedSeconds: number;
  durationMinutes: number;
  sortOrder: number;
  completed: boolean;
}

export interface CourseDetail extends Omit<CourseSummary, 'lessonCount'> {
  lessons: LessonItem[];
  latestAttempts: Array<{
    id: string;
    scorePercent: number;
    passed: boolean;
    submittedAt: string | null;
  }>;
  certificate: { id: string; certificateNo: string; issuedAt: string } | null;
}

export interface ExamStartResponse {
  attemptId: string;
  courseId: string;
  courseTitle: string;
  passingScore: number;
  durationMinutes: number;
  remainingSeconds?: number;
  resumed?: boolean;
  savedAnswers?: Record<string, number>;
  startedAt: string;
  attemptPolicy?: {
    dailyAttemptsUsed: number;
    maxDailyAttempts: number;
    cooldownMinutes: number;
  };
  questions: Array<{
    index: number;
    id: string;
    questionText: string;
    options: string[];
  }>;
}

export interface CertificateRecord {
  id: string;
  certificateNo: string;
  verificationHash: string;
  holderFullName: string;
  holderCitizenIdMask: string;
  holderOrganization: string;
  networkName: string;
  scorePercent: number;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' | string;
  revokedReason?: string | null;
  issuedBy: string;
  issuedAt: string;
  expiresAt: string;
  daysUntilExpiry?: number;
  renewalStatus?: 'VALID' | 'EXPIRING_SOON' | 'EXPIRED' | 'REVOKED';
  verifyUrl?: string;
  course?: {
    id?: string;
    code: string;
    title: string;
    subtitle?: string;
  };
}

export interface ExamSubmitResponse {
  attemptId: string;
  courseId: string;
  courseTitle: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  passingScore: number;
  passed: boolean;
  submittedAt: string;
  cooldownMinutes?: number;
  nextRetryAt?: string | null;
  certificate: CertificateRecord | null;
  review: Array<{
    index: number;
    questionId: string;
    questionText: string;
    options: string[];
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string | null;
  }>;
}

export interface ExamAttemptHistoryItem {
  id: string;
  courseId: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  passed: boolean;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  course?: {
    id: string;
    code: string;
    title: string;
    passingScore: number;
  };
}

export interface PublicVerifyResponse {
  valid: boolean;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'NOT_FOUND' | string;
  message: string;
  certificate?: {
    certificateNo: string;
    verificationHash: string;
    holderFullName: string;
    holderCitizenIdMask: string;
    holderOrganization: string;
    networkName: string;
    courseCode: string;
    courseTitle: string;
    scorePercent: number;
    issuedBy: string;
    issuedAt: string;
    expiresAt: string;
    status: string;
  };
}
