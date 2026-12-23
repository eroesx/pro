import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Mail,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SHOP_ITEMS } from '../data/curriculum';
import type { CompanionBase, Language, TeacherCharacterId } from '../types';
import { getCharacterSprite } from '../utils/characterAssets';
import { getTeacherSprite, ROLE_BADGE_STYLES, TEACHER_CHARACTERS } from '../utils/roleDefaults';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  xp: number;
  streak: number;
  gems: number;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  language,
  xp,
  streak,
  gems,
}) => {
  const { profile, currentRoleDef, updateOwnCharacter } = useAuth();
  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [studentChar, setStudentChar] = useState<CompanionBase>(
    profile?.studentCharacter ?? 'cat'
  );
  const [teacherChar, setTeacherChar] = useState<TeacherCharacterId>(
    profile?.teacherCharacter === 'male' ? 'male' : 'female'
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const tx = (tr: string, en: string, de: string) =>
    language === 'en' ? en : language === 'de' ? de : tr;

  useEffect(() => {
    if (isOpen && profile) {
      setFirstName(profile.firstName);
      setLastName(profile.lastName);
      setStudentChar(profile.studentCharacter);
      setTeacherChar(profile.teacherCharacter === 'male' ? 'male' : 'female');
      setFeedback(null);
    }
  }, [isOpen, profile]);

  if (!isOpen || !profile) return null;

  const badge = ROLE_BADGE_STYLES[currentRoleDef.badgeColor];
  const isParentLastNameLocked = profile.role === 'parent' && Boolean(profile.lastNameNormalized);
  const avatarSrc =
    profile.role === 'teacher'
      ? getTeacherSprite(teacherChar)
      : getCharacterSprite(studentChar, 'front');
  const animalChoices = SHOP_ITEMS.filter((i) => i.category === 'base');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    if (!cleanFirst || !cleanLast) {
      setFeedback({
        kind: 'err',
        text: tx(
          'Adı ve Soyadı alanları boş bırakılamaz.',
          'First and last name are required.',
          'Vor- und Nachname sind erforderlich.'
        ),
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await updateOwnCharacter({
        firstName: cleanFirst,
        lastName: isParentLastNameLocked ? profile.lastName : cleanLast,
        ...(profile.role === 'student' ? { studentCharacter: studentChar } : {}),
        ...(profile.role === 'teacher' ? { teacherCharacter: teacherChar } : {}),
      });
      setFeedback({
        kind: 'ok',
        text: tx('Profil bilgileriniz kaydedildi.', 'Profile updated.', 'Profil gespeichert.'),
      });
    } catch {
      setFeedback({
        kind: 'err',
        text: tx('Profil güncellenemedi.', 'Could not update profile.', 'Fehler beim Speichern.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={tx('Profilim', 'My Profile', 'Mein Profil')}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-slate-700" />
            <h2 className="text-base font-bold text-slate-900">
              {tx('Profilim', 'My Profile', 'Mein Profil')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx('Kapat', 'Close', 'Schließen')}
            className="min-w-[38px] min-h-[38px] rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="p-5 space-y-5 overflow-y-auto">
          {/* Identity Summary */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-white p-1 shrink-0 flex items-end justify-center overflow-hidden">
              <img
                src={avatarSrc}
                alt={profile.displayName}
                className="w-full h-full object-contain object-bottom"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-base font-bold text-slate-900 truncate">
                  {profile.firstName} {profile.lastName}
                </p>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${badge.bg} ${badge.text} ${badge.border}`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>{currentRoleDef.label[language]}</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 inline-flex items-center gap-1.5 truncate max-w-full">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{profile.email}</span>
              </p>
              {(profile.schoolName || profile.className) && (
                <p className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{[profile.schoolName, profile.className].filter(Boolean).join(' · ')}</span>
                </p>
              )}
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <p className="text-[11px] text-slate-500">XP</p>
              <p className="font-mono font-bold tabular-nums text-emerald-700 text-base">{xp}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <p className="text-[11px] text-slate-500">{tx('Elmas', 'Gems', 'Edelsteine')}</p>
              <p className="font-mono font-bold tabular-nums text-amber-700 text-base">{gems}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <p className="text-[11px] text-slate-500">{tx('Seri', 'Streak', 'Serie')}</p>
              <p className="font-mono font-bold tabular-nums text-slate-900 text-base">
                {streak} {tx('gün', 'd', 'T')}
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
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Separate First & Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                {tx('Adı', 'First Name', 'Vorname')}
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                {tx('Soyadı', 'Last Name', 'Nachname')}
              </label>
              <input
                type="text"
                required
                maxLength={50}
                disabled={isParentLastNameLocked}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 disabled:bg-slate-50 disabled:text-slate-500"
              />
              {isParentLastNameLocked && (
                <p className="text-[10px] text-slate-500">
                  {tx(
                    'Öğrenci eşleştirmesi için veli soyadı kilitlidir.',
                    'Locked to preserve student matching.',
                    'Für Schülerabgleich gesperrt.'
                  )}
                </p>
              )}
            </div>
          </div>

          {/* Role-specific character quick picker */}
          {profile.role === 'teacher' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                {tx('Öğretmen Karakteri', 'Teacher Avatar', 'Lehrer-Figur')}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {TEACHER_CHARACTERS.map((tc) => {
                  const active = teacherChar === tc.id;
                  return (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => setTeacherChar(tc.id)}
                      className={`min-h-[48px] rounded-xl border-2 px-3 py-2 flex items-center gap-2.5 text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={tc.sprite}
                        alt={tc.label[language]}
                        className="w-8 h-8 object-contain object-bottom"
                      />
                      <span>{tc.label[language]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {profile.role === 'student' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                {tx('Öğrenme Arkadaşım', 'My Companion', 'Mein Begleiter')}
              </p>
              <div className="grid grid-cols-5 gap-2 max-h-40 overflow-y-auto pr-1">
                {animalChoices.map((item) => {
                  const baseVal = item.value as CompanionBase;
                  const active = studentChar === baseVal;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStudentChar(baseVal)}
                      className={`rounded-xl border-2 p-1.5 flex flex-col items-center gap-0.5 cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-emerald-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={getCharacterSprite(baseVal, 'front')}
                        alt={item.name[language]}
                        className="w-9 h-9 object-contain object-bottom"
                      />
                      <span className="text-[10px] font-semibold text-slate-700 truncate max-w-full">
                        {item.name[language]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {tx('Kapat', 'Close', 'Schließen')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? tx('Kaydediliyor...', 'Saving...', 'Speichern...') : tx('Kaydet', 'Save', 'Speichern')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
