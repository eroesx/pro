import type { GradeLevel } from '../types';

export const PRIMARY_GRADES: readonly GradeLevel[] = [1, 2, 3, 4];

export const DEFAULT_CLASS_SECTIONS: readonly string[] = ['A', 'B', 'C', 'D'];

export const GRADES_WITH_CLASSES: ReadonlyArray<{
  grade: GradeLevel;
  label: { tr: string; en: string; de: string };
  classes: string[];
}> = PRIMARY_GRADES.map((grade) => ({
  grade,
  label: {
    tr: `${grade}. Sınıf`,
    en: `Grade ${grade}`,
    de: `${grade}. Klasse`,
  },
  classes: DEFAULT_CLASS_SECTIONS.map((sec) => `${grade}-${sec}`),
}));

/**
 * Automatically generated standard primary school classes (Grades 1 to 4, sections A–D).
 */
export const STANDARD_CLASS_OPTIONS: readonly string[] = GRADES_WITH_CLASSES.flatMap(
  (g) => g.classes
);

/**
 * Returns true if the normalized class name belongs to grades 1 through 4 (e.g. 1-A .. 4-Z).
 */
export function isAllowedClassName(raw: string): boolean {
  const normalized = normalizeClassName(raw);
  return /^[1-4]-[A-ZÇĞİÖŞÜ]{1,2}$/.test(normalized);
}

/**
 * Extracts GradeLevel (1-4) from a class name like "2-C". Defaults to 4.
 */
export function parseGradeFromClassName(className: string | undefined | null): GradeLevel {
  if (!className) return 4;
  const match = className.trim().match(/^([1-4])/);
  if (match) {
    const n = Number(match[1]);
    if (n === 1 || n === 2 || n === 3 || n === 4) return n;
  }
  return 4;
}

/**
 * Turkish-aware lowercase normalization for reliable surname matching and school deduplication.
 */
export function normalizeTurkish(value: string): string {
  return value
    .trim()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ');
}

/**
 * Generates a Firestore-safe ASCII slug ID for school documents (matches ^[a-zA-Z0-9_\-]+$).
 */
export function slugifySchoolId(schoolName: string): string {
  const ascii = schoolName
    .trim()
    .replace(/[İIı]/g, 'i')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Şş]/g, 's')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return ascii || 'genel-okul';
}

/**
 * Normalizes class input like "4a", "4/a", "4 a" into clean "4-A".
 */
export function normalizeClassName(raw: string): string {
  const cleaned = raw.trim().replace(/[\/_\s]+/g, '-').toUpperCase();
  const compact = cleaned.match(/^(\d+)([A-ZÇĞİÖŞÜ]+)$/);
  if (compact) return `${compact[1]}-${compact[2]}`;
  return cleaned.slice(0, 40);
}

/**
 * Splits a legacy single displayName into { firstName, lastName }.
 */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: 'Kullanıcı', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  const lastName = parts.pop() as string;
  return { firstName: parts.join(' '), lastName };
}
