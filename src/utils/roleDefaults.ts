import type {
  RoleBadgeColor,
  RoleDefinition,
  RolePermissions,
  TeacherCharacterId,
  UserRole,
} from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'gokhan.eroglu@gmail.com';

export const ALL_ROLES: readonly UserRole[] = ['student', 'teacher', 'parent', 'admin'];

export const SIGNUP_ROLES: readonly Exclude<UserRole, 'admin'>[] = [
  'student',
  'teacher',
  'parent',
];

export const TEACHER_CHARACTERS: ReadonlyArray<{
  id: Exclude<TeacherCharacterId, 'none'>;
  sprite: string;
  label: { tr: string; en: string; de: string };
}> = [
  {
    id: 'female',
    sprite: '/assets/characters/teacher_female.webp',
    label: { tr: 'Kadın Öğretmen', en: 'Female Teacher', de: 'Lehrerin' },
  },
  {
    id: 'male',
    sprite: '/assets/characters/teacher_male.webp',
    label: { tr: 'Erkek Öğretmen', en: 'Male Teacher', de: 'Lehrer' },
  },
];

export function getTeacherSprite(char: TeacherCharacterId | undefined): string {
  if (char === 'male') return '/assets/characters/teacher_male.webp';
  return '/assets/characters/teacher_female.webp';
}

export const PERMISSION_KEYS: ReadonlyArray<{
  key: keyof RolePermissions;
  label: { tr: string; en: string; de: string };
}> = [
  {
    key: 'canTakeQuizzes',
    label: { tr: 'Ders & Test Çözme', en: 'Lessons & Quizzes', de: 'Lektionen & Quiz' },
  },
  {
    key: 'canCustomizeCharacter',
    label: { tr: 'Karakter Özelleştirme', en: 'Customize Character', de: 'Figur anpassen' },
  },
  {
    key: 'canAssignHomework',
    label: { tr: 'Ödev Atama & Takip', en: 'Assign Homework', de: 'Hausaufgaben geben' },
  },
  {
    key: 'canCreateLiveTopics',
    label: { tr: 'Canlı Konu Üretme', en: 'Generate Live Topics', de: 'Live-Themen erstellen' },
  },
  {
    key: 'canViewParentReports',
    label: { tr: 'Veli Raporu & Bildirim', en: 'Parent Reports', de: 'Elternberichte' },
  },
  {
    key: 'canManageUsers',
    label: { tr: 'Kullanıcı Yönetimi', en: 'Manage Users', de: 'Nutzer verwalten' },
  },
  {
    key: 'canEditRoles',
    label: { tr: 'Rol Düzenleme', en: 'Edit Roles', de: 'Rollen bearbeiten' },
  },
];

export const ROLE_BADGE_STYLES: Record<
  RoleBadgeColor,
  { bg: string; text: string; border: string; dot: string }
> = {
  emerald: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  cobalt: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  rose: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  violet: {
    bg: 'bg-violet-50',
    text: 'text-violet-800',
    border: 'border-violet-200',
    dot: 'bg-violet-500',
  },
};

export const DEFAULT_ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  student: {
    id: 'student',
    label: { tr: 'Öğrenci', en: 'Student', de: 'Schüler' },
    description: {
      tr: 'Derslere katılır, test çözer, rozet kazanır ve seçtiği hayvan karakterini özelleştirir.',
      en: 'Joins lessons, solves quizzes, earns badges, and customizes their animal companion.',
      de: 'Nimmt an Lektionen teil, löst Quizze, sammelt Abzeichen und gestaltet seine Figur.',
    },
    allowedTabs: ['learn', 'progress', 'character'],
    permissions: {
      canTakeQuizzes: true,
      canCustomizeCharacter: true,
      canAssignHomework: false,
      canCreateLiveTopics: false,
      canViewParentReports: false,
      canManageUsers: false,
      canEditRoles: false,
    },
    badgeColor: 'emerald',
  },
  teacher: {
    id: 'teacher',
    label: { tr: 'Öğretmen', en: 'Teacher', de: 'Lehrkraft' },
    description: {
      tr: 'Ödev oluşturur, sınıf ilerlemesini izler, canlı konu ekler ve kadın/erkek öğretmen karakterini kullanır.',
      en: 'Assigns homework, monitors class progress, adds live topics, and uses a teacher avatar.',
      de: 'Vergibt Hausaufgaben, verfolgt den Klassenfortschritt und nutzt eine Lehrer-Figur.',
    },
    allowedTabs: ['teacher', 'learn', 'progress'],
    permissions: {
      canTakeQuizzes: true,
      canCustomizeCharacter: false,
      canAssignHomework: true,
      canCreateLiveTopics: true,
      canViewParentReports: false,
      canManageUsers: false,
      canEditRoles: false,
    },
    badgeColor: 'cobalt',
  },
  parent: {
    id: 'parent',
    label: { tr: 'Veli', en: 'Parent', de: 'Elternteil' },
    description: {
      tr: 'Öğrencinin haftalık gelişimini, test sonuçlarını, seri durumunu ve bildirimlerini takip eder.',
      en: 'Follows weekly student progress, quiz scores, streak status, and notifications.',
      de: 'Verfolgt wöchentlichen Fortschritt, Testergebnisse, Serien und Benachrichtigungen.',
    },
    allowedTabs: ['parent', 'progress'],
    permissions: {
      canTakeQuizzes: false,
      canCustomizeCharacter: false,
      canAssignHomework: false,
      canCreateLiveTopics: false,
      canViewParentReports: true,
      canManageUsers: false,
      canEditRoles: false,
    },
    badgeColor: 'amber',
  },
  admin: {
    id: 'admin',
    label: { tr: 'Yönetici (Admin)', en: 'Administrator', de: 'Administrator' },
    description: {
      tr: 'Tüm kullanıcıları yönetir, rol yetkilerini ve içeriklerini düzenler, tüm modüllere erişir.',
      en: 'Manages all users, edits role permissions and content, and accesses all modules.',
      de: 'Verwaltet alle Nutzer, bearbeitet Rollenrechte und hat Zugriff auf alle Bereiche.',
    },
    allowedTabs: ['admin', 'teacher', 'parent', 'learn', 'progress', 'character'],
    permissions: {
      canTakeQuizzes: true,
      canCustomizeCharacter: true,
      canAssignHomework: true,
      canCreateLiveTopics: true,
      canViewParentReports: true,
      canManageUsers: true,
      canEditRoles: true,
    },
    badgeColor: 'violet',
  },
};
