export type Language = 'tr' | 'en' | 'de';

export type GradeLevel = 1 | 2 | 3 | 4;

export type SubjectId = 'math' | 'science' | 'turkish' | 'social' | 'english';

export type NavTab = 'learn' | 'progress' | 'character' | 'teacher' | 'parent' | 'admin';

export type UserRole = 'student' | 'teacher' | 'parent' | 'admin';

export type TeacherCharacterId = 'female' | 'male' | 'none';

export type RoleBadgeColor = 'emerald' | 'cobalt' | 'amber' | 'rose' | 'violet';

export interface RolePermissions {
  canTakeQuizzes: boolean;
  canCustomizeCharacter: boolean;
  canAssignHomework: boolean;
  canCreateLiveTopics: boolean;
  canViewParentReports: boolean;
  canManageUsers: boolean;
  canEditRoles: boolean;
}

export interface RoleDefinition {
  id: UserRole;
  label: LocalizedText;
  description: LocalizedText;
  allowedTabs: NavTab[];
  permissions: RolePermissions;
  badgeColor: RoleBadgeColor;
  updatedAt?: string;
  updatedBy?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  lastNameNormalized: string;
  displayName: string;
  role: UserRole;
  status: 'active' | 'disabled';
  studentCharacter: CompanionBase;
  teacherCharacter: TeacherCharacterId;
  schoolId: string;
  schoolName: string;
  className: string;
  linkedStudentIds: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SchoolRecord {
  id: string;
  name: string;
  classes: string[];
  active: boolean;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentDirectoryEntry {
  uid: string;
  firstName: string;
  lastName: string;
  lastNameNormalized: string;
  displayName: string;
  schoolId: string;
  schoolName: string;
  className: string;
  studentCharacter: CompanionBase;
  status: 'active' | 'disabled';
  updatedAt?: string;
}

export type NotificationMode = 'sound_and_visual' | 'visual_only' | 'browser_push' | 'silent';

export type CompanionMood = 'happy' | 'thoughtful' | 'motivating';

export interface LocalizedText {
  tr: string;
  en: string;
  de: string;
}

export interface LessonCard {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  example: LocalizedText;
  tip: LocalizedText;
}

export interface QuizQuestion {
  id: string;
  prompt: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface PathNode {
  id: string;
  subjectId: SubjectId;
  gradeLevel?: GradeLevel;
  unitNumber: number;
  type: 'lesson' | 'practice' | 'review' | 'boss';
  isLiveTopic?: boolean;
  updatedAt?: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  xpReward: number;
  gemReward: number;
  estimatedMinutes: number;
  lessonCards: LessonCard[];
  questions: QuizQuestion[];
}

export interface LibraryTopicRecord extends PathNode {
  gradeLevel: GradeLevel;
  status: 'published' | 'draft';
  source: 'manual' | 'ai' | 'builtin';
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubjectInfo {
  id: SubjectId;
  name: LocalizedText;
  description: LocalizedText;
  accentHex: string;
  surfaceBg: string;
  borderClass: string;
  textClass: string;
}

export interface NodeProgress {
  completed: boolean;
  stars: number; // 0 to 3
  bestScore: number; // percentage 0-100
  attempts: number;
  lastAttemptAt?: string;
}

export interface BadgeDef {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  criteria: LocalizedText;
  iconName: 'trophy' | 'flame' | 'star' | 'compass' | 'book' | 'zap' | 'shield' | 'award';
  xpBonus: number;
}

export type CompanionBase =
  | 'cat'
  | 'dog'
  | 'horse'
  | 'cow'
  | 'sheep'
  | 'lion'
  | 'elephant'
  | 'giraffe'
  | 'bear'
  | 'wolf'
  | 'fox'
  | 'rabbit'
  | 'eagle'
  | 'penguin'
  | 'turtle';

export type AccessoryId =
  | 'none'
  | 'glasses'
  | 'grad_cap'
  | 'explorer_hat'
  | 'headphones'
  | 'cape';

export type CostumeId =
  | 'none'
  | 'astronaut'
  | 'scientist'
  | 'superhero'
  | 'wizard'
  | 'athlete';

export type ThemeColorId = 'emerald' | 'cobalt' | 'amber' | 'rose';

export interface ShopItem {
  id: string;
  category: 'base' | 'accessory' | 'costume' | 'theme';
  value: string;
  name: LocalizedText;
  cost: number;
}

export interface CharacterConfig {
  base: CompanionBase;
  accessory: AccessoryId;
  costume: CostumeId;
  theme: ThemeColorId;
  nickname: string;
  unlockedIds: string[];
}

export interface CompanionChatMessage {
  id: string;
  role: 'user' | 'companion';
  text: string;
  timestamp: string;
}

export interface HomeworkAssignment {
  id: string;
  title: string;
  subjectId: SubjectId;
  nodeId: string;
  dueDate: string;
  targetStudentId: 'all' | string;
  minScore: number;
  completedByStudent: boolean;
  studentScore?: number;
  createdAt: string;
}

export interface ClassStudent {
  id: string;
  name: string;
  xp: number;
  weeklyXp?: number;
  weeklyGoalReachedAt?: string;
  streak: number;
  completedNodes: number;
  avgAccuracy: number;
  weakTopic: LocalizedText;
  lastActive: string;
}

export interface ParentNotification {
  id: string;
  type: 'quiz_complete' | 'badge_earned' | 'low_score' | 'break_taken' | 'homework_done';
  title: LocalizedText;
  message: LocalizedText;
  timestamp: string;
  read: boolean;
  score?: number;
}

export interface ParentSettings {
  instantQuizAlerts: boolean;
  lowScoreAlerts: boolean;
  breakReminders: boolean;
  browserPushEnabled: boolean;
}

export interface TimerSettings {
  studyMinutes: number;
  breakMinutes: number;
  quizMinutesPerTest: number;
  timedQuizEnabled: boolean;
  notificationMode: NotificationMode;
}

export interface WeeklyDayStat {
  dayKey: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  xp: number;
  minutes: number;
  accuracy: number;
}

export interface QuizAttemptLog {
  id: string;
  nodeId: string;
  subjectId: SubjectId;
  score: number;
  xpEarned: number;
  gemsEarned: number;
  durationSeconds: number;
  timestamp: string;
  synced: boolean;
}

export interface AppState {
  language: Language;
  activeTab: NavTab;
  selectedSubject: SubjectId;
  studentName: string;
  className: string;
  xp: number;
  gems: number;
  streak: number;
  comboBest: number;
  nodeProgress: Record<string, NodeProgress>;
  unlockedBadges: string[];
  character: CharacterConfig;
  homework: HomeworkAssignment[];
  classRoster: ClassStudent[];
  parentNotifications: ParentNotification[];
  parentSettings: ParentSettings;
  parentEncouragement: { message: string; bonusStars: number; from: string } | null;
  timerSettings: TimerSettings;
  weeklyStats: WeeklyDayStat[];
  attemptLogs: QuizAttemptLog[];
  offlineSimulated: boolean;
  offlinePackCachedAt: string;
  customNodes: PathNode[];
  lastCurriculumSyncAt: string;
  mistakeQuestionIds: string[];
  solvedCuriosityIds: string[];
  answeredPopupIds: string[];
  classGoalTarget: number;
  weeklyXpGoal: number;
  weeklyGoalReachedAt?: string | null;
  curiosityPopupsEnabled?: boolean;
  adminCuriosityPopupsEnabled?: boolean;
}
