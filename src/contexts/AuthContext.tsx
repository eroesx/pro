import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CompanionBase,
  RoleDefinition,
  SchoolRecord,
  StudentDirectoryEntry,
  TeacherCharacterId,
  UserProfile,
  UserRole,
} from '../types';
import { normalizeCompanionBase } from '../utils/characterAssets';
import {
  ALL_ROLES,
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_ROLE_DEFINITIONS,
} from '../utils/roleDefaults';
import {
  normalizeClassName,
  normalizeTurkish,
  slugifySchoolId,
  splitFullName,
} from '../utils/schoolDirectory';

export interface SignUpPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Exclude<UserRole, 'admin'>;
  schoolName: string;
  schoolId?: string;
  className: string;
  studentCharacter: CompanionBase;
  teacherCharacter: TeacherCharacterId;
}

export interface OnboardingPayload {
  firstName: string;
  lastName: string;
  role: Exclude<UserRole, 'admin'>;
  schoolName: string;
  schoolId?: string;
  className: string;
  studentCharacter: CompanionBase;
  teacherCharacter: TeacherCharacterId;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  schools: SchoolRecord[];
  matchedStudents: StudentDirectoryEntry[];
  roleDefinitions: Record<UserRole, RoleDefinition>;
  currentRoleDef: RoleDefinition;
  isAdmin: boolean;
  authReady: boolean;
  profileLoading: boolean;
  needsOnboarding: boolean;
  refreshSchools: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (payload: SignUpPayload) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  completeOnboarding: (payload: OnboardingPayload) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  updateOwnCharacter: (patch: {
    studentCharacter?: CompanionBase;
    teacherCharacter?: TeacherCharacterId;
    firstName?: string;
    lastName?: string;
    schoolName?: string;
    schoolId?: string;
    className?: string;
  }) => Promise<void>;
  syncParentStudentMatches: () => Promise<StudentDirectoryEntry[]>;
  refreshProfile: () => Promise<void>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isBootstrapAdminUser(u: User | null): boolean {
  if (!u) return false;
  return u.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && u.emailVerified === true;
}

export function formatFirebaseAuthError(error: unknown, lang: 'tr' | 'en' | 'de' = 'tr'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    if (lang === 'en') return 'Incorrect email or password. Please check and try again.';
    if (lang === 'de') return 'E-Mail oder Passwort ist falsch. Bitte prüfe deine Angaben.';
    return 'E-posta veya parola hatalı. Bilgilerinizi kontrol edip tekrar deneyin.';
  }
  if (code === 'auth/email-already-in-use') {
    if (lang === 'en')
      return 'This email address is already registered. Try signing in or resetting your password.';
    if (lang === 'de') return 'Diese E-Mail-Adresse ist bereits registriert.';
    return 'Bu e-posta adresi zaten kayıtlı. Giriş yapabilir veya parola sıfırlayabilirsiniz.';
  }
  if (code === 'auth/weak-password') {
    if (lang === 'en') return 'Password must be at least 6 characters long.';
    if (lang === 'de') return 'Das Passwort muss mindestens 6 Zeichen lang sein.';
    return 'Parola en az 6 karakter olmalıdır.';
  }
  if (code === 'auth/invalid-email') {
    if (lang === 'en') return 'Please enter a valid email address.';
    if (lang === 'de') return 'Bitte gib eine gültige E-Mail-Adresse ein.';
    return 'Lütfen geçerli bir e-posta adresi girin.';
  }
  if (code === 'auth/operation-not-allowed') {
    if (lang === 'en')
      return 'Email/Password sign-in is not enabled yet. Enable it in Firebase Console > Authentication > Sign-in method, or use Google Sign-In.';
    if (lang === 'de')
      return 'E-Mail/Passwort-Anmeldung ist noch nicht aktiviert. Bitte in der Firebase-Konsole aktivieren oder mit Google anmelden.';
    return 'E-posta/Parola girişi henüz etkin değil. Firebase Console > Authentication > Sign-in method bölümünden "Email/Password" sağlayıcısını açabilir veya şimdilik Google ile giriş yapabilirsiniz.';
  }
  if (code === 'auth/too-many-requests') {
    if (lang === 'en') return 'Too many attempts. Please wait a moment and try again.';
    if (lang === 'de') return 'Zu viele Versuche. Bitte warte kurz.';
    return 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.';
  }
  if (code === 'auth/popup-closed-by-user') {
    if (lang === 'en') return 'Sign-in popup was closed.';
    if (lang === 'de') return 'Das Anmeldefenster wurde geschlossen.';
    return 'Giriş penceresi kapatıldı.';
  }
  if (code === 'auth/popup-blocked') {
    if (lang === 'en')
      return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
    if (lang === 'de') return 'Pop-up wurde blockiert. Bitte erlaube Pop-ups.';
    return 'Açılır pencere tarayıcı tarafından engellendi. İzin verip tekrar deneyin.';
  }
  return msg;
}

