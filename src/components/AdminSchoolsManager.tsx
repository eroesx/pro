import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Language, SchoolRecord } from '../types';
import {
  GRADES_WITH_CLASSES,
  isAllowedClassName,
  normalizeClassName,
  slugifySchoolId,
  STANDARD_CLASS_OPTIONS,
} from '../utils/schoolDirectory';

interface AdminSchoolsManagerProps {
  language: Language;
}

export const AdminSchoolsManager: React.FC<AdminSchoolsManagerProps> = ({ language }) => {
  const { user, refreshSchools } = useAuth();
  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Create new school form — automatically pre-populated with all 16 classes (1-A .. 4-D)
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newClasses, setNewClasses] = useState<string[]>([...STANDARD_CLASS_OPTIONS]);
  const [customNewClass, setCustomNewClass] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit existing school state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editClasses, setEditClasses] = useState<string[]>([]);
  const [editActive, setEditActive] = useState(true);
  const [customEditClass, setCustomEditClass] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const tx = useCallback(
    (tr: string, en: string, de: string) =>
      language === 'en' ? en : language === 'de' ? de : tr,
    [language]
  );

  const fetchAllSchools = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'schools'), limit(100)));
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
      setFeedback({
        kind: 'err',
        text: tx('Okul listesi yüklenemedi.', 'Could not load schools.', 'Schulen konnten nicht geladen werden.'),
      });
      try {
        handleFirestoreError(error, OperationType.LIST, 'schools');
      } catch {
        // logged
      }
    } finally {
      setLoading(false);
    }
  }, [tx]);

  useEffect(() => {
    void fetchAllSchools();
  }, [fetchAllSchools]);

  const toggleClassInList = (list: string[], cls: string): string[] => {
    if (list.includes(cls)) return list.filter((c) => c !== cls);
    return [...list, cls].sort((a, b) => a.localeCompare(b, 'tr'));
  };

  const handleAddCustomClass = (
    raw: string,
    currentList: string[],
    setList: (next: string[]) => void,
    clearInput: () => void
  ) => {
    const normalized = normalizeClassName(raw);
    if (!normalized) return;
    if (!isAllowedClassName(normalized)) {
      setFeedback({
        kind: 'err',
        text: tx(
          'Yalnızca 1. ile 4. sınıf arasındaki şubeler tanımlanabilir (ör. 1-E, 4-D).',
          'Only classes for Grades 1 through 4 are allowed (e.g. 1-E, 4-D).',
          'Nur Klassen der Stufen 1 bis 4 sind erlaubt (z.B. 1-E, 4-D).'
        ),
      });
      return;
    }
    if (!currentList.includes(normalized)) {
      setList([...currentList, normalized].sort((a, b) => a.localeCompare(b, 'tr')));
    }
    setFeedback(null);
    clearInput();
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanName = newSchoolName.trim().slice(0, 100);
    if (cleanName.length < 2) {
      setFeedback({
        kind: 'err',
        text: tx('Okul adı en az 2 karakter olmalıdır.', 'School name must be at least 2 characters.', 'Schulname zu kurz.'),
      });
      return;
    }
    const validClasses = newClasses.filter((c) => isAllowedClassName(c));
    if (validClasses.length === 0) {
      setFeedback({
        kind: 'err',
        text: tx('En az bir sınıf (1-A..4-D) seçmelisiniz.', 'Select at least one class (1-A..4-D).', 'Mindestens eine Klasse wählen.'),
      });
      return;
    }

    const schoolId = slugifySchoolId(cleanName);
    setCreating(true);
    setFeedback(null);
    try {
      await setDoc(doc(db, 'schools', schoolId), {
        id: schoolId,
        name: cleanName,
        classes: Array.from(new Set(validClasses)).sort((a, b) => a.localeCompare(b, 'tr')),
        active: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewSchoolName('');
      setNewClasses([...STANDARD_CLASS_OPTIONS]);
      setCustomNewClass('');
      await fetchAllSchools();
      await refreshSchools();
      setFeedback({
        kind: 'ok',
        text: tx(
          `"${cleanName}" okulu ${validClasses.length} sınıf ile kaydedildi.`,
          `"${cleanName}" saved with ${validClasses.length} classes.`,
          `"${cleanName}" gespeichert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Okul oluşturulamadı.', 'Could not create school.', 'Schule konnte nicht erstellt werden.'),
      });
      try {
        handleFirestoreError(error, OperationType.CREATE, `schools/${schoolId}`);
      } catch {
        // logged
      }
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (s: SchoolRecord) => {
    setEditingId(s.id);
    setEditName(s.name);
    setEditClasses(s.classes.length > 0 ? [...s.classes] : [...STANDARD_CLASS_OPTIONS]);
    setEditActive(s.active);
    setCustomEditClass('');
    setFeedback(null);
  };

  const handleSaveEdit = async (school: SchoolRecord) => {
    const cleanName = editName.trim().slice(0, 100);
    const validClasses = editClasses.filter((c) => isAllowedClassName(c));
    if (cleanName.length < 2 || validClasses.length === 0) {
      setFeedback({
        kind: 'err',
        text: tx(
          'Okul adı en az 2 karakter ve en az 1 sınıf (1. - 4. sınıf) seçili olmalıdır.',
          'Provide a school name and at least one Grade 1-4 class.',
          'Bitte Schulnamen und mindestens eine Klasse angeben.'
        ),
      });
      return;
    }

    setBusyId(school.id);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'schools', school.id), {
        name: cleanName,
        classes: Array.from(new Set(validClasses)).sort((a, b) => a.localeCompare(b, 'tr')),
        active: editActive,
        updatedAt: serverTimestamp(),
      });
      setEditingId(null);
      await fetchAllSchools();
      await refreshSchools();
      setFeedback({
        kind: 'ok',
        text: tx(
          `"${cleanName}" sınıf tanımları güncellendi.`,
          `Updated classes for "${cleanName}".`,
          `"${cleanName}" aktualisiert.`
        ),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Güncelleme başarısız oldu.', 'Update failed.', 'Aktualisierung fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.UPDATE, `schools/${school.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (school: SchoolRecord) => {
    setBusyId(school.id);
    setFeedback(null);
    try {
      await deleteDoc(doc(db, 'schools', school.id));
      setConfirmDeleteId(null);
      await fetchAllSchools();
      await refreshSchools();
      setFeedback({
        kind: 'ok',
        text: tx(`"${school.name}" silindi.`, `"${school.name}" deleted.`, `"${school.name}" gelöscht.`),
      });
    } catch (error) {
      setFeedback({
        kind: 'err',
        text: tx('Okul silinemedi.', 'Could not delete school.', 'Löschen fehlgeschlagen.'),
      });
      try {
        handleFirestoreError(error, OperationType.DELETE, `schools/${school.id}`);
      } catch {
        // logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const renderClassGrid = (
    selected: string[],
    setSelected: (next: string[]) => void,
    customVal: string,
    setCustomVal: (v: string) => void
  ) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">
          {tx(
            `Sınıflar (1–4. Sınıf · ${selected.length} seçili)`,
            `Classes (Grades 1–4 · ${selected.length} selected)`,
            `Klassen (Stufen 1–4 · ${selected.length} ausgewählt)`
          )}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelected([...STANDARD_CLASS_OPTIONS])}
            className="min-h-[32px] px-2.5 rounded-lg border border-blue-200 bg-blue-50 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
          >
            {tx('Tümünü Seç (1-A..4-D)', 'Select All (16)', 'Alle wählen (16)')}
          </button>
          <button
            type="button"
            onClick={() => setSelected([])}
            className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            {tx('Temizle', 'Clear', 'Leeren')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {GRADES_WITH_CLASSES.map((group) => (
          <div key={group.grade} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
            <p className="text-[11px] font-bold text-slate-600">{group.label[language]}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {group.classes.map((cls) => {
                const active = selected.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setSelected(toggleClassInList(selected, cls))}
                    className={`min-h-[36px] rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={customVal}
          onChange={(e) => setCustomVal(e.target.value)}
          placeholder={tx('Ek şube ekle (ör. 1-E, 4-E)', 'Add section (e.g. 1-E, 4-E)', 'z.B. 1-E, 4-E')}
          className="min-h-[38px] w-48 rounded-lg border border-slate-200 bg-white px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
        />
        <button
          type="button"
          onClick={() =>
            handleAddCustomClass(customVal, selected, setSelected, () => setCustomVal(''))
          }
          className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{tx('Şube Ekle', 'Add Section', 'Hinzufügen')}</span>
        </button>
        <span className="text-[11px] text-slate-500">
          {tx('Sadece 1–4. sınıf tanımlamasına izin verilir.', 'Restricted to Grades 1–4 only.', 'Nur Stufen 1–4.')}
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {feedback && (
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

      {/* Create New School Card */}
      <form
        onSubmit={handleCreateSchool}
        className="rounded-2xl border border-blue-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {tx('Yeni Okul ve Sınıf Tanımlama', 'Define New School & Classes', 'Neue Schule & Klassen')}
            </h2>
            <p className="text-xs text-slate-600">
              {tx(
                'Sınıf şubeleri otomatik olarak 1-A..4-D (16 şube) şeklinde hazır gelir. İhtiyaca göre şube açıp kapatabilirsiniz.',
                'Classes automatically pre-populate as 1-A..4-D (16 sections). Toggle any section as needed.',
                'Klassen werden automatisch als 1-A..4-D vorausgefüllt.'
              )}
            </p>
          </div>
        </div>

        <div className="space-y-1.5 max-w-md">
          <label className="block text-xs font-semibold text-slate-700">
            {tx('Okul Adı', 'School Name', 'Schulname')}
          </label>
          <input
            type="text"
            required
            value={newSchoolName}
            onChange={(e) => setNewSchoolName(e.target.value)}
            placeholder={tx('Örn: Atatürk İlkokulu', 'e.g. Oakridge Elementary', 'z.B. Goethe Grundschule')}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
          />
        </div>

        {renderClassGrid(newClasses, setNewClasses, customNewClass, setCustomNewClass)}

        <div className="pt-1">
          <button
            type="submit"
            disabled={creating}
            className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>
              {creating
                ? tx('Kaydediliyor...', 'Saving...', 'Speichern...')
                : tx('Okulu ve Sınıfları Kaydet', 'Save School & Classes', 'Speichern')}
            </span>
          </button>
        </div>
      </form>

      {/* Existing Schools Directory */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            {tx(`Kayıtlı Okullar (${schools.length})`, `Registered Schools (${schools.length})`, `Schulen (${schools.length})`)}
          </h3>
          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchAllSchools()}
            className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 inline-flex items-center justify-center text-slate-600 cursor-pointer disabled:opacity-50"
            title={tx('Yenile', 'Refresh', 'Aktualisieren')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {tx('Okullar yükleniyor...', 'Loading schools...', 'Lade Schulen...')}
          </div>
        ) : schools.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
            {tx('Henüz tanımlı okul yok. Yukarıdan ilk okulunuzu ekleyin.', 'No schools defined yet. Create your first school above.', 'Noch keine Schulen vorhanden.')}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {schools.map((school) => {
              const isEditing = editingId === school.id;
              const isBusy = busyId === school.id;

              return (
                <div key={school.id} className="py-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{school.name}</h4>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                            school.active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-red-200 bg-red-50 text-red-700'
                          }`}
                        >
                          {school.active ? tx('Aktif', 'Active', 'Aktiv') : tx('Pasif', 'Inactive', 'Inaktiv')}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {school.classes.length} {tx('şube', 'classes', 'Klassen')}
                        </span>
                      </div>

                      {!isEditing && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {school.classes.map((cls) => (
                            <span
                              key={cls}
                              className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-[11px] font-mono font-semibold text-slate-700"
                            >
                              {cls}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingId(null) : startEdit(school))}
                        className="min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{isEditing ? tx('Kapat', 'Close', 'Schließen') : tx('Düzenle', 'Edit', 'Bearbeiten')}</span>
                      </button>

                      {confirmDeleteId === school.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(school)}
                            className="min-h-[38px] px-3 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                          >
                            {tx('Sil Onayla', 'Confirm', 'Bestätigen')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-2 rounded-lg border border-slate-200 text-xs text-slate-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(school.id)}
                          className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:border-red-200 inline-flex items-center justify-center cursor-pointer"
                          title={tx('Okulu Sil', 'Delete School', 'Löschen')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-4 space-y-4">
                      <div className="flex flex-col sm:flex-row gap-3 sm:items-end justify-between">
                        <div className="space-y-1 flex-1 max-w-md">
                          <label className="block text-xs font-semibold text-slate-700">
                            {tx('Okul Adı', 'School Name', 'Schulname')}
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer min-h-[40px]">
                          <input
                            type="checkbox"
                            checked={editActive}
                            onChange={(e) => setEditActive(e.target.checked)}
                            className="w-4 h-4 accent-emerald-600"
                          />
                          <span>{tx('Kayıtlarda Görünür (Aktif)', 'Visible in Registration (Active)', 'Aktiv')}</span>
                        </label>
                      </div>

                      {renderClassGrid(editClasses, setEditClasses, customEditClass, setCustomEditClass)}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveEdit(school)}
                          className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          <span>{tx('Değişiklikleri Kaydet', 'Save Changes', 'Speichern')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-[40px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          {tx('İptal', 'Cancel', 'Abbrechen')}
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
  );
};
