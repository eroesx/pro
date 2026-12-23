import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  KeyRound,
  Link2,
  Pencil,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  UserCheck,
  UserPlus,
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
} from 'firebase/firestore';
import { formatFirebaseAuthError, useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Language,
  NavTab,
  RoleBadgeColor,
  RoleDefinition,
  RolePermissions,
  TeacherCharacterId,
  UserProfile,
  UserRole,
} from '../types';
import { getCharacterSprite, normalizeCompanionBase } from '../utils/characterAssets';
import {
  ALL_ROLES,
  DEFAULT_ROLE_DEFINITIONS,
  getTeacherSprite,
  PERMISSION_KEYS,
  ROLE_BADGE_STYLES,
} from '../utils/roleDefaults';
import {
  GRADES_WITH_CLASSES,
  normalizeClassName,
  normalizeTurkish,
  splitFullName,
} from '../utils/schoolDirectory';
import { AdminCreateUserCard } from './AdminCreateUserCard';
import { AdminLibraryManager } from './AdminLibraryManager';
import { AdminSchoolsManager } from './AdminSchoolsManager';

interface AdminPanelViewProps {
  language: Language;
}

const ALL_TABS: ReadonlyArray<{ id: NavTab; label: { tr: string; en: string; de: string } }> = [
  { id: 'learn', label: { tr: 'Öğrenme Yolu', en: 'Learning Path', de: 'Lernpfad' } },
  { id: 'progress', label: { tr: 'İlerleme & Rozet', en: 'Progress & Badges', de: 'Fortschritt' } },
  { id: 'character', label: { tr: 'Karakter', en: 'Character', de: 'Figur' } },
  { id: 'teacher', label: { tr: 'Öğretmen Paneli', en: 'Teacher Panel', de: 'Lehrer-Panel' } },
  { id: 'parent', label: { tr: 'Veli Paneli', en: 'Parent Panel', de: 'Eltern-Panel' } },
  { id: 'admin', label: { tr: 'Yönetim Paneli', en: 'Admin Panel', de: 'Verwaltung' } },
];

