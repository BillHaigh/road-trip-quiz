import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Laptop,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  Type,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { AppPreferences, ThemeMode } from '../types';

interface TopBarProps {
  prefs: AppPreferences;
  onUpdatePrefs: (next: AppPreferences) => void;
  totalBankQuestions: number;
  seenCount: number;
  isOfflineReady: boolean;
  onResetSeenQuestions: () => void;
  onResetScoreboard: () => void;
  compact?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  prefs,
  onUpdatePrefs,
  totalBankQuestions,
  seenCount,
  isOfflineReady,
  onResetSeenQuestions,
  onResetScoreboard,
  compact = false,
}) => {
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [confirmResetSeen, setConfirmResetSeen] = useState(false);
  const [confirmResetBoard, setConfirmResetBoard] = useState(false);

  const cycleTheme = () => {
    const order: ThemeMode[] = ['dark', 'light', 'system'];
    const next = order[(order.indexOf(prefs.theme) + 1) % order.length];
    onUpdatePrefs({ ...prefs, theme: next });
  };

  const toggleTextSize = () => {
    onUpdatePrefs({
      ...prefs,
      textSize: prefs.textSize === 'normal' ? 'large' : 'normal',
    });
  };

  const toggleSound = () => {
    onUpdatePrefs({ ...prefs, soundEnabled: !prefs.soundEnabled });
  };

  const ThemeIcon =
    prefs.theme === 'dark' ? Moon : prefs.theme === 'light' ? Sun : Laptop;
  const themeLabel =
    prefs.theme === 'dark' ? 'Dark' : prefs.theme === 'light' ? 'Light' : 'Auto';

  return (
    <>
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/85 dark:bg-slate-900/85 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-2xl mx-auto px-3.5 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 flex items-center justify-center text-white font-black text-lg shadow-sm shrink-0">
              ?
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                Road Trip Quiz
              </div>
              {!compact && (
                <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {isOfflineReady ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span className="whitespace-nowrap">
                        Offline<span className="hidden sm:inline"> Ready</span> ·{' '}
                        {totalBankQuestions.toLocaleString()} Qs
                      </span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3 h-3 shrink-0 text-amber-500" />
                      <span className="text-amber-600 dark:text-amber-400">
                        Caching questions...
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={prefs.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              title={prefs.soundEnabled ? 'Sound effects ON' : 'Sound effects OFF'}
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center border transition-colors ${
                prefs.soundEnabled
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  : 'bg-slate-100/60 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500'
              }`}
            >
              {prefs.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleTextSize}
              aria-label="Toggle text size"
              title={`Text size: ${prefs.textSize === 'large' ? 'Large' : 'Standard'}`}
              className={`h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl flex items-center gap-1 border text-xs font-semibold transition-colors ${
                prefs.textSize === 'large'
                  ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>{prefs.textSize === 'large' ? 'XL' : 'Aa'}</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Theme: ${themeLabel}`}
              title={`Theme: ${themeLabel} (tap to switch)`}
              className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              <ThemeIcon className="w-4 h-4" />
              <span className="hidden sm:inline">{themeLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmResetSeen(false);
                setConfirmResetBoard(false);
                setShowGuideModal(true);
              }}
              aria-label="Install & Settings"
              title="Phone Install Guide & Data Settings"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-white">
                <Smartphone className="w-5 h-5 text-indigo-500" />
                <span>Offline Phone Setup & Settings</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-sm">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    {totalBankQuestions.toLocaleString()} Questions Stored Offline
                  </div>
                  <div className="text-xs opacity-90 mt-0.5">
                    You have played {seenCount.toLocaleString()} of{' '}
                    {totalBankQuestions.toLocaleString()} questions on this device. Once
                    added to your Home Screen on Wi-Fi, this app works 100% offline in
                    Airplane Mode.
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Install on iPhone or Android
                </h3>
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    iPhone (Safari)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Open the hosted link in <strong>Safari</strong> → tap the{' '}
                    <strong>Share</strong> icon (square with arrow) → tap{' '}
                    <strong>Add to Home Screen</strong>. Open it once on Wi-Fi before
                    setting off.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    Android (Chrome)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Open the hosted link in <strong>Chrome</strong> → tap the{' '}
                    <strong>⋮ menu</strong> → tap <strong>Add to Home screen</strong> or{' '}
                    <strong>Install app</strong>.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Data Management
                </h3>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60">
                  <div>
                    <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                      Seen Question Memory ({seenCount.toLocaleString()} seen)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Allow previously played questions to appear again
                    </div>
                  </div>
                  {!confirmResetSeen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetSeen(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 shrink-0"
                    >
                      Reset
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onResetSeenQuestions();
                        setConfirmResetSeen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white shrink-0 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Confirm Reset
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60">
                  <div>
                    <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                      Road Trip Scoreboard
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Clear all past match wins, points, and history
                    </div>
                  </div>
                  {!confirmResetBoard ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetBoard(true)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 shrink-0"
                    >
                      Reset
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onResetScoreboard();
                        setConfirmResetBoard(false);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white shrink-0 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Confirm Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
