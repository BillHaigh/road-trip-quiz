import React from 'react';
import {
  ArrowLeftRight,
  Check,
  Clock,
  Layers,
  ListChecks,
  MessageSquare,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import {
  ALL_CATEGORY_IDS,
  CATEGORIES,
  DIFFICULTY_META,
} from '../constants/categories';
import {
  ActiveQuizSession,
  CategoryId,
  Difficulty,
  QuizConfig,
} from '../types';
import { PoolAvailability } from '../utils/quizBuilder';

interface HomeScreenProps {
  config: QuizConfig;
  onChangeConfig: (next: QuizConfig) => void;
  availability: PoolAvailability;
  onStartQuiz: () => void;
  resumableSession: ActiveQuizSession | null;
  onResumeQuiz: () => void;
  onDiscardResumable: () => void;
  onOpenScoreboard: () => void;
  matchCount: number;
}

const TIMER_PRESETS = [15, 30, 45, 60];
const SHUFFLED_COUNT_PRESETS = [5, 10, 15, 20, 30];
const PER_CAT_COUNT_PRESETS = [3, 5, 8, 10];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  config,
  onChangeConfig,
  availability,
  onStartQuiz,
  resumableSession,
  onResumeQuiz,
  onDiscardResumable,
  onOpenScoreboard,
  matchCount,
}) => {
  const swapPlayers = () => {
    onChangeConfig({
      ...config,
      player1Name: config.player2Name,
      player2Name: config.player1Name,
    });
  };

  const toggleCategory = (catId: CategoryId) => {
    const exists = config.selectedCategories.includes(catId);
    const next = exists
      ? config.selectedCategories.filter((id) => id !== catId)
      : [...config.selectedCategories, catId];
    onChangeConfig({ ...config, selectedCategories: next });
  };

  const toggleDifficulty = (diff: Difficulty) => {
    const exists = config.selectedDifficulties.includes(diff);
    if (exists && config.selectedDifficulties.length === 1) {
      // Always keep at least 1 difficulty active
      return;
    }
    const next = exists
      ? config.selectedDifficulties.filter((d) => d !== diff)
      : [...config.selectedDifficulties, diff];
    onChangeConfig({ ...config, selectedDifficulties: next });
  };

  const canStart =
    config.selectedCategories.length > 0 &&
    config.selectedDifficulties.length > 0 &&
    availability.totalMatching > 0;

  const calculatedTotalQuestions =
    config.structureMode === 'shuffled'
      ? Math.min(config.totalQuestions, availability.totalMatching)
      : availability.requestedTotal;

  // Compute live score preview for resumable session
  const resumeP1Score =
    resumableSession?.records.reduce((s, r) => s + r.p1Points, 0) ?? 0;
  const resumeP2Score =
    resumableSession?.records.reduce((s, r) => s + r.p2Points, 0) ?? 0;

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-28 space-y-5">
      {/* Top Mode Switcher: New Quiz vs Road Trip Scoreboard */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          className="h-11 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
        >
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <span>Quiz Setup</span>
        </button>
        <button
          type="button"
          onClick={onOpenScoreboard}
          className="h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>Trip Scoreboard</span>
          {matchCount > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
              {matchCount}
            </span>
          )}
        </button>
      </div>

      {/* Resume Unfinished Quiz Banner */}
      {resumableSession && !resumableSession.isCompleted && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-lg space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                Quiz in Progress
              </div>
              <div className="font-bold text-base mt-0.5">
                Question {Math.min(resumableSession.currentIndex + 1, resumableSession.questions.length)} of{' '}
                {resumableSession.questions.length}
              </div>
              <div className="text-xs text-indigo-100 mt-0.5">
                {resumableSession.config.playerCount === 2
                  ? `${resumableSession.config.player1Name}: ${resumeP1Score} pts · ${resumableSession.config.player2Name}: ${resumeP2Score} pts`
                  : `${resumableSession.config.player1Name}: ${resumeP1Score} pts`}
              </div>
            </div>
            <button
              type="button"
              onClick={onDiscardResumable}
              title="Discard saved quiz"
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onResumeQuiz}
            className="w-full h-12 rounded-xl bg-white text-indigo-700 font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-transform"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Resume Saved Quiz</span>
          </button>
        </div>
      )}

      {/* 1. Players & Names */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
            1. Players
          </h2>
          {config.playerCount === 2 && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {config.player1Name || 'Player 1'} answers 1st
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onChangeConfig({ ...config, playerCount: 1 })}
            className={`h-13 py-3 px-4 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              config.playerCount === 1
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <User className="w-4 h-4" />
            <span>1 Player</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeConfig({ ...config, playerCount: 2 })}
            className={`h-13 py-3 px-4 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              config.playerCount === 2
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>2 Players</span>
          </button>
        </div>

        {config.playerCount === 1 ? (
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Player Name
            </label>
            <input
              type="text"
              maxLength={20}
              value={config.player1Name}
              onChange={(e) =>
                onChangeConfig({ ...config, player1Name: e.target.value })
              }
              placeholder="Player 1"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
                Player 1 (1st Pick)
              </label>
              <input
                type="text"
                maxLength={18}
                value={config.player1Name}
                onChange={(e) =>
                  onChangeConfig({ ...config, player1Name: e.target.value })
                }
                placeholder="Player 1"
                className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={swapPlayers}
              title="Swap Player 1 and Player 2"
              aria-label="Swap Player 1 and Player 2"
              className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-indigo-500 active:scale-95 transition-all shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-sky-600 dark:text-sky-400 mb-1">
                Player 2 (2nd Pick)
              </label>
              <input
                type="text"
                maxLength={18}
                value={config.player2Name}
                onChange={(e) =>
                  onChangeConfig({ ...config, player2Name: e.target.value })
                }
                placeholder="Player 2"
                className="w-full h-11 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        )}
      </section>

      {/* 2. Answer Format (Multiple Choice vs Open-Ended) */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
          2. Question Style
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onChangeConfig({ ...config, answerFormat: 'multiple_choice' })
            }
            className={`py-3 px-3.5 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              config.answerFormat === 'multiple_choice'
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>Multiple Choice</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeConfig({ ...config, answerFormat: 'open_ended' })
            }
            className={`py-3 px-3.5 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              config.answerFormat === 'open_ended'
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Open-Ended</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {config.answerFormat === 'multiple_choice'
            ? config.playerCount === 2
              ? '4 options per question. Player 1 picks first (choice stays visible), then Player 2 picks.'
              : '4 options per question. Tap an option to lock in your answer.'
            : 'Question only — say guesses aloud, tap "Reveal Answer" to award points, or tap "Show 4 Choices" as a hint.'}
        </p>
      </section>

      {/* 3. Optional Timer */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
              3. Question Timer
            </h2>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={config.timerEnabled}
            onClick={() =>
              onChangeConfig({ ...config, timerEnabled: !config.timerEnabled })
            }
            className={`relative inline-flex h-7 w-13 items-center rounded-full transition-colors px-1 ${
              config.timerEnabled
                ? 'bg-indigo-600'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
            style={{ width: '52px' }}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                config.timerEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {config.timerEnabled ? (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-4 gap-2 flex-1">
                {TIMER_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, timerSeconds: sec })
                    }
                    className={`h-10 rounded-xl font-bold text-xs border transition-all ${
                      config.timerSeconds === sec
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    timerSeconds: Math.max(10, config.timerSeconds - 5),
                  })
                }
                className="h-9 w-9 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>
                  {config.timerSeconds} seconds{' '}
                  {config.playerCount === 2 ? 'per player' : 'per question'}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    timerSeconds: Math.min(120, config.timerSeconds + 5),
                  })
                }
                className="h-9 w-9 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No time limit — take as long as you like on each question.
          </p>
        )}
      </section>

      {/* 4. Difficulty Checkboxes */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
            4. Difficulties & Points
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tick any mix
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => {
            const active = config.selectedDifficulties.includes(diff);
            const meta = DIFFICULTY_META[diff];
            return (
              <button
                key={diff}
                type="button"
                onClick={() => toggleDifficulty(diff)}
                className={`p-2.5 sm:p-3 rounded-xl border-2 text-left transition-all flex flex-col justify-between min-h-[68px] ${
                  active
                    ? meta.activeBoxClass
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <span className="font-bold text-xs sm:text-sm">{meta.label}</span>
                  <span
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-md flex items-center justify-center shrink-0 border ${
                      active
                        ? 'bg-current/15 border-current'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {active && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />}
                  </span>
                </div>
                <span className="text-xs font-semibold mt-1 opacity-90">
                  {meta.points} {meta.points === 1 ? 'point' : 'points'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Categories, Shuffled vs Per-Category Rounds, and Question Count */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
          5. Categories & Question Count
        </h2>

        {/* Shuffled vs Per Category Toggle */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onChangeConfig({ ...config, structureMode: 'shuffled' })
            }
            className={`py-3 px-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              config.structureMode === 'shuffled'
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Shuffle className="w-4 h-4 shrink-0" />
            <span>Shuffled Mix</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeConfig({ ...config, structureMode: 'per_category' })
            }
            className={`py-3 px-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              config.structureMode === 'per_category'
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>Per Category</span>
          </button>
        </div>

        {/* Question Count Picker */}
        {config.structureMode === 'shuffled' ? (
          <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Total Questions in Quiz
              </span>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {config.totalQuestions} questions
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {SHUFFLED_COUNT_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    onChangeConfig({ ...config, totalQuestions: n })
                  }
                  className={`h-9 rounded-lg font-bold text-xs border transition-all ${
                    config.totalQuestions === n
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    totalQuestions: Math.max(1, config.totalQuestions - 1),
                  })
                }
                className="h-9 px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-bold flex items-center gap-1 text-slate-700 dark:text-slate-200"
              >
                <Minus className="w-3.5 h-3.5" /> 1
              </button>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Custom count: {config.totalQuestions}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    totalQuestions: Math.min(100, config.totalQuestions + 1),
                  })
                }
                className="h-9 px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-bold flex items-center gap-1 text-slate-700 dark:text-slate-200"
              >
                <Plus className="w-3.5 h-3.5" /> 1
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Questions per Selected Category
              </span>
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {config.selectedCategories.length} × {config.questionsPerCategory} ={' '}
                {calculatedTotalQuestions} total
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {PER_CAT_COUNT_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    onChangeConfig({ ...config, questionsPerCategory: n })
                  }
                  className={`h-9 rounded-lg font-bold text-xs border transition-all ${
                    config.questionsPerCategory === n
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {n} / round
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    questionsPerCategory: Math.max(
                      1,
                      config.questionsPerCategory - 1
                    ),
                  })
                }
                className="h-9 px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-bold flex items-center gap-1 text-slate-700 dark:text-slate-200"
              >
                <Minus className="w-3.5 h-3.5" /> 1
              </button>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {config.questionsPerCategory} per category round
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    questionsPerCategory: Math.min(
                      25,
                      config.questionsPerCategory + 1
                    ),
                  })
                }
                className="h-9 px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-bold flex items-center gap-1 text-slate-700 dark:text-slate-200"
              >
                <Plus className="w-3.5 h-3.5" /> 1
              </button>
            </div>
          </div>
        )}

        {/* Category Multi-Select Chips */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {config.selectedCategories.length} of {CATEGORIES.length} categories
              selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    selectedCategories: [...ALL_CATEGORY_IDS],
                  })
                }
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Select All
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    selectedCategories: [],
                  })
                }
                className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:underline"
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => {
              const selected = config.selectedCategories.includes(cat.id);
              const unseenInCat = availability.perCategoryUnseen[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`min-h-[58px] px-2.5 py-2 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-1.5 ${
                    selected
                      ? cat.chipActiveClass
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base sm:text-lg shrink-0">{cat.emoji}</span>
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm leading-tight">
                        {cat.label}
                      </div>
                      <div className="text-[11px] opacity-75 mt-0.5">
                        {unseenInCat.toLocaleString()} fresh
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-md flex items-center justify-center shrink-0 border ${
                      selected
                        ? 'bg-current/15 border-current'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sticky Bottom Launch Bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 backdrop-blur-md bg-white/90 dark:bg-slate-950/90 border-t border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {canStart
                ? `${calculatedTotalQuestions} ${
                    calculatedTotalQuestions === 1 ? 'Question' : 'Questions'
                  } Ready`
                : 'Select at least 1 category'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {availability.unseenMatching.toLocaleString()} unseen in pool
            </div>
          </div>

          <button
            type="button"
            disabled={!canStart}
            onClick={onStartQuiz}
            className={`h-13 px-6 py-3.5 rounded-2xl font-extrabold text-sm sm:text-base flex items-center gap-2 shadow-lg transition-all shrink-0 ${
              canStart
                ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white active:scale-95 hover:opacity-95'
                : 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Quiz</span>
          </button>
        </div>
      </div>
    </div>
  );
};