async function findMatchingStudents(
  schoolId: string,
  className: string,
  lastNameNormalized: string
): Promise<StudentDirectoryEntry[]> {
  if (!schoolId || !className || !lastNameNormalized) return [];
  try {
    const q = query(
      collection(db, 'studentDirectory'),
      where('schoolId', '==', schoolId),
      where('className', '==', className),
      where('lastNameNormalized', '==', lastNameNormalized),
      limit(10)
    );
    const snap = await getDocs(q);
    const list: StudentDirectoryEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      list.push({
        uid: String(d.uid ?? docSnap.id),
        firstName: String(d.firstName ?? ''),
        lastName: String(d.lastName ?? ''),
        lastNameNormalized: String(d.lastNameNormalized ?? ''),
        displayName: String(d.displayName ?? ''),
        schoolId: String(d.schoolId ?? schoolId),
        schoolName: String(d.schoolName ?? ''),
        className: String(d.className ?? className),
        studentCharacter: normalizeCompanionBase(String(d.studentCharacter ?? 'cat')),
        status: d.status === 'disabled' ? 'disabled' : 'active',
      });
    });
    return list;
  } catch (err) {
    console.warn('Parent-student matching lookup skipped:', err);
    return [];
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [matchedStudents, setMatchedStudents] = useState<StudentDirectoryEntry[]>([]);
  const [roleDefinitions, setRoleDefinitions] = useState<Record<UserRole, RoleDefinition>>(
    DEFAULT_ROLE_DEFINITIONS
  );
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const refreshSchools = useCallback(async () => {
    try {
      const q = query(collection(db, 'schools'), where('active', '==', true), limit(100));
      const snap = await getDocs(q);
      const list: SchoolRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const rawClasses = Array.isArray(d.classes) ? d.classes.map(String).filter(Boolean) : [];
        list.push({
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? ''),
          classes: Array.from(new Set(rawClasses)).sort((a, b) => a.localeCompare(b, 'tr')),
          active: d.active !== false,
          createdBy: String(d.createdBy ?? ''),
        });
      });
      list.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
      setSchools(list);
    } catch (error) {
      console.warn('Could not load schools directory:', error);
    }
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'schools'), where('active', '==', true), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: SchoolRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          const rawClasses = Array.isArray(d.classes) ? d.classes.map(String).filter(Boolean) : [];
          list.push({
            id: String(d.id ?? docSnap.id),
            name: String(d.name ?? ''),
            classes: Array.from(new Set(rawClasses)).sort((a, b) => a.localeCompare(b, 'tr')),
            active: d.active !== false,
            createdBy: String(d.createdBy ?? ''),
          });
        });
        list.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
        setSchools(list);
      },
      (error) => {
        console.warn('Could not listen to schools directory:', error);
      }
    );
    return unsubscribe;
  }, []);

  const loadUserContext = useCallback(async (u: User) => {
    setProfileLoading(true);
    try {
      const userPath = `users/${u.uid}`;
      const snap = await getDoc(doc(db, 'users', u.uid));
      let adminFlag = isBootstrapAdminUser(u);

      if (!adminFlag) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', u.uid));
          adminFlag = adminSnap.exists();
        } catch {
          adminFlag = false;
        }
      }
      setHasAdminDoc(adminFlag);

      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>;
        const rawRole = String(data.role ?? 'student') as UserRole;
        const safeRole: UserRole = ALL_ROLES.includes(rawRole) ? rawRole : 'student';
        const rawTeacherChar = String(data.teacherCharacter ?? 'none') as TeacherCharacterId;
        const safeTeacherChar: TeacherCharacterId =
          rawTeacherChar === 'male' || rawTeacherChar === 'female' ? rawTeacherChar : 'none';

        const fallbackDisplay = String(data.displayName ?? u.displayName ?? 'Kullanıcı');
        const split = splitFullName(fallbackDisplay);
        const firstName = String(data.firstName ?? split.firstName).trim() || split.firstName;
        const lastName = String(data.lastName ?? split.lastName).trim() || split.lastName;
        const lastNameNormalized =
          String(data.lastNameNormalized ?? normalizeTurkish(lastName)) || normalizeTurkish(lastName);
        const schoolId = String(data.schoolId ?? '');
        const schoolName = String(data.schoolName ?? '');
        const className = String(data.className ?? '');
        const linkedStudentIds = Array.isArray(data.linkedStudentIds)
          ? data.linkedStudentIds.map(String).slice(0, 10)
          : [];

        const loaded: UserProfile = {
          uid: String(data.uid ?? u.uid),
          email: String(data.email ?? u.email ?? ''),
          firstName,
          lastName,
          lastNameNormalized,
          displayName: `${firstName} ${lastName}`.trim(),
          role: safeRole,
          status: data.status === 'disabled' ? 'disabled' : 'active',
          studentCharacter: normalizeCompanionBase(String(data.studentCharacter ?? 'cat')),
          teacherCharacter: safeTeacherChar,
          schoolId,
          schoolName,
          className,
          linkedStudentIds,
          createdAt:
            data.createdAt && typeof (data.createdAt as { toDate?: () => Date }).toDate === 'function'
              ? (data.createdAt as { toDate: () => Date }).toDate().toISOString()
              : undefined,
          updatedAt:
            data.updatedAt && typeof (data.updatedAt as { toDate?: () => Date }).toDate === 'function'
              ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
              : undefined,
        };

        setProfile(loaded);
        setNeedsOnboarding(false);

        if (safeRole === 'parent' && schoolId && className && lastNameNormalized) {
          const matches = await findMatchingStudents(schoolId, className, lastNameNormalized);
          setMatchedStudents(matches);
        } else {
          setMatchedStudents([]);
        }
      } else if (isBootstrapAdminUser(u)) {
        const split = splitFullName(u.displayName || 'Sistem Yöneticisi');
        const safeLast = split.lastName || 'Yönetici';
        const nowAdminProfile = {
          uid: u.uid,
          email: (u.email ?? BOOTSTRAP_ADMIN_EMAIL).toLowerCase(),
          firstName: split.firstName.slice(0, 50),
          lastName: safeLast.slice(0, 50),
          lastNameNormalized: normalizeTurkish(safeLast).slice(0, 50),
          displayName: `${split.firstName} ${safeLast}`.trim().slice(0, 105),
          role: 'admin' as const,
          status: 'active' as const,
          studentCharacter: 'eagle' as CompanionBase,
          teacherCharacter: 'male' as TeacherCharacterId,
          schoolId: '',
          schoolName: 'Yönetim',
          className: '',
          linkedStudentIds: [] as string[],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(doc(db, 'users', u.uid), nowAdminProfile);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, userPath);
        }
        setProfile({
          ...nowAdminProfile,
          createdAt: undefined,
          updatedAt: undefined,
        });
        setNeedsOnboarding(false);
      } else {
        setProfile(null);
        setMatchedStudents([]);
        setNeedsOnboarding(true);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${u.uid}`);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setHasAdminDoc(false);
        setMatchedStudents([]);
        setNeedsOnboarding(false);
        setProfileLoading(false);
        setRoleDefinitions(DEFAULT_ROLE_DEFINITIONS);
        return;
      }
      void loadUserContext(nextUser);
    });
    return unsub;
  }, [loadUserContext]);

  // Live-sync admin-editable role definitions for signed-in users
  useEffect(() => {
    if (!authReady || !user) return;
    const path = 'roleDefinitions';
    const q = query(collection(db, path), limit(10));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          setRoleDefinitions(DEFAULT_ROLE_DEFINITIONS);
          return;
        }
        const merged: Record<UserRole, RoleDefinition> = { ...DEFAULT_ROLE_DEFINITIONS };
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as RoleDefinition;
          if (data && ALL_ROLES.includes(data.id)) {
            merged[data.id] = {
              ...DEFAULT_ROLE_DEFINITIONS[data.id],
              ...data,
              permissions: {
                ...DEFAULT_ROLE_DEFINITIONS[data.id].permissions,
                ...(data.permissions ?? {}),
              },
              label: {
                ...DEFAULT_ROLE_DEFINITIONS[data.id].label,
                ...(data.label ?? {}),
              },
              description: {
                ...DEFAULT_ROLE_DEFINITIONS[data.id].description,
                ...(data.description ?? {}),
              },
            };
          }
        });
        setRoleDefinitions(merged);
      },
      (error) => {
        console.warn('Role definitions listener warning:', error.message);
      }
    );
    return unsubscribe;
  }, [authReady, user]);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    return isBootstrapAdminUser(user) || hasAdminDoc || profile?.role === 'admin';
  }, [user, hasAdminDoc, profile?.role]);

  const currentRoleDef = useMemo<RoleDefinition>(() => {
    const activeRole: UserRole = isAdmin
      ? 'admin'
      : profile?.role && ALL_ROLES.includes(profile.role)
        ? profile.role
        : 'student';
    return roleDefinitions[activeRole] ?? DEFAULT_ROLE_DEFINITIONS[activeRole];
  }, [isAdmin, profile?.role, roleDefinitions]);

  const persistProfileWithDirectory = useCallback(
    async (
      currentUser: User,
      input: {
        email: string;
        firstName: string;
        lastName: string;
        role: Exclude<UserRole, 'admin'>;
        schoolName: string;
        schoolId?: string;
        className: string;
        studentCharacter: CompanionBase;
        teacherCharacter: TeacherCharacterId;
      }
    ) => {
      const cleanFirst = input.firstName.trim().slice(0, 50);
      const cleanLast = input.lastName.trim().slice(0, 50);
      const lastNorm = normalizeTurkish(cleanLast).slice(0, 50);
      const displayName = `${cleanFirst} ${cleanLast}`.trim().slice(0, 105);
      const cleanClass = normalizeClassName(input.className);
      const cleanSchoolName = input.schoolName.trim().slice(0, 100);
      const resolvedSchoolId =
        (input.schoolId && input.schoolId.trim()) ||
        (cleanSchoolName ? slugifySchoolId(cleanSchoolName) : '');

      const assignedRole: UserRole = isBootstrapAdminUser(currentUser) ? 'admin' : input.role;
      const teacherChar: TeacherCharacterId =
        input.role === 'teacher'
          ? input.teacherCharacter === 'male'
            ? 'male'
            : 'female'
          : 'none';
      const studentChar = normalizeCompanionBase(input.studentCharacter);

      // Only admin-defined active schools are allowed for non-admin accounts
      let validatedSchoolId = resolvedSchoolId;
      let validatedSchoolName = cleanSchoolName;
      if (assignedRole !== 'admin') {
        const matchedSchool = schools.find((s) => s.id === resolvedSchoolId && s.active);
        if (!matchedSchool) {
          throw new Error(
            'Seçilen okul sistemde tanımlı değil. Okul tanımlaması yalnızca admin tarafından yapılabilir.'
          );
        }
        validatedSchoolId = matchedSchool.id;
        validatedSchoolName = matchedSchool.name;
      }

      const userPayload = {
        uid: currentUser.uid,
        email: (currentUser.email ?? input.email).toLowerCase(),
        firstName: cleanFirst,
        lastName: cleanLast,
        lastNameNormalized: lastNorm,
        displayName,
        role: assignedRole,
        status: 'active' as const,
        studentCharacter: studentChar,
        teacherCharacter: teacherChar,
        schoolId: validatedSchoolId,
        schoolName: validatedSchoolName,
        className: cleanClass,
        linkedStudentIds: [] as string[],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'users', currentUser.uid), userPayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${currentUser.uid}`);
      }

      // Student registers into email-free studentDirectory for parent surname matching & teacher roster
      if (assignedRole === 'student' && validatedSchoolId && cleanClass) {
        try {
          await setDoc(doc(db, 'studentDirectory', currentUser.uid), {
            uid: currentUser.uid,
            firstName: cleanFirst,
            lastName: cleanLast,
            lastNameNormalized: lastNorm,
            displayName,
            schoolId: validatedSchoolId,
            schoolName: validatedSchoolName,
            className: cleanClass,
            studentCharacter: studentChar,
            status: 'active',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `studentDirectory/${currentUser.uid}`);
        }
      }

      // Parent automatically matches students in same school + class sharing the same surname
      let linkedIds: string[] = [];
      let matches: StudentDirectoryEntry[] = [];
      if (assignedRole === 'parent' && validatedSchoolId && cleanClass && lastNorm) {
        matches = await findMatchingStudents(validatedSchoolId, cleanClass, lastNorm);
        linkedIds = matches.map((m) => m.uid).slice(0, 10);
        if (linkedIds.length > 0) {
          try {
            await updateDoc(doc(db, 'users', currentUser.uid), {
              linkedStudentIds: linkedIds,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // non-fatal; parent can retry matching from Parent Panel
          }
        }
      }

      setMatchedStudents(matches);
      setProfile({
        uid: currentUser.uid,
        email: userPayload.email,
        firstName: cleanFirst,
        lastName: cleanLast,
        lastNameNormalized: lastNorm,
        displayName,
        role: assignedRole,
        status: 'active',
        studentCharacter: studentChar,
        teacherCharacter: teacherChar,
        schoolId: validatedSchoolId,
        schoolName: validatedSchoolName,
        className: cleanClass,
        linkedStudentIds: linkedIds,
      });
      setNeedsOnboarding(false);
    },
    [schools]
  );

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  }, []);

  const signUpWithEmail = useCallback(
    async (payload: SignUpPayload) => {
      const cleanEmail = payload.email.trim().toLowerCase();
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, payload.password);
      const displayName = `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim();

      try {
        await updateProfile(cred.user, { displayName });
      } catch {
        // non-fatal
      }

      await persistProfileWithDirectory(cred.user, payload);

      try {
        await sendEmailVerification(cred.user);
      } catch {
        // best effort
      }
    },
    [persistProfileWithDirectory]
  );

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  }, []);

  const completeOnboarding = useCallback(
    async (payload: OnboardingPayload) => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error('Oturum bulunamadı.');
      await persistProfileWithDirectory(currentUser, {
        email: currentUser.email ?? '',
        ...payload,
      });
    },
    [persistProfileWithDirectory]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const syncParentStudentMatches = useCallback(async (): Promise<StudentDirectoryEntry[]> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !profile || profile.role !== 'parent') return [];
    const matches = await findMatchingStudents(
      profile.schoolId,
      profile.className,
      profile.lastNameNormalized
    );
    setMatchedStudents(matches);
    const nextIds = matches.map((m) => m.uid).slice(0, 10);
    if (JSON.stringify(nextIds) !== JSON.stringify(profile.linkedStudentIds)) {
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          linkedStudentIds: nextIds,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, linkedStudentIds: nextIds } : prev));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
    }
    return matches;
  }, [profile]);

  const updateOwnCharacter = useCallback(
    async (patch: {
      studentCharacter?: CompanionBase;
      teacherCharacter?: TeacherCharacterId;
      firstName?: string;
      lastName?: string;
      schoolName?: string;
      schoolId?: string;
      className?: string;
    }) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !profile) return;

      const nextFirst = (patch.firstName ?? profile.firstName).trim().slice(0, 50);
      const nextLast = (patch.lastName ?? profile.lastName).trim().slice(0, 50);
      const nextLastNorm = normalizeTurkish(nextLast).slice(0, 50);
      const nextDisplay = `${nextFirst} ${nextLast}`.trim().slice(0, 105);
      const nextSchoolName = (patch.schoolName ?? profile.schoolName).trim().slice(0, 100);
      const nextClass =
        patch.className !== undefined ? normalizeClassName(patch.className) : profile.className;
      const nextSchoolId =
        profile.schoolId !== ''
          ? profile.schoolId
          : (patch.schoolId && patch.schoolId.trim()) ||
            (nextSchoolName ? slugifySchoolId(nextSchoolName) : '');
      const nextStudentChar = patch.studentCharacter ?? profile.studentCharacter;
      const nextTeacherChar = patch.teacherCharacter ?? profile.teacherCharacter;

      if (
        nextFirst === profile.firstName &&
        nextLast === profile.lastName &&
        nextSchoolName === profile.schoolName &&
        nextSchoolId === profile.schoolId &&
        nextClass === profile.className &&
        nextStudentChar === profile.studentCharacter &&
        nextTeacherChar === profile.teacherCharacter
      ) {
        return;
      }

      const updateFields: Record<string, unknown> = {
        firstName: nextFirst,
        lastName: nextLast,
        lastNameNormalized: nextLastNorm,
        displayName: nextDisplay,
        studentCharacter: nextStudentChar,
        teacherCharacter: nextTeacherChar,
        updatedAt: serverTimestamp(),
      };

      // Only send school/class if empty (one-time backfill) — rules lock after initial setup
      if (profile.schoolId === '' && nextSchoolId && nextClass) {
        const matchedSchool = schools.find((s) => s.id === nextSchoolId && s.active);
        if (profile.role !== 'admin' && !matchedSchool) {
          throw new Error(
            'Seçilen okul sistemde tanımlı değil. Okul tanımlaması yalnızca admin tarafından yapılabilir.'
          );
        }
        updateFields.schoolId = matchedSchool ? matchedSchool.id : nextSchoolId;
        updateFields.schoolName = matchedSchool ? matchedSchool.name : nextSchoolName;
        updateFields.className = nextClass;
      }

      try {
        await updateDoc(doc(db, 'users', currentUser.uid), updateFields);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
      }

      const finalSchoolId = (updateFields.schoolId as string | undefined) ?? nextSchoolId;
      const finalSchoolName = (updateFields.schoolName as string | undefined) ?? nextSchoolName;

      if (profile.role === 'student' && finalSchoolId && nextClass) {
        try {
          await setDoc(doc(db, 'studentDirectory', currentUser.uid), {
            uid: currentUser.uid,
            firstName: nextFirst,
            lastName: nextLast,
            lastNameNormalized: nextLastNorm,
            displayName: nextDisplay,
            schoolId: finalSchoolId,
            schoolName: finalSchoolName,
            className: nextClass,
            studentCharacter: nextStudentChar,
            status: profile.status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Could not sync student directory:', err);
        }
      }

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              firstName: nextFirst,
              lastName: nextLast,
              lastNameNormalized: nextLastNorm,
              displayName: nextDisplay,
              schoolId: finalSchoolId,
              schoolName: finalSchoolName,
              className: nextClass,
              studentCharacter: nextStudentChar,
              teacherCharacter: nextTeacherChar,
            }
          : prev
      );
    },
    [profile, schools]
  );

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      await loadUserContext(auth.currentUser);
    }
  }, [loadUserContext]);

  const logOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        schools,
        matchedStudents,
        roleDefinitions,
        currentRoleDef,
        isAdmin,
        authReady,
        profileLoading,
        needsOnboarding,
        refreshSchools,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        completeOnboarding,
        sendPasswordReset,
        resendVerification,
        updateOwnCharacter,
        syncParentStudentMatches,
        refreshProfile,
        logOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
