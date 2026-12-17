/**
 * API Contracts for Polyglot Academy
 * This package contains request/response DTOs and API interfaces
 * shared between frontend applications and the backend API
 */

import type {
  User,
  UserProfile,
  Language,
  LearningFramework,
  ProficiencyLevel,
  Course,
  CourseCategory,
  CourseModule,
  Lesson,
  Vocabulary,
  GrammarPoint,
  Exercise,
  ExerciseQuestion,
  Enrollment,
  LessonProgress,
  ExerciseAttempt,
  AssessmentAttempt,
  Plan,
  Subscription,
  Order,
  Payment,
  PaginatedResponse,
  PaginationParams,
  SortParams,
  FilterParams,
  UserRole,
  CourseStatus,
  ExerciseType,
} from '@polyglot/shared-types';

// ============================================
// Authentication DTOs
// ============================================

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface RegisterResponse {
  user: Pick<User, 'id' | 'email' | 'roles' | 'isActive' | 'createdAt'>;
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  user: Pick<User, 'id' | 'email' | 'roles' | 'isActive' | 'lastLoginAt'>;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ============================================
// User DTOs
// ============================================

export interface UpdateProfileRequest {
  displayName?: string;
  avatarUrl?: string | null;
  preferredLanguage?: string;
  timezone?: string;
}

export interface UserProfileResponse extends UserProfile {}

export interface UserListParams extends PaginationParams, SortParams, FilterParams {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
}

export interface UserListResponse extends PaginatedResponse<UserProfileResponse> {}

// ============================================
// Language DTOs
// ============================================

export interface LanguageListParams extends PaginationParams, SortParams, FilterParams {
  isActive?: boolean;
}

export interface LanguageListResponse extends PaginatedResponse<Language> {}

export interface LanguageDetailResponse extends Language {
  frameworks: LearningFramework[];
}

export interface CreateLanguageRequest {
  code: string;
  name: string;
  nativeName: string;
  displayOrder?: number;
}

export interface UpdateLanguageRequest {
  name?: string;
  nativeName?: string;
  isActive?: boolean;
  displayOrder?: number;
}

// ============================================
// Learning Framework DTOs
// ============================================

export interface FrameworkListParams extends PaginationParams, SortParams, FilterParams {
  languageId?: string;
  isActive?: boolean;
}

export interface FrameworkListResponse extends PaginatedResponse<LearningFramework> {}

export interface FrameworkDetailResponse extends LearningFramework {
  levels: ProficiencyLevel[];
}

export interface CreateFrameworkRequest {
  languageId: string;
  name: string;
  version: string;
  description?: string;
}

export interface UpdateFrameworkRequest {
  name?: string;
  version?: string;
  description?: string | null;
  isActive?: boolean;
}

// ============================================
// Proficiency Level DTOs
// ============================================

export interface LevelListParams extends PaginationParams, SortParams, FilterParams {
  frameworkId?: string;
}

export interface LevelListResponse extends PaginatedResponse<ProficiencyLevel> {}

export interface CreateLevelRequest {
  frameworkId: string;
  code: string;
  name: string;
  description?: string;
  order: number;
  minScore?: number | null;
  maxScore?: number | null;
}

export interface UpdateLevelRequest {
  name?: string;
  description?: string | null;
  order?: number;
  minScore?: number | null;
  maxScore?: number | null;
}

// ============================================
// Course Category DTOs
// ============================================

export interface CategoryListParams extends PaginationParams, SortParams, FilterParams {
  languageId?: string;
  parentId?: string | null;
  isActive?: boolean;
}

export interface CategoryListResponse extends PaginatedResponse<CourseCategory> {}

export interface CategoryTreeResponse extends CourseCategory {
  children: CategoryTreeResponse[];
}

export interface CreateCategoryRequest {
  languageId: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string | null;
  displayOrder?: number;
}

export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
  description?: string | null;
  parentId?: string | null;
  displayOrder?: number;
  isActive?: boolean;
}

// ============================================
// Course DTOs
// ============================================

export interface CourseListParams extends PaginationParams, SortParams, FilterParams {
  languageId?: string;
  categoryId?: string;
  levelId?: string;
  status?: CourseStatus;
  isFree?: boolean;
  search?: string;
}

export interface CourseListResponse extends PaginatedResponse<Course> {}

export interface CourseDetailResponse extends Course {
  category: CourseCategory | null;
  level: ProficiencyLevel | null;
  modules: CourseModule[];
  enrollment: Enrollment | null;
  progressPercent: number;
}

export interface CreateCourseRequest {
  languageId: string;
  categoryId?: string | null;
  levelId?: string | null;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  thumbnailUrl?: string | null;
  isFree: boolean;
  priceVnd?: number | null;
  estimatedHours?: number | null;
  learningObjectives: string[];
  prerequisites: string[];
}

