import React, { useEffect, useState } from 'react';
import { Settings, Download, Trash2, Shield, RefreshCw } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import {
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
  TextArea,
} from '../components/ui/DesignSystem';
import { idbClearSensitiveCaches } from '../lib/offlineDb';
import type { Currency, Language, ThemeMode } from '../shared/types';

const AI_MODULES = [
  'education',
  'skills',
  'finance',
  'health',
  'worship',
  'routine',
  'goals',
  'memories',
];

export const SettingsModule: React.FC = () => {
  const {
    user,
    data,
    dict,
    language,
    theme,
    currency,
    exchangeRateSosPerUsd,
    lastSyncAtMs,
    pendingCount,
    updateProfile,
    syncNow,
    logAudit,
    notify,
  } = useLifeOS();

  const [displayName, setDisplayName] = useState(data.profile?.displayName || '');
  const [birthDate, setBirthDate] = useState(data.profile?.birthDate || '');
  const [bio, setBio] = useState(data.profile?.bio || '');
  const [lang, setLang] = useState<Language>(language);
  const [thm, setThm] = useState<ThemeMode>(theme);
  const [curr, setCurr] = useState<Currency>(currency);
  const [rate, setRate] = useState(String(exchangeRateSosPerUsd));
  const [timezone, setTimezone] = useState(data.profile?.timezone || 'UTC');
  const [prayerMethod, setPrayerMethod] = useState(data.profile?.prayerMethod || 'Muslim World League');
  const [aiEnabled, setAiEnabled] = useState(data.profile?.aiEnabled !== false);
  const [shareModules, setShareModules] = useState<string[]>(data.profile?.aiShareModules ?? AI_MODULES);
  const [notificationsEnabled, setNotificationsEnabled] = useState(data.profile?.notificationsEnabled !== false);
  const [quietStart, setQuietStart] = useState(data.profile?.quietHoursStart || '22:00');
  const [quietEnd, setQuietEnd] = useState(data.profile?.quietHoursEnd || '06:00');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    if (!data.profile) return;
    setDisplayName(data.profile.displayName || '');
    setBirthDate(data.profile.birthDate || '');
    setBio(data.profile.bio || '');
    setLang(data.profile.language || 'en');
    setThm(data.profile.theme || 'light');
    setCurr(data.profile.currency || 'USD');
    setRate(String(data.profile.exchangeRateSosPerUsd || 27000));
    setTimezone(data.profile.timezone || 'UTC');
    setPrayerMethod(data.profile.prayerMethod || 'Muslim World League');
    setAiEnabled(data.profile.aiEnabled !== false);
    setShareModules(data.profile.aiShareModules ?? AI_MODULES);
    setNotificationsEnabled(data.profile.notificationsEnabled !== false);
    setQuietStart(data.profile.quietHoursStart || '22:00');
    setQuietEnd(data.profile.quietHoursEnd || '06:00');
  }, [data.profile]);

  const toggleModule = (mod: string) => {
    setShareModules((prev) => (prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericRate = Number(rate);
    await updateProfile({
      displayName: displayName.trim() || 'Owner',
      birthDate: birthDate.trim() || undefined,
      bio: bio.trim() || undefined,
      language: lang,
      theme: thm,
      currency: curr,
      exchangeRateSosPerUsd: Number.isFinite(numericRate) && numericRate > 0 ? numericRate : 27000,
      exchangeRateDate: new Date().toISOString().slice(0, 10),
      timezone: timezone.trim() || 'UTC',
      prayerMethod,
      aiEnabled,
      aiShareModules: shareModules,
      notificationsEnabled,
      quietHoursStart: quietStart,
      quietHoursEnd: quietEnd,
    });
    await logAudit('settings', 'Updated personal settings & preferences');
    notify(dict.common.savedSuccess, 'success');
  };

  const handleClearHealthCache = async () => {
    if (!user) return;
    await idbClearSensitiveCaches(user.uid);
    await logAudit('settings', 'Cleared sensitive offline health file cache');
    notify(dict.common.deletedSuccess, 'success');
  };

  const handleExportAll = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetLocalDevice = async () => {
    setResetConfirmOpen(false);
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('my-life-os-db');
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          {dict.settings.title}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{dict.settings.subtitle}</p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile */}
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{dict.settings.profile}</h3>
            <Input
              label={dict.settings.displayName}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
            <Input
              label={dict.memories.birthDate}
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
            <TextArea
              label={language === 'so' ? 'Faahfaahin Gaar ah' : 'Personal Bio'}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </Card>

          {/* Preferences */}
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{dict.settings.preferences}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select label={dict.settings.language} value={lang} onChange={(e) => setLang(e.target.value as Language)}>
                <option value="en">English</option>
                <option value="so">Soomaali</option>
              </Select>
              <Select label={dict.settings.theme} value={thm} onChange={(e) => setThm(e.target.value as ThemeMode)}>
                <option value="light">{dict.settings.light}</option>
                <option value="dark">{dict.settings.dark}</option>
                <option value="system">{dict.settings.system}</option>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select label={dict.settings.currency} value={curr} onChange={(e) => setCurr(e.target.value as Currency)}>
                <option value="USD">USD ($)</option>
                <option value="SOS">SOS (Somali Shilling)</option>
              </Select>
              <Input
                label={dict.settings.exchangeRate}
                type="number"
                min="1"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label={dict.settings.timezone} value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              <Select
                label={language === 'so' ? 'Habka Xisaabinta Salaadda' : 'Prayer Method'}
                value={prayerMethod}
                onChange={(e) => setPrayerMethod(e.target.value)}
              >
                <option value="Muslim World League">Muslim World League</option>
                <option value="Umm Al-Qura">Umm Al-Qura</option>
                <option value="ISNA">ISNA</option>
                <option value="Egyptian General Authority">Egyptian General Authority</option>
              </Select>
            </div>
          </Card>

          {/* Privacy & AI */}
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              {dict.settings.privacyAI}
            </h3>
            <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e) => setAiEnabled(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{dict.settings.enableAI}</span>
            </label>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {language === 'so'
                  ? 'Qaybaha loo ogolaaday Kaaliyaha AI:'
                  : 'Authorized Modules for AI Context:'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {AI_MODULES.map((mod) => (
                  <label
                    key={mod}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium capitalize cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={shareModules.includes(mod)}
                      onChange={() => toggleModule(mod)}
                    />
                    <span>{mod}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                />
                <span>{dict.settings.enableNotifications}</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={`${dict.settings.quietHours} (Start)`}
                  type="time"
                  value={quietStart}
                  onChange={(e) => setQuietStart(e.target.value)}
                />
                <Input
                  label={`${dict.settings.quietHours} (End)`}
                  type="time"
                  value={quietEnd}
                  onChange={(e) => setQuietEnd(e.target.value)}
                />
              </div>
            </div>
          </Card>

          {/* Sync & Data Portability */}
          <Card className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{dict.settings.syncBackup}</h3>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-1.5 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                {dict.sync.lastSynced}:{' '}
                <span className="font-mono font-medium">
                  {lastSyncAtMs ? new Date(lastSyncAtMs).toLocaleString() : dict.sync.never}
                </span>
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {dict.sync.pendingItems}: <span className="font-mono font-semibold">{pendingCount}</span>
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Phase 1 Private Owner Account · Ready for Multi-User Public Isolation (`ownerId`)
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button type="button" variant="secondary" onClick={() => void syncNow()}>
                <RefreshCw className="w-4 h-4" />
                {dict.sync.syncNow}
              </Button>
              <Button type="button" variant="secondary" onClick={handleExportAll}>
                <Download className="w-4 h-4" />
                {dict.settings.exportAllData}
              </Button>
              <Button type="button" variant="secondary" onClick={() => void handleClearHealthCache()}>
                <Trash2 className="w-4 h-4" />
                {dict.settings.clearSensitiveCache}
              </Button>
              <Button type="button" variant="danger" onClick={() => setResetConfirmOpen(true)}>
                <Trash2 className="w-4 h-4" />
                {dict.settings.deleteAccountData}
              </Button>
            </div>
          </Card>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg">
            {dict.common.save}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={resetConfirmOpen}
        title={dict.settings.deleteAccountData}
        description={
          language === 'so'
            ? 'Tani waxay nadiifinaysaa kaydka offline (IndexedDB) ee qalabkan oo keliya. Xogtaada cloud-ka Firestore lama tirtirayo.'
            : 'This clears the local IndexedDB browser cache on this device and reloads. Your synced Firestore cloud records remain untouched.'
        }
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleResetLocalDevice}
      />
    </div>
  );
};
