/**
 * Shared types for Polyglot Academy
 * This package contains type definitions shared across all applications
 */

// Base entity types
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SoftDeletableEntity extends BaseEntity {
  deletedAt: Date | null;
}

// User types
export type UserRole = 'STUDENT' | 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'ADMIN' | 'SUPER_ADMIN';

export interface User extends BaseEntity {
  email: string;
  passwordHash: string;
  roles: UserRole[];
  isActive: boolean;
  lastLoginAt: Date | null;
}

export interface UserProfile extends BaseEntity {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  preferredLanguage: string;
  timezone: string;
}

// Language types
export interface Language extends BaseEntity {
  code: string; // ISO 639-1 or ISO 639-3
  name: string;
  nativeName: string;
  isActive: boolean;
  displayOrder: number;
}

export interface LearningFramework extends BaseEntity {
  languageId: string;
  name: string;
  version: string;
  description: string | null;
  isActive: boolean;
}

export interface ProficiencyLevel extends BaseEntity {
  frameworkId: string;
  code: string; // e.g., 'A1', 'N5', 'HSK1'
  name: string;
  description: string | null;
  order: number;
  minScore: number | null;
  maxScore: number | null;
}

// Course types
export type CourseStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export interface CourseCategory extends BaseEntity {
  languageId: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface Course extends BaseEntity {
  languageId: string;
  categoryId: string | null;
  levelId: string | null;
  title: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  status: CourseStatus;
  isFree: boolean;
  priceVnd: number | null;
  estimatedHours: number | null;
  learningObjectives: string[];
  prerequisites: string[];
  publishedAt: Date | null;
  version: number;
}

export interface CourseModule extends BaseEntity {
  courseId: string;
  title: string;
  description: string | null;
  order: number;
  isPublished: boolean;
}

export interface Lesson extends BaseEntity {
  moduleId: string;
  title: string;
  slug: string;
  content: string; // JSON or markdown
  contentType: 'markdown' | 'json';
  order: number;
  estimatedMinutes: number;
  isPublished: boolean;
  version: number;
}

// Learning content types
export interface Vocabulary extends BaseEntity {
  languageId: string;
  term: string;
  pronunciation: string | null;
  partOfSpeech: string | null;
  definition: string;
  examples: string[];
  difficulty: number; // 1-5
  tags: string[];
}

export interface VocabularyTranslation extends BaseEntity {
  vocabularyId: string;
  languageCode: string;
  translation: string;
  notes: string | null;
}

export interface GrammarPoint extends BaseEntity {
  languageId: string;
  levelId: string | null;
  title: string;
  explanation: string;
  structure: string | null;
  examples: string[];
  exceptions: string | null;
  order: number;
}

// Exercise types
export type ExerciseType =
  | 'MULTIPLE_CHOICE'
  | 'FILL_IN_BLANK'
  | 'MATCHING'
  | 'ORDERING'
  | 'TRUE_FALSE'
  | 'SHORT_ANSWER'
  | 'LISTENING'
  | 'SPEAKING'
  | 'WRITING';

export interface Exercise extends BaseEntity {
  lessonId: string | null;
  type: ExerciseType;
  title: string;
  instructions: string;
  content: Record<string, unknown>; // Flexible content based on type
  maxScore: number;
  timeLimitSeconds: number | null;
  order: number;
  isPublished: boolean;
}

export interface ExerciseQuestion extends BaseEntity {
  exerciseId: string;
  question: string;
  questionType: ExerciseType;
  options: Record<string, unknown> | null; // For multiple choice, matching, etc.
  correctAnswer: Record<string, unknown>;
  explanation: string | null;
  points: number;
  order: number;
}

// Learning records
export interface Enrollment extends BaseEntity {
  userId: string;
  courseId: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'EXPIRED';
  enrolledAt: Date;
  completedAt: Date | null;
  progressPercent: number;
}

export interface LessonProgress extends BaseEntity {
  enrollmentId: string;
  lessonId: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  startedAt: Date | null;
  completedAt: Date | null;
  timeSpentSeconds: number;
}

export interface ExerciseAttempt extends BaseEntity {
  userId: string;
  exerciseId: string;
  questionId: string | null;
  submittedAnswer: Record<string, unknown>;
  isCorrect: boolean | null; // null for pending grading
  score: number;
  timeSpentSeconds: number;
  attemptNumber: number;
}

export interface AssessmentAttempt extends BaseEntity {
  userId: string;
  courseId: string;
  totalScore: number;
  maxScore: number;
  passed: boolean;
  startedAt: Date;
  submittedAt: Date;
  timeSpentSeconds: number;
}

// AI types
export interface AIProvider extends BaseEntity {
  name: string;
  displayName: string;
  apiEndpoint: string;
  isActive: boolean;
  supportedModels: string[];
  config: Record<string, unknown>;
}

export interface AIPromptVersion extends BaseEntity {
  providerId: string;
  name: string;
  version: string;
  systemPrompt: string;
  userPromptTemplate: string;
  parameters: Record<string, unknown>;
  isActive: boolean;
}

export interface AIUsageRecord extends BaseEntity {
  userId: string;
  providerId: string;
  promptVersionId: string | null;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  requestType: string;
  status: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
  errorMessage: string | null;
  latencyMs: number;
}

// Billing types
export interface Plan extends BaseEntity {
  name: string;
  slug: string;
  description: string | null;
  priceVnd: number;
  billingPeriod: 'MONTHLY' | 'YEARLY' | 'LIFETIME';
  features: string[];
  aiQuotaMonthly: number | null;
  isActive: boolean;
  displayOrder: number;
}

export interface Subscription extends BaseEntity {
  userId: string;
  planId: string;
  status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED' | 'PAST_DUE' | 'TRIAL';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  trialEnd: Date | null;
}

export interface Order extends BaseEntity {
  userId: string;
  planId: string;
  amountVnd: number;
  currency: 'VND';
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
  vnpayTxnRef: string | null;
  vnpayOrderInfo: string | null;
  paidAt: Date | null;
}

export interface Payment extends BaseEntity {
  orderId: string;
  vnpayTransactionId: string | null;
  amountVnd: number;
  currency: 'VND';
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  vnpayResponseCode: string | null;
  vnpayBankCode: string | null;
  paidAt: Date | null;
  rawResponse: Record<string, unknown> | null;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  meta: ResponseMeta | null;
}

export interface ApiError {
  code: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ResponseMeta {
  timestamp: string;
  requestId: string;
  version: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Query types
export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface SortParams {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export interface FilterParams {
  [key: string]: unknown;
}