export interface UpdateCourseRequest {
  categoryId?: string | null;
  levelId?: string | null;
  title?: string;
  slug?: string;
  description?: string;
  shortDescription?: string | null;
  thumbnailUrl?: string | null;
  isFree?: boolean;
  priceVnd?: number | null;
  estimatedHours?: number | null;
  learningObjectives?: string[];
  prerequisites?: string[];
  status?: CourseStatus;
}

export interface PublishCourseRequest {
  version: number;
}

// ============================================
// Course Module DTOs
// ============================================

export interface ModuleListParams extends PaginationParams, SortParams, FilterParams {
  courseId: string;
  isPublished?: boolean;
}

export interface ModuleListResponse extends PaginatedResponse<CourseModule> {}

export interface CreateModuleRequest {
  courseId: string;
  title: string;
  description?: string;
  order: number;
}

export interface UpdateModuleRequest {
  title?: string;
  description?: string | null;
  order?: number;
  isPublished?: boolean;
}

export interface ReorderModulesRequest {
  moduleOrders: { id: string; order: number }[];
}

// ============================================
// Lesson DTOs
// ============================================

export interface LessonListParams extends PaginationParams, SortParams, FilterParams {
  moduleId: string;
  isPublished?: boolean;
}

export interface LessonListResponse extends PaginatedResponse<Lesson> {}

export interface LessonDetailResponse extends Lesson {
  vocabulary: Vocabulary[];
  grammarPoints: GrammarPoint[];
  exercises: Exercise[];
  previousLesson: Pick<Lesson, 'id' | 'title' | 'slug'> | null;
  nextLesson: Pick<Lesson, 'id' | 'title' | 'slug'> | null;
}

export interface CreateLessonRequest {
  moduleId: string;
  title: string;
  slug: string;
  content: string;
  contentType: 'markdown' | 'json';
  order: number;
  estimatedMinutes: number;
}

export interface UpdateLessonRequest {
  title?: string;
  slug?: string;
  content?: string;
  contentType?: 'markdown' | 'json';
  order?: number;
  estimatedMinutes?: number;
  isPublished?: boolean;
}

export interface PublishLessonRequest {
  version: number;
}

// ============================================
// Vocabulary DTOs
// ============================================

export interface VocabularyListParams extends PaginationParams, SortParams, FilterParams {
  languageId?: string;
  difficulty?: number;
  tags?: string[];
  search?: string;
}

export interface VocabularyListResponse extends PaginatedResponse<Vocabulary> {}

export interface CreateVocabularyRequest {
  languageId: string;
  term: string;
  pronunciation?: string;
  partOfSpeech?: string;
  definition: string;
  examples: string[];
  difficulty: number;
  tags: string[];
  translations: { languageCode: string; translation: string; notes?: string }[];
}

export interface UpdateVocabularyRequest {
  term?: string;
  pronunciation?: string | null;
  partOfSpeech?: string | null;
  definition?: string;
  examples?: string[];
  difficulty?: number;
  tags?: string[];
}

// ============================================
// Grammar DTOs
// ============================================

export interface GrammarListParams extends PaginationParams, SortParams, FilterParams {
  languageId?: string;
  levelId?: string;
  search?: string;
}

export interface GrammarListResponse extends PaginatedResponse<GrammarPoint> {}

export interface CreateGrammarRequest {
  languageId: string;
  levelId?: string | null;
  title: string;
  explanation: string;
  structure?: string;
  examples: string[];
  exceptions?: string;
  order: number;
}

export interface UpdateGrammarRequest {
  title?: string;
  explanation?: string;
  structure?: string | null;
  examples?: string[];
  exceptions?: string | null;
  order?: number;
}

// ============================================
// Exercise DTOs
// ============================================

export interface ExerciseListParams extends PaginationParams, SortParams, FilterParams {
  lessonId?: string;
  type?: ExerciseType;
  isPublished?: boolean;
}

export interface ExerciseListResponse extends PaginatedResponse<Exercise> {}

export interface ExerciseDetailResponse extends Exercise {
  questions: ExerciseQuestion[];
}

export interface CreateExerciseRequest {
  lessonId?: string | null;
  type: ExerciseType;
  title: string;
  instructions: string;
  content: Record<string, unknown>;
  maxScore: number;
  timeLimitSeconds?: number | null;
  order: number;
  questions: CreateExerciseQuestionRequest[];
}

export interface CreateExerciseQuestionRequest {
  question: string;
  questionType: ExerciseType;
  options?: Record<string, unknown> | null;
  correctAnswer: Record<string, unknown>;
  explanation?: string;
  points: number;
  order: number;
}

