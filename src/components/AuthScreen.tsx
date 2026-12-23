import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatFirebaseAuthError, useAuth } from '../contexts/AuthContext';
import { SHOP_ITEMS } from '../data/curriculum';
import type { CompanionBase, Language, TeacherCharacterId, UserRole } from '../types';
import { getCharacterSprite } from '../utils/characterAssets';
import { DEFAULT_ROLE_DEFINITIONS, SIGNUP_ROLES, TEACHER_CHARACTERS } from '../utils/roleDefaults';
import {
  normalizeClassName,
  splitFullName,
  STANDARD_CLASS_OPTIONS,
} from '../utils/schoolDirectory';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onboardingMode?: boolean;
  disabledAccount?: boolean;
}

const ANIMAL_CHOICES = SHOP_ITEMS.filter((i) => i.category === 'base');

export const AuthScreen: React.FC<AuthScreenProps> = ({
  language,
  onChangeLanguage,
  onboardingMode = false,
  disabledAccount = false,
}) => {
  const {
    user,
    schools,
    roleDefinitions,
    refreshSchools,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    completeOnboarding,
    sendPasswordReset,
    logOut,
  } = useAuth();

  const initialSplit = splitFullName(user?.displayName ?? '');

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState(initialSplit.firstName === 'Kullanıcı' ? '' : initialSplit.firstName);
  const [lastName, setLastName] = useState(initialSplit.lastName);
  const [selectedRole, setSelectedRole] = useState<Exclude<UserRole, 'admin'>>('student');

  // School & Class state (strictly sourced from Admin-defined active schools)
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('');
  const [className, setClassName] = useState<string>('4-A');

  const [studentCharacter, setStudentCharacter] = useState<CompanionBase>('cat');
  const [teacherCharacter, setTeacherCharacter] =
    useState<Exclude<TeacherCharacterId, 'none'>>('female');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const tx = (tr: string, en: string, de: string) =>
    language === 'en' ? en : language === 'de' ? de : tr;

  // Keep selectedSchoolId valid and auto-select if exactly one school is defined
  useEffect(() => {
    if (schools.length === 0) {
      if (selectedSchoolId) setSelectedSchoolId('');
      return;
    }
    const stillExists = schools.some((s) => s.id === selectedSchoolId);
    if (selectedSchoolId && !stillExists) {
      setSelectedSchoolId('');
    } else if (!selectedSchoolId && schools.length === 1) {
      setSelectedSchoolId(schools[0].id);
      if (schools[0].classes.length > 0) {
        setClassName(schools[0].classes[0]);
      }
    }
  }, [schools, selectedSchoolId]);

  const activeSchool = useMemo(
    () => schools.find((s) => s.id === selectedSchoolId) ?? null,
    [schools, selectedSchoolId]
  );

  const availableClassesForSelectedSchool = useMemo(() => {
    if (activeSchool && activeSchool.classes.length > 0) return activeSchool.classes;
    return STANDARD_CLASS_OPTIONS;
  }, [activeSchool]);

  useEffect(() => {
    if (activeSchool && activeSchool.classes.length > 0 && !activeSchool.classes.includes(className)) {
      setClassName(activeSchool.classes[0]);
    }
  }, [activeSchool, className]);

  if (disabledAccount) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 sm:p-8 text-center space-y-5 shadow-xs">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7 text-red-600" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-slate-900">
              {tx('Hesabınız Askıya Alındı', 'Account Disabled', 'Konto deaktiviert')}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {tx(
                'Bu hesap yönetici tarafından geçici olarak pasifleştirildi. Yardım için yöneticinizle iletişime geçin.',
                'This account has been disabled by an administrator. Please contact your admin.',
                'Dieses Konto wurde von einem Administrator deaktiviert.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logOut()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 min-h-[44px] text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{tx('Çıkış Yap', 'Sign Out', 'Abmelden')}</span>
          </button>
        </div>
      </div>
    );
  }

  const resolveSchoolAndClass = () => {
    const schoolName = activeSchool?.name ?? '';
    const schoolId = activeSchool?.id ?? '';
    const cleanClass = normalizeClassName(className);
    return { schoolId, schoolName, className: cleanClass };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === 'reset' && !onboardingMode) {
      if (!email.trim()) {
        setErrorMsg(
          tx('Lütfen e-posta adresinizi girin.', 'Please enter your email address.', 'Bitte E-Mail eingeben.')
        );
        return;
      }
      setBusy(true);
      try {
        await sendPasswordReset(email);
        setSuccessMsg(
          tx(
            'Parola sıfırlama bağlantısı e-posta adresinize gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin.',
            'A password reset link has been sent to your email. Check your inbox and spam folder.',
            'Ein Link zum Zurücksetzen wurde an deine E-Mail-Adresse gesendet.'
          )
        );
      } catch (err) {
        setErrorMsg(formatFirebaseAuthError(err, language));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'login' && !onboardingMode) {
      setBusy(true);
      try {
        await signInWithEmail(email, password);
      } catch (err) {
        setErrorMsg(formatFirebaseAuthError(err, language));
      } finally {
        setBusy(false);
      }
      return;
    }

    // Registration or Onboarding validation
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setErrorMsg(
        tx(
          'Lütfen adınızı ve soyadınızı ayrı alanlara eksiksiz girin.',
          'Please enter both your first name and last name.',
          'Bitte Vor- und Nachnamen eingeben.'
        )
      );
      return;
    }

    const { schoolId, schoolName, className: cleanClass } = resolveSchoolAndClass();
    if (!schoolId || schoolName.length < 2) {
      setErrorMsg(
        schools.length === 0
          ? tx(
              'Henüz sistemde tanımlı okul bulunmuyor. Okul tanımlaması yalnızca admin tarafından yapılabilir.',
              'No schools are defined yet. Only an admin can define schools.',
              'Noch keine Schulen definiert. Nur der Admin kann Schulen anlegen.'
            )
          : tx(
              'Lütfen tanımlı okullar listesinden bir okul seçin.',
              'Please select a school from the registered schools list.',
              'Bitte wähle eine Schule aus der Liste.'
            )
      );
      return;
    }
    if (!cleanClass) {
      setErrorMsg(
        tx(
          'Lütfen sınıf bilgisi seçin (örn: 4-A).',
          'Please select or enter a class name (e.g., 4-A).',
          'Bitte eine Klasse angeben.'
        )
      );
      return;
    }

    if (onboardingMode) {
      setBusy(true);
      try {
        await completeOnboarding({
          firstName,
          lastName,
          role: selectedRole,
          schoolName,
          schoolId,
          className: cleanClass,
          studentCharacter,
          teacherCharacter: selectedRole === 'teacher' ? teacherCharacter : 'none',
        });
      } catch (err) {
        setErrorMsg(formatFirebaseAuthError(err, language));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg(
        tx('Parola en az 6 karakter olmalıdır.', 'Password must be at least 6 characters.', 'Passwort mind. 6 Zeichen.')
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(
        tx('Parolalar birbiriyle eşleşmiyor.', 'Passwords do not match.', 'Passwörter stimmen nicht überein.')
      );
      return;
    }

    setBusy(true);
    try {
      await signUpWithEmail({
        email,
        password,
        firstName,
        lastName,
        role: selectedRole,
        schoolName,
        schoolId,
        className: cleanClass,
        studentCharacter,
        teacherCharacter: selectedRole === 'teacher' ? teacherCharacter : 'none',
      });
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err, language));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err, language));
    } finally {
      setBusy(false);
    }
  };

  const isRoleSelectionVisible = onboardingMode || mode === 'register';

  const getRoleIcon = (role: Exclude<UserRole, 'admin'>) => {
    if (role === 'teacher') return GraduationCap;
    if (role === 'parent') return Users;
    return Sparkles;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FAFC] via-emerald-50/40 to-blue-50/40 flex flex-col">
      {/* Compact Brand & Language Header */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-4">
        <span className="font-display text-xl font-bold tracking-tight text-slate-900">
          BilgeKaşif
        </span>
        <div
          className="flex items-center gap-0.5 p-0.5 bg-white/90 rounded-xl border border-slate-200 shadow-xs"
          role="group"
          aria-label="Language"
        >
          {(['tr', 'en', 'de'] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onChangeLanguage(lang)}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-mono font-semibold uppercase transition-colors cursor-pointer ${
                language === lang
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Column (desktop) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col space-y-6 pr-2">
            <div className="space-y-3">
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 leading-tight">
                {tx(
                  'Öğrenmeye Karakterinle Başla',
                  'Start Learning With Your Companion',
                  'Starte mit deinem Lernbegleiter'
                )}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                {tx(
                  'Okul ve sınıf bazlı güvenli giriş: öğrenciler, öğretmenler ve veliler tek platformda buluşuyor.',
                  'Secure school- and class-based access for students, teachers, and parents.',
                  'Sicherer Schul- und Klassenzugang für Schüler, Lehrkräfte und Eltern.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-emerald-200 bg-white p-3 text-center space-y-2 shadow-xs">
                <img
                  src={getCharacterSprite('cat', 'front')}
                  alt="Öğrenci"
                  className="w-20 h-20 mx-auto object-contain object-bottom"
                />
                <p className="text-xs font-bold text-emerald-800">{tx('Öğrenci', 'Student', 'Schüler')}</p>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-white p-3 text-center space-y-2 shadow-xs">
                <img
                  src="/assets/characters/teacher_female.webp"
                  alt="Öğretmen Kadın"
                  className="w-20 h-20 mx-auto object-contain object-bottom"
                />
                <p className="text-xs font-bold text-blue-800">{tx('Öğretmen', 'Teacher', 'Lehrerin')}</p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-white p-3 text-center space-y-2 shadow-xs">
                <img
                  src="/assets/characters/teacher_male.webp"
                  alt="Öğretmen Erkek"
                  className="w-20 h-20 mx-auto object-contain object-bottom"
                />
                <p className="text-xs font-bold text-amber-800">{tx('Veli & Ekip', 'Parent & Staff', 'Eltern')}</p>
              </div>
            </div>
          </div>

          {/* Right Auth Form Card */}
          <div className="lg:col-span-7 w-full max-w-2xl mx-auto rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm space-y-6">
            {onboardingMode ? (
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {tx('Hesap Bilgilerini Tamamla', 'Complete Your Profile', 'Profil vervollständigen')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {tx(
                      'Başlamak için rolünü, okul/sınıfını ve karakterini seç.',
                      'Choose your role, school/class, and character to continue.',
                      'Wähle Rolle, Schule/Klasse und Figur.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 min-h-[36px] text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{tx('Çıkış', 'Exit', 'Logout')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className={`min-h-[42px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      mode === 'login' || mode === 'reset'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{tx('Giriş Yap', 'Sign In', 'Anmelden')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      void refreshSchools();
                    }}
                    className={`min-h-[42px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      mode === 'register'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{tx('Hesap Oluştur', 'Create Account', 'Registrieren')}</span>
                  </button>
                </div>

                {mode === 'reset' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tx('Giriş ekranına dön', 'Back to Sign In', 'Zurück zur Anmeldung')}</span>
                  </button>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Selection */}
              {isRoleSelectionVisible && (
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {tx('Hesap Türü (Rol Seçimi)', 'Account Type (Role)', 'Kontotyp (Rolle)')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {SIGNUP_ROLES.map((roleId) => {
                      const def = roleDefinitions[roleId] ?? DEFAULT_ROLE_DEFINITIONS[roleId];
                      const Icon = getRoleIcon(roleId);
                      const active = selectedRole === roleId;
                      return (
                        <button
                          key={roleId}
                          type="button"
                          onClick={() => {
                            setSelectedRole(roleId);
                          }}
                          className={`rounded-xl border-2 p-3 text-left transition-colors cursor-pointer min-h-[76px] flex flex-col justify-between ${
                            active
                              ? roleId === 'student'
                                ? 'border-emerald-600 bg-emerald-50/70'
                                : roleId === 'teacher'
                                  ? 'border-blue-600 bg-blue-50/70'
                                  : 'border-amber-500 bg-amber-50/70'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active
                                  ? roleId === 'student'
                                    ? 'text-emerald-700'
                                    : roleId === 'teacher'
                                      ? 'text-blue-700'
                                      : 'text-amber-700'
                                  : 'text-slate-500'
                              }`}
                            />
                            <span className="text-sm font-bold text-slate-900">
                              {def.label[language]}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 leading-snug line-clamp-2 mt-1">
                            {def.description[language]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Separate First Name & Last Name Fields */}
              {isRoleSelectionVisible && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="auth-first-name" className="block text-xs font-semibold text-slate-700">
                      {tx('Adı', 'First Name', 'Vorname')}
                    </label>
                    <input
                      id="auth-first-name"
                      type="text"
                      required
                      maxLength={50}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder={tx('Örn: Ayşe', 'e.g., Alex', 'z. B. Lukas')}
                      className="w-full rounded-xl border border-slate-200 px-3.5 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="auth-last-name" className="block text-xs font-semibold text-slate-700">
                      {tx('Soyadı', 'Last Name', 'Nachname')}
                    </label>
                    <input
                      id="auth-last-name"
                      type="text"
                      required
                      maxLength={50}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder={tx('Örn: Yılmaz', 'e.g., Morgan', 'z. B. Weber')}
                      className="w-full rounded-xl border border-slate-200 px-3.5 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              )}

              {/* School & Class Selection (Strictly Admin-Defined Schools) */}
              {isRoleSelectionVisible && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-slate-600" />
                      <span className="text-xs font-bold text-slate-800">
                        {tx('Okul ve Sınıf Seçimi', 'Select School & Class', 'Schule & Klasse wählen')}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {tx(
                        `${schools.length} tanımlı okul`,
                        `${schools.length} registered school(s)`,
                        `${schools.length} Schule(n)`
                      )}
                    </span>
                  </div>

                  {schools.length === 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900 leading-relaxed flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        {tx(
                          'Henüz sistemde tanımlı okul bulunmuyor. Okul tanımlaması yalnızca admin tarafından yapılabilir. Lütfen yöneticinizden okul eklemesini isteyin.',
                          'No schools are defined yet. Only administrators can define schools. Please ask your admin to add your school.',
                          'Noch keine Schulen vorhanden. Nur Administratoren können Schulen anlegen.'
                        )}
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1">
                        <label
                          htmlFor="auth-school-select"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          {tx('Tanımlı Okul', 'School Name', 'Schulname')}
                        </label>
                        <select
                          id="auth-school-select"
                          value={selectedSchoolId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedSchoolId(val);
                            const found = schools.find((s) => s.id === val);
                            if (found && found.classes.length > 0) {
                              setClassName(found.classes[0]);
                            }
                          }}
                          required
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                        >
                          <option value="">
                            {tx('— Tanımlı okul seçin —', '— Select school —', '— Schule wählen —')}
                          </option>
                          {schools.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="auth-class-select"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          {tx('Sınıf (1–4. Sınıf)', 'Class (1–4)', 'Klasse (1–4)')}
                        </label>
                        <select
                          id="auth-class-select"
                          value={className}
                          onChange={(e) => setClassName(e.target.value)}
                          required
                          disabled={!activeSchool}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          {availableClassesForSelectedSchool.map((cls) => (
                            <option key={cls} value={cls}>
                              {cls}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {selectedRole === 'parent' && (
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      {tx(
                        'Kayıt tamamlandığında aynı okul, sınıf ve soyadına sahip öğrencilerinizle otomatik olarak eşleştirileceksiniz.',
                        'After sign-up you will be automatically matched with students sharing your school, class, and last name.',
                        'Nach der Registrierung werden Schüler mit gleicher Schule, Klasse und gleichem Nachnamen automatisch verknüpft.'
                      )}
                    </p>
                  )}
                </div>
              )}

              {/* Character Picker for STUDENT */}
              {isRoleSelectionVisible && selectedRole === 'student' && (
                <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                  <p className="text-xs font-bold text-emerald-900">
                    {tx(
                      'Öğrenci Karakterini Seç (15 Sevimli Karakter)',
                      'Choose Your Student Companion',
                      'Wähle deinen Schüler-Begleiter'
                    )}
                  </p>
                  <div className="grid grid-cols-5 gap-2 max-h-52 overflow-y-auto pr-1">
                    {ANIMAL_CHOICES.map((item) => {
                      const base = item.value as CompanionBase;
                      const selected = studentCharacter === base;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setStudentCharacter(base)}
                          className={`rounded-xl border-2 p-1.5 flex flex-col items-center gap-1 transition-colors cursor-pointer bg-white ${
                            selected
                              ? 'border-emerald-600 ring-2 ring-emerald-200'
                              : 'border-slate-200 hover:border-emerald-300'
                          }`}
                        >
                          <img
                            src={getCharacterSprite(base, 'front')}
                            alt={item.name[language]}
                            loading="lazy"
                            className="w-11 h-11 object-contain object-bottom"
                          />
                          <span className="text-[10px] font-semibold text-slate-800 truncate w-full text-center">
                            {item.name[language]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Teacher Character Picker (Female / Male) */}
              {isRoleSelectionVisible && selectedRole === 'teacher' && (
                <div className="space-y-2.5 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
                  <p className="text-xs font-bold text-blue-900">
                    {tx(
                      'Öğretmen Karakterini Seç (Kadın / Erkek)',
                      'Choose Your Teacher Character',
                      'Wähle deine Lehrer-Figur'
                    )}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {TEACHER_CHARACTERS.map((tc) => {
                      const active = teacherCharacter === tc.id;
                      return (
                        <button
                          key={tc.id}
                          type="button"
                          onClick={() => setTeacherCharacter(tc.id)}
                          className={`rounded-2xl border-2 p-3 flex flex-col items-center gap-2 transition-colors cursor-pointer bg-white ${
                            active
                              ? 'border-blue-600 ring-2 ring-blue-200'
                              : 'border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          <img
                            src={tc.sprite}
                            alt={tc.label[language]}
                            className="w-28 h-28 object-contain object-bottom"
                          />
                          <span className="text-xs font-bold text-slate-900">
                            {tc.label[language]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Email & Password Fields */}
              {!onboardingMode && (
                <>
                  <div className="space-y-1">
                    <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700">
                      {tx('E-posta Adresi', 'Email Address', 'E-Mail-Adresse')}
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ornek@okul.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  {mode !== 'reset' && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700">
                          {tx('Parola', 'Password', 'Passwort')}
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode('reset');
                              setErrorMsg(null);
                              setSuccessMsg(null);
                            }}
                            className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                          >
                            {tx('Parolamı unuttum?', 'Forgot password?', 'Passwort vergessen?')}
                          </button>
                        )}
                      </div>
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full rounded-xl border border-slate-200 px-3.5 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  )}

                  {mode === 'register' && (
                    <div className="space-y-1">
                      <label htmlFor="auth-password-confirm" className="block text-xs font-semibold text-slate-700">
                        {tx('Parola (Tekrar)', 'Confirm Password', 'Passwort bestätigen')}
                      </label>
                      <input
                        id="auth-password-confirm"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full rounded-xl border border-slate-200 px-3.5 min-h-[44px] text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={busy || (isRoleSelectionVisible && schools.length === 0)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 min-h-[48px] text-sm font-bold text-white hover:bg-emerald-700 disabled:bg-slate-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {onboardingMode ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {busy
                        ? tx('Kaydediliyor...', 'Saving...', 'Speichern...')
                        : tx('Kaydı Tamamla ve Başla', 'Save & Start', 'Speichern & Starten')}
                    </span>
                  </>
                ) : mode === 'reset' ? (
                  <>
                    <Mail className="w-4 h-4" />
                    <span>
                      {busy
                        ? tx('Gönderiliyor...', 'Sending...', 'Senden...')
                        : tx('Sıfırlama Bağlantısı Gönder', 'Send Reset Email', 'Link senden')}
                    </span>
                  </>
                ) : mode === 'register' ? (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {busy
                        ? tx('Hesap oluşturuluyor...', 'Creating account...', 'Erstelle Konto...')
                        : tx('Hesap Oluştur', 'Create Account', 'Konto erstellen')}
                    </span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {busy
                        ? tx('Giriş yapılıyor...', 'Signing in...', 'Anmelden...')
                        : tx('Giriş Yap', 'Sign In', 'Anmelden')}
                    </span>
                  </>
                )}
              </button>
            </form>

            {!onboardingMode && mode !== 'reset' && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200" />
                  <span className="shrink-0 mx-3 text-[11px] font-medium text-slate-400">
                    {tx('veya', 'or', 'oder')}
                  </span>
                  <div className="flex-grow border-t border-slate-200" />
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGoogleClick()}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 min-h-[46px] text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{tx('Google ile Devam Et', 'Continue with Google', 'Mit Google fortfahren')}</span>
                </button>
              </>
            )}

            {/* Defined Schools Directory visible on the Login Screen */}
            {!onboardingMode && mode === 'login' && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-bold text-slate-800">
                      {tx('Tanımlı Okullar', 'Registered Schools', 'Definierte Schulen')}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {schools.length}
                  </span>
                </div>

                {schools.length === 0 ? (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {tx(
                      'Henüz tanımlı okul yok. Okul tanımlaması yalnızca admin panelinden yapılabilir.',
                      'No schools defined yet. Schools can only be added by an admin.',
                      'Noch keine Schulen definiert. Nur der Admin kann Schulen anlegen.'
                    )}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
                    {schools.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSchoolId(s.id);
                          if (s.classes.length > 0) setClassName(s.classes[0]);
                          setMode('register');
                          setErrorMsg(null);
                          setSuccessMsg(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/60 transition-colors cursor-pointer"
                        title={tx(
                          'Bu okul ile kayıt ol',
                          'Register with this school',
                          'Mit dieser Schule registrieren'
                        )}
                      >
                        <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{s.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          ({s.classes.length})
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
