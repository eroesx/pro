import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Link2,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  UserX,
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
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Language, UserProfile } from '../types';
import { getCharacterSprite, normalizeCompanionBase } from '../utils/characterAssets';
import {
  normalizeClassName,
  normalizeTurkish,
  splitFullName,
  STANDARD_CLASS_OPTIONS,
} from '../utils/schoolDirectory';

interface TeacherClassManagerProps {
  language: Language;
}

function mapUserDoc(docSnap: { id: string; data: () => Record<string, unknown> }): UserProfile {
  const d = docSnap.data();
  const fallbackDisplay = String(d.displayName ?? 'Kullanıcı');
  const split = splitFullName(fallbackDisplay);
  const firstName = String(d.firstName ?? split.firstName).trim() || split.firstName;
  const lastName = String(d.lastName ?? split.lastName).trim() || split.lastName;
  return {
    uid: String(d.uid ?? docSnap.id),
    email: String(d.email ?? ''),
    firstName,
    lastName,
    lastNameNormalized: String(d.lastNameNormalized ?? normalizeTurkish(lastName)),
    displayName: `${firstName} ${lastName}`.trim(),
    role: d.role === 'parent' ? 'parent' : 'student',
    status: d.status === 'disabled' ? 'disabled' : 'active',
    studentCharacter: normalizeCompanionBase(String(d.studentCharacter ?? 'cat')),
    teacherCharacter: 'none',
    schoolId: String(d.schoolId ?? ''),
    schoolName: String(d.schoolName ?? ''),
    className: String(d.className ?? ''),
    linkedStudentIds: Array.isArray(d.linkedStudentIds)
      ? d.linkedStudentIds.map(String).slice(0, 10)
      : [],
  };
}