export interface UpdateExerciseRequest {
  title?: string;
  instructions?: string;
  content?: Record<string, unknown>;
  maxScore?: number;
  timeLimitSeconds?: number | null;
  order?: number;
  isPublished?: boolean;
}

// ============================================
// Enrollment DTOs
// ============================================

export interface EnrollmentListParams extends PaginationParams, SortParams, FilterParams {
  userId?: string;
  courseId?: string;
  status?: Enrollment['status'];
}

export interface EnrollmentListResponse extends PaginatedResponse<Enrollment> {}

export interface EnrollRequest {
  courseId: string;
}

export interface EnrollmentResponse extends Enrollment {
  course: Pick<Course, 'id' | 'title' | 'slug' | 'thumbnailUrl'>;
}

// ============================================
// Learning Progress DTOs
// ============================================

export interface LessonProgressResponse extends LessonProgress {
  lesson: Pick<Lesson, 'id' | 'title' | 'slug' | 'order'>;
}

export interface CompleteLessonRequest {
  lessonId: string;
  timeSpentSeconds: number;
}

export interface ExerciseAttemptRequest {
  exerciseId: string;
  questionId?: string | null;
  submittedAnswer: Record<string, unknown>;
  timeSpentSeconds: number;
}

export interface ExerciseAttemptResponse extends ExerciseAttempt {
  correctAnswer: Record<string, unknown>;
  explanation: string | null;
}

export interface AssessmentSubmitRequest {
  courseId: string;
  answers: { questionId: string; answer: Record<string, unknown> }[];
  timeSpentSeconds: number;
}

export interface AssessmentResultResponse extends AssessmentAttempt {
  questionResults: {
    questionId: string;
    isCorrect: boolean;
    score: number;
    explanation: string | null;
  }[];
}

// ============================================
// AI DTOs
// ============================================

export interface AIChatRequest {
  message: string;
  context?: {
    courseId?: string;
    lessonId?: string;
    exerciseId?: string;
    vocabularyId?: string;
    grammarPointId?: string;
  };
  conversationHistory?: { role: 'user' | 'assistant'; content: string }[];
}

export interface AIChatResponse {
  response: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  model: string;
}

export interface AIExplainRequest {
  type: 'grammar' | 'vocabulary' | 'exercise';
  targetId: string;
  question?: string;
}

export interface AIExplainResponse {
  explanation: string;
  examples: string[];
  relatedTopics: string[];
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

export interface AIPracticeRequest {
  type: 'conversation' | 'writing' | 'listening';
  levelId: string;
  topic?: string;
  difficulty?: number;
}

export interface AIPracticeResponse {
  content: Record<string, unknown>;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

export interface AIQuotaResponse {
  used: number;
  limit: number | null;
  resetAt: Date;
  plan: string;
}

// ============================================
// Billing DTOs
// ============================================

export interface PlanListParams extends PaginationParams, SortParams, FilterParams {
  isActive?: boolean;
}

export interface PlanListResponse extends PaginatedResponse<Plan> {}

export interface PlanDetailResponse extends Plan {}

export interface SubscriptionResponse extends Subscription {
  plan: Plan;
}

export interface CreateOrderRequest {
  planId: string;
  returnUrl: string;
}

export interface CreateOrderResponse {
  order: Order;
  paymentUrl: string;
}

export interface PaymentCallbackRequest {
  vnp_Amount: string;
  vnp_BankCode: string;
  vnp_BankTranNo: string;
  vnp_CardType: string;
  vnp_OrderInfo: string;
  vnp_PayDate: string;
  vnp_ResponseCode: string;
  vnp_TmnCode: string;
  vnp_TransactionNo: string;
  vnp_TransactionStatus: string;
  vnp_TxnRef: string;
  vnp_SecureHash: string;
}

export interface PaymentHistoryParams extends PaginationParams, SortParams, FilterParams {
  userId?: string;
  status?: Payment['status'];
}

export interface PaymentHistoryResponse extends PaginatedResponse<Payment> {}

// ============================================
// Admin DTOs
// ============================================

export interface DashboardStatsResponse {
  totalUsers: number;
  activeUsers: number;
  totalCourses: number;
  publishedCourses: number;
  totalEnrollments: number;
  activeSubscriptions: number;
  monthlyRevenueVnd: number;
  aiUsageThisMonth: number;
}

export interface AuditLogParams extends PaginationParams, SortParams, FilterParams {
  userId?: string;
  action?: string;
  resourceType?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface AuditLogResponse extends PaginatedResponse<{
  id: string;
  userId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}> {}

// ============================================
// Health Check
// ============================================

export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'down';
  timestamp: string;
  version: string;
  services: {
    database: 'ok' | 'down';
    redis: 'ok' | 'down';
    aiService: 'ok' | 'down' | 'unconfigured';
  };
}