const BADGE_COLORS: RoleBadgeColor[] = ['emerald', 'cobalt', 'amber', 'rose', 'violet'];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ language }) => {
  const { user, profile: myProfile, schools, roleDefinitions, sendPasswordReset, isAdmin } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'users' | 'schools' | 'library' | 'roles'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [resettingUid, setResettingUid] = useState<string | null>(null);

  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [editFirst, setEditFirst] = useState('');
  const [editLast, setEditLast] = useState('');
  const [editSchoolId, setEditSchoolId] = useState('');
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editClassName, setEditClassName] = useState('');

  const [selectedRoleId, setSelectedRoleId] = useState<UserRole>('student');
  const [roleDraft, setRoleDraft] = useState<RoleDefinition>(roleDefinitions.student);
  const [savingRole, setSavingRole] = useState(false);

  const tx = (tr: string, en: string, de: string) =>
    language === 'en' ? en : language === 'de' ? de : tr;

  useEffect(() => {
    setRoleDraft(roleDefinitions[selectedRoleId] ?? DEFAULT_ROLE_DEFINITIONS[selectedRoleId]);
  }, [selectedRoleId, roleDefinitions]);

  useEffect(() => {
    let active = true;
    async function fetchUsers() {
      if (!isAdmin) {
        if (active) setLoadingUsers(false);
        return;
      }
      setLoadingUsers(true);
      try {
        const snap = await getDocs(query(collection(db, 'users'), limit(100)));
        if (!active) return;
        const list: UserProfile[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          const rawRole = String(d.role ?? 'student') as UserRole;
          const safeRole: UserRole = ALL_ROLES.includes(rawRole) ? rawRole : 'student';
          const rawTc = String(d.teacherCharacter ?? 'none') as TeacherCharacterId;
          const fallbackDisplay = String(d.displayName ?? 'Kullanıcı');
          const split = splitFullName(fallbackDisplay);
          const firstName = String(d.firstName ?? split.firstName).trim() || split.firstName;
          const lastName = String(d.lastName ?? split.lastName).trim() || split.lastName;
          list.push({
            uid: String(d.uid ?? docSnap.id),
            email: String(d.email ?? ''),
            firstName,
            lastName,
            lastNameNormalized: String(d.lastNameNormalized ?? normalizeTurkish(lastName)),
            displayName: `${firstName} ${lastName}`.trim(),
            role: safeRole,
            status: d.status === 'disabled' ? 'disabled' : 'active',
            studentCharacter: normalizeCompanionBase(String(d.studentCharacter ?? 'cat')),
            teacherCharacter: rawTc === 'male' || rawTc === 'female' ? rawTc : 'none',
            schoolId: String(d.schoolId ?? ''),
            schoolName: String(d.schoolName ?? ''),
            className: String(d.className ?? ''),
            linkedStudentIds: Array.isArray(d.linkedStudentIds)
              ? d.linkedStudentIds.map(String).slice(0, 10)
              : [],
          });
        });
        list.sort(
          (a, b) =>
            a.schoolName.localeCompare(b.schoolName, 'tr') ||
            a.lastName.localeCompare(b.lastName, 'tr') ||
            a.firstName.localeCompare(b.firstName, 'tr')
        );
        setUsers(list);
      } catch (error) {
        if (active) {
          setFeedback({
            kind: 'err',
            text: tx(
              'Kullanıcı listesi yüklenemedi. Admin yetkinizi ve e-posta doğrulamanızı kontrol edin.',
              'Could not load users. Verify your admin access.',
              'Nutzerliste konnte nicht geladen werden.'
            ),
          });
        }
        try {
          handleFirestoreError(error, OperationType.LIST, 'users');
        } catch {
          // already logged
        }
      } finally {
        if (active) setLoadingUsers(false);
      }
    }
    void fetchUsers();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const counts = useMemo(() => {
    const c = { total: users.length, student: 0, teacher: 0, parent: 0, admin: 0 };
    for (const u of users) {
      c[u.role] += 1;
    }
    return c;
  }, [users]);

  const availableSchools = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of users) {
      if (u.schoolId && u.schoolName) {
        map.set(u.schoolId, u.schoolName);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchText.trim().toLocaleLowerCase('tr-TR');
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (schoolFilter !== 'all' && u.schoolId !== schoolFilter) return false;
      if (!q) return true;
      return (
        u.firstName.toLocaleLowerCase('tr-TR').includes(q) ||
        u.lastName.toLocaleLowerCase('tr-TR').includes(q) ||
        u.displayName.toLocaleLowerCase('tr-TR').includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.schoolName.toLocaleLowerCase('tr-TR').includes(q) ||
        u.className.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [users, searchText, roleFilter, schoolFilter]);

  const startEditUser = (u: UserProfile) => {
    setEditingUid(u.uid);
    setEditFirst(u.firstName);
    setEditLast(u.lastName);
    setEditSchoolId(u.schoolId);
    setEditSchoolName(u.schoolName);
    setEditClassName(u.className);
    setFeedback(null);
  };

  const handleSaveUserDetails = async (target: UserProfile) => {
    if (!user) return;
    const cleanFirst = editFirst.trim().slice(0, 50);
    const cleanLast = editLast.trim().slice(0, 50);
    if (!cleanFirst || !cleanLast) {
      setFeedback({
        kind: 'err',
        text: tx('Ad ve soyad alanları zorunludur.', 'First and last name are required.', 'Vor- und Nachname erforderlich.'),
      });
      return;
    }

    const lastNorm = normalizeTurkish(cleanLast).slice(0, 50);
    const displayName = `${cleanFirst} ${cleanLast}`.trim().slice(0, 105);
    const selectedSchool = schools.find((s) => s.id === editSchoolId);
    const cleanSchoolId = selectedSchool ? selectedSchool.id : editSchoolId.trim().slice(0, 100);
    const cleanSchoolName = (selectedSchool ? selectedSchool.name : editSchoolName).trim().slice(0, 100);
    const cleanClass = editClassName.trim() ? normalizeClassName(editClassName) : '';

    setSavingId(target.uid);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        firstName: cleanFirst,
        lastName: cleanLast,
        lastNameNormalized: lastNorm,
        displayName,
        schoolId: cleanSchoolId,
        schoolName: cleanSchoolName,
        className: cleanClass,
        updatedAt: serverTimestamp(),
      });

      if (target.role === 'student' && cleanSchoolId && cleanSchoolName && cleanClass) {
        await setDoc(doc(db, 'studentDirectory', target.uid), {
          uid: target.uid,
          firstName: cleanFirst,
          lastName: cleanLast,
          lastNameNormalized: lastNorm,
          displayName,
          schoolId: cleanSchoolId,
          schoolName: cleanSchoolName,
          className: cleanClass,
          studentCharacter: target.studentCharacter,
          status: target.status,
          updatedAt: serverTimestamp(),
        });
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? {
                ...u,
                firstName: cleanFirst,
                lastName: cleanLast,
                lastNameNormalized: lastNorm,
                displayName,
                schoolId: cleanSchoolId,
                schoolName: cleanSchoolName,
                className: cleanClass,
              }
            : u
        )
      );
      setEditingUid(null);
      setFeedback({
        kind: 'ok',
        text: tx(`${displayName} bilgileri kaydedildi.`, `${displayName} details saved.`, `${displayName} gespeichert.`),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Kullanıcı bilgileri güncellenemedi.', 'Could not update details.', 'Aktualisierung fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
      } catch {
        // logged
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleUpdateUser = async (
    target: UserProfile,
    patch: Partial<Pick<UserProfile, 'role' | 'status' | 'teacherCharacter'>>
  ) => {
    if (!user) return;
    setFeedback(null);
    setSavingId(target.uid);
    const nextRole = patch.role ?? target.role;
    const nextStatus = patch.status ?? target.status;
    const nextTeacherChar: TeacherCharacterId =
      nextRole === 'teacher'
        ? patch.teacherCharacter && patch.teacherCharacter !== 'none'
          ? patch.teacherCharacter
          : target.teacherCharacter !== 'none'
            ? target.teacherCharacter
            : 'female'
        : patch.teacherCharacter ?? target.teacherCharacter;

    try {
      await updateDoc(doc(db, 'users', target.uid), {
        role: nextRole,
        status: nextStatus,
        teacherCharacter: nextTeacherChar,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? { ...u, role: nextRole, status: nextStatus, teacherCharacter: nextTeacherChar }
            : u
        )
      );
      setFeedback({
        kind: 'ok',
        text: tx(
          `${target.displayName} güncellendi.`,
          `${target.displayName} updated.`,
          `${target.displayName} aktualisiert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Güncelleme başarısız oldu.', 'Update failed.', 'Aktualisierung fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
      } catch {
        // logged
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleSendPasswordReset = async (target: UserProfile) => {
    if (!target.email) return;
    setFeedback(null);
    setResettingUid(target.uid);
    try {
      await sendPasswordReset(target.email);
      setFeedback({
        kind: 'ok',
        text: tx(
          `${target.displayName} (${target.email}) adresine parola sıfırlama bağlantısı gönderildi.`,
          `Sent password reset email to ${target.displayName} (${target.email}).`,
          `Link zum Zurücksetzen wurde an ${target.email} gesendet.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: formatFirebaseAuthError(error, language),
      });
    } finally {
      setResettingUid(null);
    }
  };

  const handleTogglePermission = (key: keyof RolePermissions) => {
    if (selectedRoleId === 'admin' && (key === 'canManageUsers' || key === 'canEditRoles')) {
      return;
    }
    setRoleDraft((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  };

  const handleToggleTab = (tabId: NavTab) => {
    if (selectedRoleId === 'admin' && tabId === 'admin') return;
    setRoleDraft((prev) => {
      const exists = prev.allowedTabs.includes(tabId);
      if (exists && prev.allowedTabs.length <= 1) return prev;
      const nextTabs = exists
        ? prev.allowedTabs.filter((id) => id !== tabId)
        : [...prev.allowedTabs, tabId];
      return { ...prev, allowedTabs: nextTabs };
    });
  };

  const handleSaveRole = async () => {
    if (!user) return;
    setFeedback(null);
    setSavingRole(true);

    const safeTabs: NavTab[] =
      selectedRoleId === 'admin'
        ? Array.from(new Set<NavTab>([...roleDraft.allowedTabs, 'admin']))
        : roleDraft.allowedTabs.length > 0
          ? roleDraft.allowedTabs
          : ['learn'];

    const safePerms: RolePermissions =
      selectedRoleId === 'admin'
        ? { ...roleDraft.permissions, canManageUsers: true, canEditRoles: true }
        : roleDraft.permissions;

    const payload = {
      id: selectedRoleId,
      label: {
        tr: roleDraft.label.tr.trim().slice(0, 60) || DEFAULT_ROLE_DEFINITIONS[selectedRoleId].label.tr,
        en: roleDraft.label.en.trim().slice(0, 60) || DEFAULT_ROLE_DEFINITIONS[selectedRoleId].label.en,
        de: roleDraft.label.de.trim().slice(0, 60) || DEFAULT_ROLE_DEFINITIONS[selectedRoleId].label.de,
      },
      description: {
        tr:
          roleDraft.description.tr.trim().slice(0, 300) ||
          DEFAULT_ROLE_DEFINITIONS[selectedRoleId].description.tr,
        en:
          roleDraft.description.en.trim().slice(0, 300) ||
          DEFAULT_ROLE_DEFINITIONS[selectedRoleId].description.en,
        de:
          roleDraft.description.de.trim().slice(0, 300) ||
          DEFAULT_ROLE_DEFINITIONS[selectedRoleId].description.de,
      },
      allowedTabs: safeTabs,
      permissions: safePerms,
      badgeColor: roleDraft.badgeColor,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    };

    try {
      await setDoc(doc(db, 'roleDefinitions', selectedRoleId), payload);
      setFeedback({
        kind: 'ok',
        text: tx(
          `"${payload.label.tr}" rolü kaydedildi ve tüm oturumlara anında uygulandı.`,
          `Role "${payload.label.en}" saved and applied live.`,
          `Rolle "${payload.label.de}" gespeichert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Rol kaydedilemedi.', 'Failed to save role.', 'Rolle konnte nicht gespeichert werden.'),
      });
      try {
        handleFirestoreError(error, OperationType.WRITE, `roleDefinitions/${selectedRoleId}`);
      } catch {
        // logged
      }
    } finally {
      setSavingRole(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center space-y-2">
        <ShieldCheck className="w-8 h-8 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">
          {tx('Yetkisiz Erişim', 'Access Denied', 'Zugriff verweigert')}
        </h2>
        <p className="text-sm text-slate-600">
          {tx(
            'Yönetim Paneli yalnızca admin rolüne sahip kullanıcılar tarafından görüntülenebilir.',
            'The Admin Panel is strictly restricted to administrators.',
            'Das Verwaltungs-Panel ist nur für Administratoren sichtbar.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="rounded-2xl border border-violet-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-violet-600" />
            <h1 className="text-xl font-bold text-slate-900">
              {tx('Yönetim Paneli', 'Admin Management Panel', 'Verwaltungs-Panel')}
            </h1>
          </div>
          <p className="text-xs text-slate-600">
            {tx(
              'Kullanıcı hesaplarını yönetin ve Öğrenci, Öğretmen, Veli, Admin rollerinin içerik ve yetkilerini düzenleyin.',
              'Manage user accounts and customize permissions for Student, Teacher, Parent, and Admin roles.',
              'Verwalte Benutzerkonten und passe alle Rolleninhalte und Rechte an.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('users')}
            className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'users'
                ? 'bg-white text-violet-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{tx('Kullanıcılar', 'Users', 'Benutzer')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('schools')}
            className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'schools'
                ? 'bg-white text-blue-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>{tx('Okul & Sınıf', 'Schools & Classes', 'Schulen & Klassen')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('library')}
            className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'library'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{tx('Kütüphane', 'Library', 'Bibliothek')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('roles')}
            className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'roles'
                ? 'bg-white text-violet-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>{tx('Roller & Yetkiler', 'Roles & Permissions', 'Rollen & Rechte')}</span>
          </button>
        </div>
      </div>

      {activeSubTab !== 'schools' && activeSubTab !== 'library' && feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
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

      {activeSubTab === 'users' ? (
        <div className="space-y-4">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: tx('Toplam', 'Total', 'Gesamt'), value: counts.total, color: 'text-slate-900' },
              { label: roleDefinitions.student.label[language], value: counts.student, color: 'text-emerald-700' },
              { label: roleDefinitions.teacher.label[language], value: counts.teacher, color: 'text-blue-700' },
              { label: roleDefinitions.parent.label[language], value: counts.parent, color: 'text-amber-700' },
              { label: roleDefinitions.admin.label[language], value: counts.admin, color: 'text-violet-700' },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">{kpi.label}</p>
                <p className={`text-2xl font-mono font-bold tabular-nums mt-0.5 ${kpi.color}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Create New Account Card */}
          {showCreateUser && (
            <AdminCreateUserCard
              language={language}
              onClose={() => setShowCreateUser(false)}
              onCreated={(createdUser, summaryMessage) => {
                setUsers((prev) =>
                  [createdUser, ...prev].sort(
                    (a, b) =>
                      a.schoolName.localeCompare(b.schoolName, 'tr') ||
                      a.lastName.localeCompare(b.lastName, 'tr') ||
                      a.firstName.localeCompare(b.firstName, 'tr')
                  )
                );
                setFeedback({ kind: 'ok', text: summaryMessage });
                setShowCreateUser(false);
              }}
            />
          )}

          {/* Search & Filter */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={tx('Ad, soyad, okul, sınıf veya e-posta...', 'Search name, school, class, email...', 'Suchen...')}
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3.5 min-h-[42px] text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>

                {availableSchools.length > 0 && (
                  <select
                    aria-label={tx('Okula göre filtrele', 'Filter by school', 'Nach Schule filtern')}
                    value={schoolFilter}
                    onChange={(e) => setSchoolFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 min-h-[42px] text-xs font-semibold text-slate-700 focus:outline-none focus:border-violet-600"
                  >
                    <option value="all">{tx('Tüm Okullar', 'All Schools', 'Alle Schulen')}</option>
                    {availableSchools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', ...ALL_ROLES] as const).map((rf) => {
                  const active = roleFilter === rf;
                  return (
                    <button
                      key={rf}
                      type="button"
                      onClick={() => setRoleFilter(rf)}
                      className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-violet-600 bg-violet-50 text-violet-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {rf === 'all' ? tx('Tümü', 'All', 'Alle') : roleDefinitions[rf].label[language]}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateUser((v) => !v);
                    setFeedback(null);
                  }}
                  className="min-h-[38px] px-3.5 rounded-lg bg-violet-600 text-xs font-semibold text-white hover:bg-violet-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{tx('Yeni Hesap', 'New Account', 'Neues Konto')}</span>
                </button>
              </div>
            </div>

            {loadingUsers ? (
              <div className="py-12 text-center text-sm text-slate-500">
                {tx('Kullanıcılar yükleniyor...', 'Loading users...', 'Lade Benutzer...')}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                {tx('Eşleşen kullanıcı bulunamadı.', 'No matching users found.', 'Keine Benutzer gefunden.')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === myProfile?.uid;
                  const roleDef = roleDefinitions[u.role];
                  const badge = ROLE_BADGE_STYLES[roleDef.badgeColor];
                  const avatarSrc =
                    u.role === 'teacher'
                      ? getTeacherSprite(u.teacherCharacter)
                      : getCharacterSprite(u.studentCharacter, 'front');

                  return (
                    <div key={u.uid} className="py-3.5 space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                              src={avatarSrc}
                              alt={u.displayName}
                              className="w-full h-full object-contain object-bottom"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {u.firstName} <span className="text-slate-700">{u.lastName}</span>
                              </p>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${badge.bg} ${badge.text} ${badge.border}`}
                              >
                                {roleDef.label[language]}
                              </span>
                              {u.status === 'disabled' && (
                                <span className="px-2 py-0.5 rounded-md border border-red-200 bg-red-50 text-red-700 text-[10px] font-semibold">
                                  {tx('Pasif', 'Disabled', 'Deaktiviert')}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                              <span className="truncate">{u.email}</span>
                              {(u.schoolName || u.className) && (
                                <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  <Building2 className="w-3 h-3 text-slate-500" />
                                  <span>
                                    {[u.schoolName, u.className].filter(Boolean).join(' · ')}
                                  </span>
                                </span>
                              )}
                              {u.role === 'parent' && u.linkedStudentIds.length > 0 && (
                                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  <Link2 className="w-3 h-3" />
                                  <span>
                                    {u.linkedStudentIds.length} {tx('öğrenci', 'student(s)', 'Schüler')}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              editingUid === u.uid ? setEditingUid(null) : startEditUser(u)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 min-h-[38px] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{tx('Düzenle', 'Edit', 'Bearbeiten')}</span>
                          </button>

                          <button
                            type="button"
                            disabled={resettingUid === u.uid || !u.email}
                            onClick={() => void handleSendPasswordReset(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 min-h-[38px] text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer disabled:opacity-50"
                            title={tx(
                              'Kullanıcının e-posta adresine güvenli parola sıfırlama bağlantısı gönder',
                              'Send a secure password reset email to this user',
                              'Sicheren Passwort-Reset-Link senden'
                            )}
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>
                              {resettingUid === u.uid
                                ? tx('Gönderiliyor...', 'Sending...', 'Senden...')
                                : tx('Parola Sıfırla', 'Reset Password', 'Passwort')}
                            </span>
                          </button>

                          <select
                            aria-label={tx('Rol seç', 'Select role', 'Rolle wählen')}
                            value={u.role}
                            disabled={savingId === u.uid || isSelf}
                            onChange={(e) =>
                              void handleUpdateUser(u, { role: e.target.value as UserRole })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 min-h-[38px] text-xs font-semibold text-slate-800 focus:outline-none focus:border-violet-600 disabled:opacity-50"
                          >
                            {ALL_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {roleDefinitions[r].label[language]}
                              </option>
                            ))}
                          </select>

                          {u.role === 'teacher' && (
                            <select
                              aria-label={tx('Öğretmen karakteri', 'Teacher character', 'Lehrer-Figur')}
                              value={u.teacherCharacter === 'male' ? 'male' : 'female'}
                              disabled={savingId === u.uid}
                              onChange={(e) =>
                                void handleUpdateUser(u, {
                                  teacherCharacter: e.target.value as TeacherCharacterId,
                                })
                              }
                              className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 min-h-[38px] text-xs font-semibold text-blue-900 focus:outline-none focus:border-blue-600"
                            >
                              <option value="female">{tx('Kadın Öğretmen', 'Female', 'Lehrerin')}</option>
                              <option value="male">{tx('Erkek Öğretmen', 'Male', 'Lehrer')}</option>
                            </select>
                          )}

                          <button
                            type="button"
                            disabled={savingId === u.uid || isSelf}
                            onClick={() =>
                              void handleUpdateUser(u, {
                                status: u.status === 'active' ? 'disabled' : 'active',
                              })
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-3 min-h-[38px] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              u.status === 'active'
                                ? 'border-slate-200 bg-white text-slate-700 hover:border-red-300 hover:text-red-700'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            {u.status === 'active' ? (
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
                        </div>
                      </div>

                      {editingUid === u.uid && (
                        <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700">
                              {tx('Adı', 'First Name', 'Vorname')}
                            </label>
                            <input
                              type="text"
                              value={editFirst}
                              onChange={(e) => setEditFirst(e.target.value)}
                              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:outline-none focus:border-violet-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700">
                              {tx('Soyadı', 'Last Name', 'Nachname')}
                            </label>
                            <input
                              type="text"
                              value={editLast}
                              onChange={(e) => setEditLast(e.target.value)}
                              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:outline-none focus:border-violet-600"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700">
                              {tx('Okul', 'School', 'Schule')}
                            </label>
                            <select
                              value={editSchoolId}
                              onChange={(e) => {
                                const nextId = e.target.value;
                                setEditSchoolId(nextId);
                                const found = schools.find((s) => s.id === nextId);
                                setEditSchoolName(found ? found.name : nextId === u.schoolId ? u.schoolName : '');
                              }}
                              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:outline-none focus:border-violet-600"
                            >
                              <option value="">{tx('Okul seçin', 'Select school', 'Schule wählen')}</option>
                              {u.schoolId && !schools.some((s) => s.id === u.schoolId) && (
                                <option value={u.schoolId}>{u.schoolName || u.schoolId}</option>
                              )}
                              {schools.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-semibold text-slate-700">
                              {tx('Sınıf (1–4. Sınıf)', 'Class (1–4)', 'Klasse (1–4)')}
                            </label>
                            <select
                              value={editClassName}
                              onChange={(e) => setEditClassName(e.target.value)}
                              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:outline-none focus:border-violet-600"
                            >
                              <option value="">{tx('Sınıf seçin', 'Select class', 'Wählen')}</option>
                              {GRADES_WITH_CLASSES.map((g) => (
                                <optgroup key={g.grade} label={g.label[language]}>
                                  {g.classes.map((cls) => (
                                    <option key={cls} value={cls}>
                                      {cls}
                                    </option>
                                  ))}
                                </optgroup>
                              ))}
                            </select>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={savingId === u.uid}
                              onClick={() => void handleSaveUserDetails(u)}
                              className="flex-1 min-h-[38px] rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white hover:bg-violet-700 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{tx('Kaydet', 'Save', 'Speichern')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUid(null)}
                              className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 inline-flex items-center justify-center cursor-pointer"
                              aria-label="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : activeSubTab === 'schools' ? (
        <AdminSchoolsManager language={language} />
      ) : activeSubTab === 'library' ? (
        <AdminLibraryManager language={language} />
      ) : (
        /* Roles & Permissions Editor */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Role Picker Column */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-500 px-1 uppercase tracking-wide">
              {tx('Düzenlenecek Rolü Seç', 'Select Role to Edit', 'Rolle wählen')}
            </p>
            {ALL_ROLES.map((roleId) => {
              const def = roleDefinitions[roleId];
              const badge = ROLE_BADGE_STYLES[def.badgeColor];
              const active = selectedRoleId === roleId;
              return (
                <button
                  key={roleId}
                  type="button"
                  onClick={() => {
                    setSelectedRoleId(roleId);
                    setFeedback(null);
                  }}
                  className={`w-full rounded-xl border-2 p-3.5 text-left transition-colors cursor-pointer space-y-1 ${
                    active
                      ? 'border-violet-600 bg-violet-50/60'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{def.label[language]}</span>
                    <span className={`w-2.5 h-2.5 rounded-full ${badge.dot}`} />
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                    {def.description[language]}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Role Editor Form */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {roleDraft.label[language]}
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">id: {selectedRoleId}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRoleDraft(DEFAULT_ROLE_DEFINITIONS[selectedRoleId])}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 min-h-[40px] text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tx('Varsayılan', 'Defaults', 'Standard')}</span>
                </button>
                <button
                  type="button"
                  disabled={savingRole}
                  onClick={() => void handleSaveRole()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 min-h-[40px] text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingRole ? tx('Kaydediliyor...', 'Saving...', 'Speichern...') : tx('Değişiklikleri Kaydet', 'Save Role', 'Speichern')}
                  </span>
                </button>
              </div>
            </div>

            {/* Localized Role Names */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['tr', 'en', 'de'] as Language[]).map((lang) => (
                <div key={lang} className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {tx('Rol Adı', 'Role Title', 'Rollenname')} ({lang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={roleDraft.label[lang]}
                    onChange={(e) =>
                      setRoleDraft((prev) => ({
                        ...prev,
                        label: { ...prev.label, [lang]: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 min-h-[42px] text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
              ))}
            </div>

            {/* Localized Descriptions */}
            <div className="space-y-3">
              {(['tr', 'en', 'de'] as Language[]).map((lang) => (
                <div key={lang} className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {tx('Rol Açıklaması', 'Role Description', 'Beschreibung')} ({lang.toUpperCase()})
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={roleDraft.description[lang]}
                    onChange={(e) =>
                      setRoleDraft((prev) => ({
                        ...prev,
                        description: { ...prev.description, [lang]: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
              ))}
            </div>

            {/* Badge Color */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                {tx('Rozet Rengi', 'Badge Color', 'Farbe')}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {BADGE_COLORS.map((color) => {
                  const style = ROLE_BADGE_STYLES[color];
                  const active = roleDraft.badgeColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setRoleDraft((prev) => ({ ...prev, badgeColor: color }))}
                      className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 min-h-[38px] text-xs font-semibold cursor-pointer ${style.bg} ${style.text} ${
                        active ? 'border-slate-900' : 'border-transparent'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                      <span className="capitalize">{color}</span>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visible Navigation Tabs */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                {tx('Görünür Sekmeler (Modül Erişimi)', 'Visible Tabs', 'Sichtbare Tabs')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ALL_TABS.map((tab) => {
                  const checked = roleDraft.allowedTabs.includes(tab.id);
                  const locked = selectedRoleId === 'admin' && tab.id === 'admin';
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      disabled={locked}
                      onClick={() => handleToggleTab(tab.id)}
                      className={`rounded-xl border px-3 min-h-[42px] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${
                        checked
                          ? 'border-violet-500 bg-violet-50 text-violet-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{tab.label[language]}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          checked ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Permission Flags */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                {tx('Rol Yetkileri', 'Role Capabilities', 'Berechtigungen')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PERMISSION_KEYS.map((perm) => {
                  const checked = roleDraft.permissions[perm.key];
                  const locked =
                    selectedRoleId === 'admin' &&
                    (perm.key === 'canManageUsers' || perm.key === 'canEditRoles');
                  return (
                    <button
                      key={perm.key}
                      type="button"
                      disabled={locked}
                      onClick={() => handleTogglePermission(perm.key)}
                      className={`rounded-xl border px-3.5 min-h-[44px] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed ${
                        checked
                          ? 'border-emerald-400 bg-emerald-50/70 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{perm.label[language]}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