export const TeacherClassManager: React.FC<TeacherClassManagerProps> = ({ language }) => {
  const { profile, schools, isAdmin, updateOwnCharacter } = useAuth();
  const [subTab, setSubTab] = useState<'students' | 'parents'>('students');
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [parents, setParents] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Inline edit state for student/parent first & last name
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');

  // Legacy teacher one-time school & class setup (strictly from admin-defined schools)
  const [setupSchoolId, setSetupSchoolId] = useState(schools[0]?.id ?? '');
  const [setupClassName, setSetupClassName] = useState(schools[0]?.classes[0] ?? '4-A');
  const [savingSetup, setSavingSetup] = useState(false);

  const tx = useCallback(
    (tr: string, en: string, de: string) =>
      language === 'en' ? en : language === 'de' ? de : tr,
    [language]
  );

  const hasAuthorizedScope = Boolean(
    profile && profile.schoolId && profile.className && (profile.role === 'teacher' || isAdmin)
  );

  const fetchClassMembers = useCallback(async () => {
    if (!profile?.schoolId || !profile?.className) return;
    setLoading(true);
    setFeedback(null);
    try {
      const usersCol = collection(db, 'users');
      const [stuSnap, parSnap] = await Promise.all([
        getDocs(
          query(
            usersCol,
            where('schoolId', '==', profile.schoolId),
            where('className', '==', profile.className),
            where('role', '==', 'student'),
            limit(100)
          )
        ),
        getDocs(
          query(
            usersCol,
            where('schoolId', '==', profile.schoolId),
            where('className', '==', profile.className),
            where('role', '==', 'parent'),
            limit(100)
          )
        ),
      ]);

      const stuList = stuSnap.docs
        .map((d) => mapUserDoc({ id: d.id, data: () => d.data() as Record<string, unknown> }))
        .sort((a, b) => a.lastName.localeCompare(b.lastName, 'tr') || a.firstName.localeCompare(b.firstName, 'tr'));

      const parList = parSnap.docs
        .map((d) => mapUserDoc({ id: d.id, data: () => d.data() as Record<string, unknown> }))
        .sort((a, b) => a.lastName.localeCompare(b.lastName, 'tr') || a.firstName.localeCompare(b.firstName, 'tr'));

      setStudents(stuList);
      setParents(parList);
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx(
          'Sınıf listesi yüklenemedi. Okul ve sınıf yetkinizi kontrol edin.',
          'Could not load class roster. Please check your school and class authorization.',
          'Klassenliste konnte nicht geladen werden.'
        ),
      });
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch {
        // logged
      }
    } finally {
      setLoading(false);
    }
  }, [profile?.schoolId, profile?.className, tx]);

  useEffect(() => {
    if (hasAuthorizedScope) {
      void fetchClassMembers();
    }
  }, [hasAuthorizedScope, fetchClassMembers]);

  useEffect(() => {
    if (schools.length > 0 && !schools.some((s) => s.id === setupSchoolId)) {
      setSetupSchoolId(schools[0].id);
      if (schools[0].classes.length > 0) setSetupClassName(schools[0].classes[0]);
    }
  }, [schools, setupSchoolId]);

  const studentMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const s of students) map.set(s.uid, s);
    return map;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return students;
    return students.filter(
      (s) =>
        s.firstName.toLocaleLowerCase('tr-TR').includes(q) ||
        s.lastName.toLocaleLowerCase('tr-TR').includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, search]);

  const filteredParents = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return parents;
    return parents.filter(
      (p) =>
        p.firstName.toLocaleLowerCase('tr-TR').includes(q) ||
        p.lastName.toLocaleLowerCase('tr-TR').includes(q) ||
        p.email.toLowerCase().includes(q)
    );
  }, [parents, search]);

  const handleSaveSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const chosenSchool = schools.find((s) => s.id === setupSchoolId);
    if (!chosenSchool) {
      setFeedback({
        kind: 'err',
        text: tx(
          'Lütfen admin tarafından tanımlanan okullardan birini seçin.',
          'Please select one of the admin-defined schools.',
          'Bitte wähle eine definierte Schule aus.'
        ),
      });
      return;
    }
    const finalName = chosenSchool.name;
    const finalId = chosenSchool.id;
    const finalClass = normalizeClassName(setupClassName);

    if (!finalClass) {
      setFeedback({
        kind: 'err',
        text: tx('Lütfen sınıf bilgisi seçin (ör. 4-A).', 'Select a class (e.g. 4-A).', 'Bitte Klasse wählen.'),
      });
      return;
    }

    setSavingSetup(true);
    try {
      await updateOwnCharacter({
        schoolName: finalName,
        schoolId: finalId,
        className: finalClass,
      });
      setFeedback({
        kind: 'ok',
        text: tx(
          `${finalName} · ${finalClass} sınıfı hesabınıza tanımlandı.`,
          `${finalName} · ${finalClass} assigned to your account.`,
          `${finalName} · ${finalClass} zugeordnet.`
        ),
      });
    } catch {
      setFeedback({
        kind: 'err',
        text: tx('Okul ve sınıf kaydedilemedi.', 'Failed to save school and class.', 'Speichern fehlgeschlagen.'),
      });
    } finally {
      setSavingSetup(false);
    }
  };

  const startEdit = (member: UserProfile) => {
    setEditingUid(member.uid);
    setEditFirst(member.firstName);
    setEditLast(member.lastName);
    setFeedback(null);
  };

  const saveNameEdit = async (member: UserProfile) => {
    const cleanFirst = editFirst.trim().slice(0, 50);
    const cleanLast = editLast.trim().slice(0, 50);
    if (!cleanFirst || !cleanLast) {
      setFeedback({
        kind: 'err',
        text: tx('Ad ve soyad alanları boş bırakılamaz.', 'First and last name are required.', 'Vor- und Nachname erforderlich.'),
      });
      return;
    }

    const lastNorm = normalizeTurkish(cleanLast).slice(0, 50);
    const displayName = `${cleanFirst} ${cleanLast}`.trim().slice(0, 105);
    setBusyUid(member.uid);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'users', member.uid), {
        firstName: cleanFirst,
        lastName: cleanLast,
        lastNameNormalized: lastNorm,
        displayName,
        updatedAt: serverTimestamp(),
      });

      if (member.role === 'student' && member.schoolId && member.className) {
        await setDoc(doc(db, 'studentDirectory', member.uid), {
          uid: member.uid,
          firstName: cleanFirst,
          lastName: cleanLast,
          lastNameNormalized: lastNorm,
          displayName,
          schoolId: member.schoolId,
          schoolName: member.schoolName,
          className: member.className,
          studentCharacter: member.studentCharacter,
          status: member.status,
          updatedAt: serverTimestamp(),
        });
      }

      const updater = (prev: UserProfile[]) =>
        prev.map((m) =>
          m.uid === member.uid
            ? { ...m, firstName: cleanFirst, lastName: cleanLast, lastNameNormalized: lastNorm, displayName }
            : m
        );
      if (member.role === 'student') setStudents(updater);
      else setParents(updater);

      setEditingUid(null);
      setFeedback({
        kind: 'ok',
        text: tx(`${displayName} güncellendi.`, `${displayName} updated.`, `${displayName} aktualisiert.`),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Bilgiler güncellenemedi.', 'Could not update member.', 'Aktualisierung fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `users/${member.uid}`);
      } catch {
        // logged
      }
    } finally {
      setBusyUid(null);
    }
  };

  const toggleStatus = async (member: UserProfile) => {
    const nextStatus: UserProfile['status'] = member.status === 'active' ? 'disabled' : 'active';
    setBusyUid(member.uid);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'users', member.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (member.role === 'student' && member.schoolId && member.className) {
        await setDoc(doc(db, 'studentDirectory', member.uid), {
          uid: member.uid,
          firstName: member.firstName,
          lastName: member.lastName,
          lastNameNormalized: member.lastNameNormalized,
          displayName: member.displayName,
          schoolId: member.schoolId,
          schoolName: member.schoolName,
          className: member.className,
          studentCharacter: member.studentCharacter,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }

      const updater = (prev: UserProfile[]) =>
        prev.map((m) => (m.uid === member.uid ? { ...m, status: nextStatus } : m));
      if (member.role === 'student') setStudents(updater);
      else setParents(updater);

      setFeedback({
        kind: 'ok',
        text: tx(
          `${member.displayName} ${nextStatus === 'active' ? 'aktifleştirildi' : 'pasifleştirildi'}.`,
          `${member.displayName} ${nextStatus === 'active' ? 'enabled' : 'disabled'}.`,
          `${member.displayName} ${nextStatus === 'active' ? 'aktiviert' : 'deaktiviert'}.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Durum değiştirilemedi.', 'Status update failed.', 'Statusänderung fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `users/${member.uid}`);
      } catch {
        // logged
      }
    } finally {
      setBusyUid(null);
    }
  };

  const updateParentLinks = async (parent: UserProfile, nextLinkedIds: string[]) => {
    const cleanIds = Array.from(new Set(nextLinkedIds)).slice(0, 10);
    setBusyUid(parent.uid);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'users', parent.uid), {
        linkedStudentIds: cleanIds,
        updatedAt: serverTimestamp(),
      });
      setParents((prev) =>
        prev.map((p) => (p.uid === parent.uid ? { ...p, linkedStudentIds: cleanIds } : p))
      );
      setFeedback({
        kind: 'ok',
        text: tx(
          `${parent.displayName} veli-öğrenci eşleştirmesi güncellendi.`,
          `Updated linked students for ${parent.displayName}.`,
          `Verknüpfung für ${parent.displayName} aktualisiert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Eşleştirme güncellenemedi.', 'Could not update link.', 'Verknüpfung fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `users/${parent.uid}`);
      } catch {
        // logged
      }
    } finally {
      setBusyUid(null);
    }
  };

  if (!profile) return null;

  // Legacy teacher without school/class assigned yet
  if (!hasAuthorizedScope) {
    if (isAdmin && profile.role === 'admin') {
      return (
        <section className="rounded-2xl border border-violet-200 bg-white p-6 space-y-2">
          <div className="flex items-center gap-2 text-violet-800">
            <Building2 className="w-5 h-5" />
            <h2 className="text-base font-bold">
              {tx('Sınıfım: Öğrenciler ve Veliler', 'My Class: Students & Parents', 'Meine Klasse')}
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            {tx(
              'Admin hesabınızda belirli bir sınıf tanımlı değil. Tüm okullardaki öğrenci, öğretmen ve velileri Yönetim Paneli sekmesinden yönetebilirsiniz.',
              'Your admin account is not scoped to a single class. Use the Admin Panel tab to manage all schools and users.',
              'Verwende das Verwaltungs-Panel, um alle Schulen und Klassen zu sehen.'
            )}
          </p>
        </section>
      );
    }

    return (
      <section className="rounded-2xl border border-blue-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {tx('Okul ve Sınıf Yetkinizi Tanımlayın', 'Set Your School & Class', 'Schule & Klasse festlegen')}
            </h2>
            <p className="text-xs text-slate-600">
              {tx(
                'Sınıfınızdaki kayıtlı öğrencileri ve velileri görebilmek için okul ve sınıf bilginizi bir kez kaydedin.',
                'Assign your school and class once to view and manage students and parents in your class.',
                'Lege deine Schule und Klasse einmalig fest.'
              )}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
              feedback.kind === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {schools.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            {tx(
              'Henüz sistemde tanımlı okul bulunmuyor. Okul tanımlaması yalnızca admin tarafından yapılabilir. Yöneticiniz okul eklediğinde buradan seçebilirsiniz.',
              'No schools are defined yet. Only administrators can define schools.',
              'Noch keine Schulen definiert. Nur Administratoren können Schulen anlegen.'
            )}
          </div>
        ) : (
          <form onSubmit={handleSaveSetup} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {tx('Tanımlı Okul', 'School Name', 'Schulname')}
                </label>
                <select
                  required
                  value={setupSchoolId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSetupSchoolId(nextId);
                    const found = schools.find((s) => s.id === nextId);
                    if (found?.classes[0]) setSetupClassName(found.classes[0]);
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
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
                  value={setupClassName}
                  onChange={(e) => setSetupClassName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                >
                  {(schools.find((s) => s.id === setupSchoolId)?.classes.length
                    ? schools.find((s) => s.id === setupSchoolId)!.classes
                    : STANDARD_CLASS_OPTIONS
                  ).map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSetup}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {savingSetup
                ? tx('Kaydediliyor...', 'Saving...', 'Speichern...')
                : tx('Okul ve Sınıfı Kaydet', 'Save School & Class', 'Speichern')}
            </button>
          </form>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">
              {tx('Sınıfım: Öğrenciler ve Veliler', 'My Class: Students & Parents', 'Meine Klasse: Schüler & Eltern')}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
              <Building2 className="w-3 h-3" />
              <span>{profile.schoolName} · {profile.className}</span>
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {tx(
              'Yalnızca yetkili olduğunuz okul ve sınıfa kayıtlı öğrencileri ve velileri görüntüleyip yönetebilirsiniz.',
              'Showing only students and parents registered in your authorized school and class.',
              'Zeigt nur Schüler und Eltern deiner autorisierten Schule und Klasse.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setSubTab('students')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                subTab === 'students' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tx('Öğrenciler', 'Students', 'Schüler')} ({students.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('parents')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                subTab === 'parents' ? 'bg-white text-amber-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tx('Veliler', 'Parents', 'Eltern')} ({parents.length})
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchClassMembers()}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 inline-flex items-center justify-center text-slate-600 cursor-pointer disabled:opacity-50"
            title={tx('Yenile', 'Refresh', 'Aktualisieren')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            feedback.kind === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tx('Ad, soyad veya e-posta ara...', 'Search first name, last name, email...', 'Suchen...')}
          className="w-full min-h-[42px] rounded-xl border border-slate-200 pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
        />
      </div>

      {/* Roster Body */}
      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">
          {tx('Sınıf kayıtları yükleniyor...', 'Loading class records...', 'Lade Daten...')}
        </div>
      ) : subTab === 'students' ? (
        filteredStudents.length === 0 ? (
          <div className="py-10 rounded-xl border border-dashed border-slate-200 text-center space-y-1 px-4">
            <p className="text-sm font-semibold text-slate-700">
              {tx('Bu sınıfta henüz kayıtlı öğrenci bulunmuyor.', 'No students registered in this class yet.', 'Noch keine Schüler in dieser Klasse.')}
            </p>
            <p className="text-xs text-slate-500">
              {tx(
                `Öğrenciler kayıt ekranında "${profile.schoolName}" ve "${profile.className}" seçtiğinde burada otomatik listelenir.`,
                `Students will appear here automatically when they select "${profile.schoolName}" and "${profile.className}" during registration.`,
                `Schüler erscheinen hier, sobald sie "${profile.schoolName}" · "${profile.className}" wählen.`
              )}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredStudents.map((stu) => {
              const isEditing = editingUid === stu.uid;
              const isBusy = busyUid === stu.uid;
              const linkedParents = parents.filter(
                (p) =>
                  p.linkedStudentIds.includes(stu.uid) ||
                  (p.lastNameNormalized && p.lastNameNormalized === stu.lastNameNormalized)
              );

              return (
                <div
                  key={stu.uid}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 p-0.5 shrink-0 flex items-end justify-center overflow-hidden">
                      <img
                        src={getCharacterSprite(stu.studentCharacter, 'front')}
                        alt={stu.displayName}
                        className="w-full h-full object-contain object-bottom"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md">
                          <input
                            type="text"
                            value={editFirst}
                            onChange={(e) => setEditFirst(e.target.value)}
                            placeholder={tx('Adı', 'First Name', 'Vorname')}
                            className="min-h-[38px] rounded-lg border border-blue-300 px-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                          <input
                            type="text"
                            value={editLast}
                            onChange={(e) => setEditLast(e.target.value)}
                            placeholder={tx('Soyadı', 'Last Name', 'Nachname')}
                            className="min-h-[38px] rounded-lg border border-blue-300 px-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900">
                            {stu.firstName}
                          </span>
                          <span className="text-sm font-bold text-slate-700">
                            {stu.lastName}
                          </span>
                          {stu.status === 'disabled' && (
                            <span className="px-2 py-0.5 rounded-md border border-red-200 bg-red-50 text-red-700 text-[10px] font-semibold">
                              {tx('Pasif', 'Disabled', 'Deaktiviert')}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                        <span className="truncate">{stu.email}</span>
                        {linkedParents.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            <Link2 className="w-3 h-3" />
                            <span>
                              {tx('Veli', 'Parent', 'Eltern')}: {linkedParents.map((p) => `${p.firstName} ${p.lastName}`).join(', ')}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void saveNameEdit(stu)}
                          className="min-h-[38px] px-3 rounded-lg bg-blue-600 text-xs font-semibold text-white inline-flex items-center gap-1 hover:bg-blue-700 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{tx('Kaydet', 'Save', 'Speichern')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingUid(null)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{tx('İptal', 'Cancel', 'Abbrechen')}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(stu)}
                          className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{tx('Ad/Soyad Düzenle', 'Edit Name', 'Bearbeiten')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void toggleStatus(stu)}
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                            stu.status === 'active'
                              ? 'border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:text-red-700'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          {stu.status === 'active' ? (
                            <>
                              <UserX className="w-3.5 h-3.5" />
                              <span>{tx('Pasifleştir', 'Disable', 'Sperren')}</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{tx('Aktifleştir', 'Enable', 'Aktivieren')}</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredParents.length === 0 ? (
        <div className="py-10 rounded-xl border border-dashed border-slate-200 text-center space-y-1 px-4">
          <p className="text-sm font-semibold text-slate-700">
            {tx('Bu sınıfta henüz kayıtlı veli bulunmuyor.', 'No parents registered in this class yet.', 'Noch keine Eltern in dieser Klasse.')}
          </p>
          <p className="text-xs text-slate-500">
            {tx(
              'Veliler kayıt olurken okul, sınıf ve soyadı bilgisini girdiğinde aynı soyadındaki öğrencilerle otomatik eşleşir.',
              'When parents register with matching school, class, and surname, they automatically pair with their student.',
              'Eltern werden automatisch über den Nachnamen mit Schülern verknüpft.'
            )}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredParents.map((par) => {
            const isEditing = editingUid === par.uid;
            const isBusy = busyUid === par.uid;
            const unlinkedStudents = students.filter(
              (s) => !par.linkedStudentIds.includes(s.uid)
            );

            return (
              <div key={par.uid} className="py-4 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md">
                        <input
                          type="text"
                          value={editFirst}
                          onChange={(e) => setEditFirst(e.target.value)}
                          placeholder={tx('Adı', 'First Name', 'Vorname')}
                          className="min-h-[38px] rounded-lg border border-blue-300 px-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                        <input
                          type="text"
                          value={editLast}
                          onChange={(e) => setEditLast(e.target.value)}
                          placeholder={tx('Soyadı', 'Last Name', 'Nachname')}
                          className="min-h-[38px] rounded-lg border border-blue-300 px-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-900">{par.firstName}</span>
                        <span className="text-sm font-bold text-slate-700">{par.lastName}</span>
                        <span className="px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-[10px] font-semibold">
                          {tx('Veli', 'Parent', 'Eltern')}
                        </span>
                        {par.status === 'disabled' && (
                          <span className="px-2 py-0.5 rounded-md border border-red-200 bg-red-50 text-red-700 text-[10px] font-semibold">
                            {tx('Pasif', 'Disabled', 'Deaktiviert')}
                          </span>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-slate-500 mt-0.5">{par.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void saveNameEdit(par)}
                          className="min-h-[38px] px-3 rounded-lg bg-blue-600 text-xs font-semibold text-white inline-flex items-center gap-1 hover:bg-blue-700 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{tx('Kaydet', 'Save', 'Speichern')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingUid(null)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{tx('İptal', 'Cancel', 'Abbrechen')}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(par)}
                          className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{tx('Ad/Soyad Düzenle', 'Edit Name', 'Bearbeiten')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void toggleStatus(par)}
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                            par.status === 'active'
                              ? 'border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:text-red-700'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          {par.status === 'active' ? (
                            <>
                              <UserX className="w-3.5 h-3.5" />
                              <span>{tx('Pasifleştir', 'Disable', 'Sperren')}</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{tx('Aktifleştir', 'Enable', 'Aktivieren')}</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Linked Student Chips & Manual Pairing Control */}
                <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-1">
                  <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>{tx('Eşleşen Öğrenci:', 'Linked Student:', 'Verknüpft:')}</span>
                  </span>

                  {par.linkedStudentIds.length === 0 ? (
                    <span className="text-[11px] text-amber-700 font-medium inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>{tx('Henüz eşleşme yok', 'No student linked yet', 'Noch nicht verknüpft')}</span>
                    </span>
                  ) : (
                    par.linkedStudentIds.map((stuId) => {
                      const stu = studentMap.get(stuId);
                      if (!stu) return null;
                      return (
                        <span
                          key={stuId}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-900"
                        >
                          <span>{stu.firstName} {stu.lastName}</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void updateParentLinks(
                                par,
                                par.linkedStudentIds.filter((id) => id !== stuId)
                              )
                            }
                            aria-label="Remove link"
                            className="text-emerald-700 hover:text-red-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      );
                    })
                  )}

                  {unlinkedStudents.length > 0 && (
                    <select
                      aria-label={tx('Öğrenci eşleştir', 'Link student', 'Schüler verknüpfen')}
                      defaultValue=""
                      disabled={isBusy}
                      onChange={(e) => {
                        const chosenId = e.target.value;
                        e.target.value = '';
                        if (chosenId) {
                          void updateParentLinks(par, [...par.linkedStudentIds, chosenId]);
                        }
                      }}
                      className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-600"
                    >
                      <option value="">{tx('+ Öğrenci Eşleştir', '+ Link Student', '+ Schüler verknüpfen')}</option>
                      {unlinkedStudents.map((s) => {
                        const sameSurname =
                          par.lastNameNormalized &&
                          s.lastNameNormalized === par.lastNameNormalized;
                        return (
                          <option key={s.uid} value={s.uid}>
                            {sameSurname ? '★ ' : ''}
                            {s.firstName} {s.lastName}
                            {sameSurname ? ` (${tx('Soyadı eşleşti', 'Surname match', 'Nachname passt')})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
