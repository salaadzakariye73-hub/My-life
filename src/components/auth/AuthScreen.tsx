import React, { useState } from 'react';
import { ShieldCheck, WifiOff, Layers, Sparkles } from 'lucide-react';
import { Button, Card, PWAInstallButton } from '../ui/DesignSystem';
import { useLifeOS } from '../../context/LifeOSContext';
import { getDict } from '../../lib/i18n';
import type { Language } from '../../shared/types';

export const AuthScreen: React.FC = () => {
  const { signIn, isOnline } = useLifeOS();
  const [lang, setLang] = useState<Language>('en');
  const [loading, setLoading] = useState(false);
  const d = getDict(lang);

  const handleSignIn = async () => {
    setLoading(true);
    try {
      await signIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B16] text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="MY LIFE OS" className="w-9 h-9 rounded-xl" />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            MY LIFE OS
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton installLabel={d.common.installApp} iosLabel={d.common.installIos} />
          <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('so')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                lang === 'so' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              SO
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-medium tracking-wide text-blue-400">
            {d.auth.privateNotice}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
            {d.appTagline}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            {d.auth.welcomeSubtitle}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-4 space-y-1.5">
              <Layers className="w-4 h-4 text-blue-400" />
              <p className="text-xs font-semibold text-white">8 Integrated Domains</p>
              <p className="text-xs text-slate-400">Education, Skills, Finance, Health, Worship, Routine, Goals &amp; Memories.</p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-4 space-y-1.5">
              <WifiOff className="w-4 h-4 text-emerald-400" />
              <p className="text-xs font-semibold text-white">Offline-First Sync</p>
              <p className="text-xs text-slate-400">IndexedDB local persistence with automatic cloud sync queue.</p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-4 space-y-1.5">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <p className="text-xs font-semibold text-white">Central AI Assistant</p>
              <p className="text-xs text-slate-400">Cross-module insights in English &amp; Somali with explicit approval.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="!bg-[#0F172A] !border-slate-800 text-slate-100" padding="lg">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">{d.auth.welcomeTitle}</h2>
                  <p className="text-xs text-slate-400">
                    {isOnline ? 'Cloud & Offline Sync Ready' : 'Offline Mode Detected'}
                  </p>
                </div>
              </div>

              <Button
                onClick={handleSignIn}
                disabled={loading || !isOnline}
                size="lg"
                className="w-full !bg-blue-600 hover:!bg-blue-500 !text-white"
              >
                {loading ? d.auth.signingIn : d.auth.signInGoogle}
              </Button>

              {!isOnline && (
                <p className="text-xs text-amber-400 leading-relaxed">
                  Internet is required for initial Google sign-in. Once signed in, MY LIFE OS operates offline from IndexedDB.
                </p>
              )}

              <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-800 pt-4">
                {d.auth.offlineCacheNotice}
              </p>
            </div>
          </Card>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <span>MY LIFE OS · Private Personal Operating System</span>
        <span>English &amp; Af-Soomaali · PWA Ready</span>
      </footer>
    </div>
  );
};
