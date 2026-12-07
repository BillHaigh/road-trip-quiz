import React, { useEffect, useMemo, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { ScoreboardScreen } from './components/ScoreboardScreen';
import { TopBar } from './components/TopBar';
import {
  ActiveQuizSession,
  AppPreferences,
  CompletedMatchSummary,
  QuestionBankPayload,
  QuizConfig,
} from './types';
import {
  buildCompletedMatchSummary,
  buildQuizSession,
  getPoolAvailability,
} from './utils/quizBuilder';
import {
  appendCompletedMatch,
  loadActiveSession,
  loadMatchHistory,
  loadOfflineQuestionBank,
  loadPreferences,
  loadQuizConfig,
  loadSeenQuestionIds,
  markQuestionIdsSeen,
  resetMatchHistory,
  resetSeenQuestionIds,
  saveActiveSession,
  savePreferences,
  saveQuizConfig,
} from './utils/storage';

type ScreenView = 'home' | 'scoreboard' | 'quiz' | 'results';

export const App: React.FC = () => {
  const [bank, setBank] = useState<QuestionBankPayload | null>(null);
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [config, setConfig] = useState<QuizConfig>(() => loadQuizConfig());
  const [seenIds, setSeenIds] = useState<string[]>(() => loadSeenQuestionIds());
  const [matches, setMatches] = useState<CompletedMatchSummary[]>(() =>
    loadMatchHistory()
  );
  const [activeSession, setActiveSession] = useState<ActiveQuizSession | null>(
    () => loadActiveSession()
  );
  const [lastCompletedResult, setLastCompletedResult] = useState<{
    session: ActiveQuizSession;
    summary: CompletedMatchSummary;
  } | null>(null);

  // If the browser reloaded mid-quiz, offer resume banner on Home (or jump right back in if user clicks Resume)
  const [view, setView] = useState<ScreenView>('home');

  // Apply Dark / Light / System theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const wantDark =
        prefs.theme === 'dark' || (prefs.theme === 'system' && media.matches);
      root.classList.toggle('dark', wantDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [prefs.theme]);

  // Load 7,785-question offline bank (from bundled JSON + IndexedDB device backup)
  useEffect(() => {
    let mounted = true;
    loadOfflineQuestionBank()
      .then(({ bank: loadedBank, cachedInDeviceDb }) => {
        if (!mounted) return;
        setBank(loadedBank);
        setIsOfflineReady(cachedInDeviceDb);
      })
      .catch((err) => {
        if (!mounted) return;
        setLoadError(
          err instanceof Error ? err.message : 'Failed to load offline questions.'
        );
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleUpdatePrefs = (next: AppPreferences) => {
    setPrefs(next);
    savePreferences(next);
  };

  const handleUpdateConfig = (next: QuizConfig) => {
    setConfig(next);
    saveQuizConfig(next);
  };

  const availability = useMemo(
    () => getPoolAvailability(bank, config, seenIds),
    [bank, config, seenIds]
  );

  const handleStartNewQuiz = () => {
    if (!bank) return;
    const session = buildQuizSession(bank, config, seenIds);
    if (session.questions.length === 0) return;
    setActiveSession(session);
    saveActiveSession(session);
    setView('quiz');
    window.scrollTo({ top: 0 });
  };

  const handleUpdateSession = (next: ActiveQuizSession) => {
    setActiveSession(next);
    saveActiveSession(next);
  };

  const handleMarkQuestionSeen = (questionId: string) => {
    const updated = markQuestionIdsSeen([questionId]);
    setSeenIds(updated);
  };

  const handleFinishQuiz = (completedSession: ActiveQuizSession) => {
    const summary = buildCompletedMatchSummary(completedSession);
    const updatedMatches = appendCompletedMatch(summary);
    setMatches(updatedMatches);
    setLastCompletedResult({ session: completedSession, summary });
    setActiveSession(null);
    saveActiveSession(null);
    setView('results');
    window.scrollTo({ top: 0 });
  };

  const handleResetSeen = () => {
    resetSeenQuestionIds();
    setSeenIds([]);
  };

  const handleResetScoreboard = () => {
    resetMatchHistory();
    setMatches([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        prefs={prefs}
        onUpdatePrefs={handleUpdatePrefs}
        totalBankQuestions={bank?.totalCount ?? 0}
        seenCount={seenIds.length}
        isOfflineReady={isOfflineReady}
        onResetSeenQuestions={handleResetSeen}
        onResetScoreboard={handleResetScoreboard}
        compact={view === 'quiz'}
      />

      {loadError ? (
        <div className="max-w-md mx-auto mt-12 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
          <div className="font-bold text-rose-600 dark:text-rose-400">
            Could Not Load Question Bank
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">{loadError}</p>
        </div>
      ) : !bank ? (
        <div className="max-w-md mx-auto mt-20 px-4 text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin mx-auto" />
          <div className="font-bold text-sm text-slate-600 dark:text-slate-300">
            Loading 7,785 offline quiz questions...
          </div>
        </div>
      ) : view === 'quiz' && activeSession ? (
        <QuizScreen
          session={activeSession}
          onUpdateSession={handleUpdateSession}
          onMarkQuestionSeen={handleMarkQuestionSeen}
          onFinishQuiz={handleFinishQuiz}
          onSaveAndExitHome={() => setView('home')}
          onQuitAndDiscard={() => {
            setActiveSession(null);
            saveActiveSession(null);
            setView('home');
          }}
          textSize={prefs.textSize}
          soundEnabled={prefs.soundEnabled}
        />
      ) : view === 'results' && lastCompletedResult ? (
        <ResultsScreen
          session={lastCompletedResult.session}
          summary={lastCompletedResult.summary}
          onPlayAgain={handleStartNewQuiz}
          onGoHome={() => setView('home')}
          onOpenScoreboard={() => setView('scoreboard')}
          soundEnabled={prefs.soundEnabled}
        />
      ) : view === 'scoreboard' ? (
        <ScoreboardScreen
          matches={matches}
          defaultP1Name={config.player1Name}
          defaultP2Name={config.player2Name}
          onBackToSetup={() => setView('home')}
          onResetScoreboard={handleResetScoreboard}
        />
      ) : (
        <HomeScreen
          config={config}
          onChangeConfig={handleUpdateConfig}
          availability={availability}
          onStartQuiz={handleStartNewQuiz}
          resumableSession={activeSession}
          onResumeQuiz={() => setView('quiz')}
          onDiscardResumable={() => {
            setActiveSession(null);
            saveActiveSession(null);
          }}
          onOpenScoreboard={() => setView('scoreboard')}
          matchCount={matches.length}
        />
      )}
    </div>
  );
};

export default App;
