import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { formatFirebaseAuthError, useAuth } from '../contexts/AuthContext';
import { SHOP_ITEMS } from '../data/curriculum';
import { createAuthUserAsAdmin, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CompanionBase,
  Language,
  TeacherCharacterId,
  UserProfile,
  UserRole,
} from '../types';
import { getCharacterSprite } from '../utils/characterAssets';
import { ALL_ROLES, TEACHER_CHARACTERS } from '../utils/roleDefaults';
import {
  normalizeClassName,
  normalizeTurkish,
  STANDARD_CLASS_OPTIONS,
} from '../utils/schoolDirectory';

interface AdminCreateUserCardProps {
  language: Language;
  onCreated: (createdUser: UserProfile, summaryMessage: string) => void;
  onClose: () => void;
}

const ANIMAL_CHOICES = SHOP_ITEMS.filter((i) => i.category === 'base');

function generateTemporaryPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const pool = upper + lower + digits;
  const pick = (chars: string) => chars[Math.floor(Math.random() * chars.length)];
  const base = [pick(upper), pick(lower), pick(digits)];
  while (base.length < 10) base.push(pick(pool));
  for (let i = base.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  return base.join('');
}

export const AdminCreateUserCard: React.FC<AdminCreateUserCardProps> = ({
  language,
  onCreated,
  onClose,
}) => {
  const { user: adminUser, schools, roleDefinitions } = useAuth();

  const [role, setRole] = useState<UserRole>('student');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [sendVerification, setSendVerification] = useState(true);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(schools[0]?.id ?? '');
  const [className, setClassName] = useState<string>(schools[0]?.classes[0] ?? '4-A');
  const [studentCharacter, setStudentCharacter] = useState<CompanionBase>('cat');
  const [teacherCharacter, setTeacherCharacter] =
    useState<Exclude<TeacherCharacterId, 'none'>>('female');

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tx = (tr: string, en: string, de: string) =>
    language === 'en' ? en : language === 'de' ? de : tr;

  useEffect(() => {
    if (schools.length > 0 && !schools.some((s) => s.id === selectedSchoolId)) {
      setSelectedSchoolId(schools[0].id);
      if (schools[0].classes.length > 0) setClassName(schools[0].classes[0]);
    }
  }, [schools, selectedSchoolId]);

  const activeSchool = useMemo(
    () => schools.find((s) => s.id === selectedSchoolId) ?? null,
    [schools, selectedSchoolId]
  );

  const availableClasses = useMemo(() => {
    if (activeSchool && activeSchool.classes.length > 0) return activeSchool.classes;
    return STANDARD_CLASS_OPTIONS;
  }, [activeSchool]);

  useEffect(() => {
    if (activeSchool && activeSchool.classes.length > 0 && !activeSchool.classes.includes(className)) {
      setClassName(activeSchool.classes[0]);
    }
  }, [activeSchool, className]);

  const getRoleIcon = (r: UserRole) => {
    if (r === 'teacher') return GraduationCap;
    if (r === 'parent') return Users;
    if (r === 'admin') return ShieldCheck;
    return Sparkles;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser) return;
    setErrorMsg(null);

    const cleanFirst = firstName.trim().slice(0, 50);
    const cleanLast = lastName.trim().slice(0, 50);
    const cleanEmail = email.trim().toLowerCase().slice(0, 160);

    if (cleanFirst.length < 2 || cleanLast.length < 2) {
      setErrorMsg(
        tx(
          'Lütfen adı ve soyadı alanlarını eksiksiz girin.',
          'Please enter both first name and last name.',
          'Bitte Vor- und Nachnamen eingeben.'
        )
      );
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg(
        tx('Lütfen geçerli bir e-posta adresi girin.', 'Enter a valid email address.', 'Bitte gültige E-Mail eingeben.')
      );
      return;
    }

    if (password.length < 6) {
      setErrorMsg(
        tx('Parola en az 6 karakter olmalıdır.', 'Password must be at least 6 characters.', 'Passwort mind. 6 Zeichen.')
      );
      return;
    }

    const requiresSchool = role !== 'admin';
    if (requiresSchool && (!activeSchool || !className)) {
      setErrorMsg(
        schools.length === 0
          ? tx(
              'Önce "Okul & Sınıf" sekmesinden en az bir okul tanımlayın.',
              'Define at least one school in the Schools tab first.',
              'Bitte zuerst eine Schule anlegen.'
            )
          : tx('Lütfen okul ve sınıf seçin.', 'Please select a school and class.', 'Bitte Schule und Klasse wählen.')
      );
      return;
    }

    const schoolId = activeSchool?.id ?? '';
    const schoolName = activeSchool?.name ?? (role === 'admin' ? 'Yönetim' : '');
    const cleanClass = requiresSchool ? normalizeClassName(className) : '';
    const lastNorm = normalizeTurkish(cleanLast).slice(0, 50);
    const displayName = `${cleanFirst} ${cleanLast}`.trim().slice(0, 105);
    const resolvedTeacherChar: TeacherCharacterId = role === 'teacher' ? teacherCharacter : 'none';

    setBusy(true);
    try {
      const { uid: newUid, email: finalEmail } = await createAuthUserAsAdmin(
        cleanEmail,
        password,
        displayName,
        { sendVerification }
      );

      // For parent accounts, auto-match existing students in the same school, class, and surname
      let linkedStudentIds: string[] = [];
      if (role === 'parent' && schoolId && cleanClass && lastNorm) {
        try {
          const matchSnap = await getDocs(
            query(
              collection(db, 'studentDirectory'),
              where('schoolId', '==', schoolId),
              where('className', '==', cleanClass),
              where('lastNameNormalized', '==', lastNorm),
              limit(10)
            )
          );
          linkedStudentIds = matchSnap.docs.map((d) => d.id).slice(0, 10);
        } catch {
          // non-fatal; can be linked later from Teacher or Admin view
        }
      }

      const userDoc = {
        uid: newUid,
        email: finalEmail,
        firstName: cleanFirst,
        lastName: cleanLast,
        lastNameNormalized: lastNorm,
        displayName,
        role,
        status: 'active' as const,
        studentCharacter,
        teacherCharacter: resolvedTeacherChar,
        schoolId,
        schoolName,
        className: cleanClass,
        linkedStudentIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'users', newUid), userDoc);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${newUid}`);
      }

      if (role === 'student' && schoolId && cleanClass) {
        try {
          await setDoc(doc(db, 'studentDirectory', newUid), {
            uid: newUid,
            firstName: cleanFirst,
            lastName: cleanLast,
            lastNameNormalized: lastNorm,
            displayName,
            schoolId,
            schoolName,
            className: cleanClass,
            studentCharacter,
            status: 'active',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `studentDirectory/${newUid}`);
        }
      }

      if (role === 'admin') {
        try {
          await setDoc(doc(db, 'admins', newUid), {
            uid: newUid,
            grantedAt: serverTimestamp(),
            grantedBy: adminUser.uid,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `admins/${newUid}`);
        }
      }

      const createdProfile: UserProfile = {
        uid: newUid,
        email: finalEmail,
        firstName: cleanFirst,
        lastName: cleanLast,
        lastNameNormalized: lastNorm,
        displayName,
        role,
        status: 'active',
        studentCharacter,
        teacherCharacter: resolvedTeacherChar,
        schoolId,
        schoolName,
        className: cleanClass,
        linkedStudentIds,
      };

      const roleLabel = roleDefinitions[role]?.label[language] ?? role;
      const matchNote =
        role === 'parent' && linkedStudentIds.length > 0
          ? tx(
              ` (${linkedStudentIds.length} öğrenciyle otomatik eşleştirildi)`,
              ` (auto-linked with ${linkedStudentIds.length} student(s))`,
              ` (${linkedStudentIds.length} Schüler verknüpft)`
            )
          : '';

      onCreated(
        createdProfile,
        tx(
          `"${displayName}" (${roleLabel}) hesabı oluşturuldu${matchNote}.`,
          `Created account for "${displayName}" (${roleLabel})${matchNote}.`,
          `Konto "${displayName}" (${roleLabel}) erstellt${matchNote}.`
        )
      );

      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err, language));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-violet-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700 shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {tx('Yeni Hesap Tanımla', 'Create New Account', 'Neues Konto anlegen')}
            </h2>
            <p className="text-xs text-slate-600">
              {tx(
                'Admin oturumunuz kapanmadan öğrenci, öğretmen, veli veya admin hesabı oluşturabilirsiniz.',
                'Create a student, teacher, parent, or admin account without signing out.',
                'Erstelle Konten, ohne dich abzumelden.'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer"
          aria-label={tx('Kapat', 'Close', 'Schließen')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Role Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700">
          {tx('Hesap Türü (Rol)', 'Account Role', 'Rolle')}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ALL_ROLES.map((r) => {
            const def = roleDefinitions[r];
            const Icon = getRoleIcon(r);
            const active = role === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`min-h-[44px] rounded-xl border-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? r === 'student'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : r === 'teacher'
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : r === 'parent'
                          ? 'border-amber-500 bg-amber-50 text-amber-900'
                          : 'border-violet-600 bg-violet-50 text-violet-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{def.label[language]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Name, Email, Password */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1">
          <label htmlFor="admin-new-first" className="block text-xs font-semibold text-slate-700">
            {tx('Adı', 'First Name', 'Vorname')}
          </label>
          <input
            id="admin-new-first"
            type="text"
            required
            maxLength={50}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder={tx('Örn: Zeynep', 'e.g. Emma', 'z.B. Lena')}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="admin-new-last" className="block text-xs font-semibold text-slate-700">
            {tx('Soyadı', 'Last Name', 'Nachname')}
          </label>
          <input
            id="admin-new-last"
            type="text"
            required
            maxLength={50}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder={tx('Örn: Kaya', 'e.g. Smith', 'z.B. Weber')}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="admin-new-email" className="block text-xs font-semibold text-slate-700">
            {tx('E-posta', 'Email', 'E-Mail')}
          </label>
          <input
            id="admin-new-email"
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kullanici@okul.com"
            className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="admin-new-pass" className="block text-xs font-semibold text-slate-700">
              {tx('Geçici Parola', 'Temporary Password', 'Passwort')}
            </label>
            <button
              type="button"
              onClick={() => {
                setPassword(generateTemporaryPassword());
                setShowPassword(true);
              }}
              className="text-[11px] font-semibold text-violet-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              <KeyRound className="w-3 h-3" />
              <span>{tx('Oluştur', 'Generate', 'Erzeugen')}</span>
            </button>
          </div>
          <div className="relative">
            <input
              id="admin-new-pass"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tx('En az 6 karakter', 'Min 6 chars', 'Mind. 6 Zeichen')}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 pl-3 pr-9 text-sm font-mono text-slate-900 focus:outline-none focus:border-violet-600"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label={tx('Parolayı göster/gizle', 'Toggle password', 'Passwort anzeigen')}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* School & Class Selection */}
      {role !== 'admin' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Building2 className="w-4 h-4 text-slate-600" />
            <span>{tx('Okul ve Sınıf Ataması', 'School & Class Assignment', 'Schule & Klasse')}</span>
          </div>

          {schools.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              {tx(
                'Henüz tanımlı okul yok. Öğrenci, öğretmen veya veli hesabı oluşturmak için önce "Okul & Sınıf" sekmesinden bir okul ekleyin.',
                'No schools defined yet. Add a school in the Schools tab first.',
                'Bitte lege zuerst eine Schule an.'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {tx('Tanımlı Okul', 'School', 'Schule')}
                </label>
                <select
                  required
                  value={selectedSchoolId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedSchoolId(nextId);
                    const found = schools.find((s) => s.id === nextId);
                    if (found?.classes[0]) setClassName(found.classes[0]);
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {tx('Sınıf (1–4. Sınıf)', 'Class (1–4)', 'Klasse (1–4)')}
                </label>
                <select
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
                >
                  {availableClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Character Picker */}
      {role === 'student' && (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
          <p className="text-xs font-bold text-emerald-900">
            {tx('Öğrenci Karakteri', 'Student Character', 'Schüler-Figur')}
          </p>
          <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-15 gap-1.5 max-h-40 overflow-y-auto pr-1">
            {ANIMAL_CHOICES.map((item) => {
              const base = item.value as CompanionBase;
              const selected = studentCharacter === base;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStudentCharacter(base)}
                  title={item.name[language]}
                  className={`rounded-lg border-2 p-1 flex flex-col items-center gap-0.5 bg-white cursor-pointer ${
                    selected
                      ? 'border-emerald-600 ring-2 ring-emerald-200'
                      : 'border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <img
                    src={getCharacterSprite(base, 'front')}
                    alt={item.name[language]}
                    loading="lazy"
                    className="w-9 h-9 object-contain object-bottom"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {role === 'teacher' && (
        <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/40 p-3.5">
          <p className="text-xs font-bold text-blue-900">
            {tx('Öğretmen Karakteri', 'Teacher Character', 'Lehrer-Figur')}
          </p>
          <div className="grid grid-cols-2 max-w-xs gap-2.5">
            {TEACHER_CHARACTERS.map((tc) => {
              const active = teacherCharacter === tc.id;
              return (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setTeacherCharacter(tc.id)}
                  className={`rounded-xl border-2 p-2 flex flex-col items-center gap-1 bg-white cursor-pointer ${
                    active ? 'border-blue-600 ring-2 ring-blue-200' : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <img
                    src={tc.sprite}
                    alt={tc.label[language]}
                    className="w-16 h-16 object-contain object-bottom"
                  />
                  <span className="text-[11px] font-bold text-slate-800">{tc.label[language]}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={sendVerification}
            onChange={(e) => setSendVerification(e.target.checked)}
            className="w-4 h-4 accent-violet-600"
          />
          <span>
            {tx(
              'Oluşturulan e-postaya doğrulama bağlantısı gönder',
              'Send verification email to new account',
              'Bestätigungs-E-Mail senden'
            )}
          </span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {tx('İptal', 'Cancel', 'Abbrechen')}
          </button>
          <button
            type="submit"
            disabled={busy || (role !== 'admin' && schools.length === 0)}
            className="min-h-[42px] px-5 rounded-xl bg-violet-600 text-xs font-bold text-white hover:bg-violet-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus className="w-4 h-4" />
            <span>
              {busy
                ? tx('Hesap oluşturuluyor...', 'Creating...', 'Erstelle...')
                : tx('Hesabı Oluştur', 'Create Account', 'Konto erstellen')}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
};
