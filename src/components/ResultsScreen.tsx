import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CATEGORY_MAP, DIFFICULTY_META } from '../constants/categories';
import {
  ActiveQuizSession,
  CategoryId,
  CompletedMatchSummary,
} from '../types';
import { soundEffects } from '../utils/sound';
import { TIMEOUT_SENTINEL } from './QuizScreen';

interface ResultsScreenProps {
  session: ActiveQuizSession;
  summary: CompletedMatchSummary;
  onPlayAgain: () => void;
  onGoHome: () => void;
  onOpenScoreboard: () => void;
  soundEnabled: boolean;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  session,
  summary,
  onPlayAgain,
  onGoHome,
  onOpenScoreboard,
  soundEnabled,
}) => {
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    soundEffects.fanfare(soundEnabled);
    try {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 },
      });
    } catch {
      // ignore confetti error in headless environments
    }
  }, [soundEnabled]);

  const { config, questions, records } = session;
  const recordMap = new Map(records.map((r) => [r.questionId, r]));

  const winnerTitle =
    config.playerCount === 1
      ? `${config.player1Name} Scored ${summary.p1Score} pts!`
      : summary.winner === 'draw'
      ? "It's a Tie!"
      : summary.winner === 'p1'
      ? `${config.player1Name} Wins!`
      : `${config.player2Name} Wins!`;

  const categoryEntries = Object.entries(summary.categoryBreakdown || {}) as [
    CategoryId,
    NonNullable<CompletedMatchSummary['categoryBreakdown'][CategoryId]>
  ][];

  return (
    <div className="max-w-2xl mx-auto px-4 pt-5 pb-16 space-y-5">
      {/* Winner Hero Card */}
      <section className="p-6 rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-sky-600 text-white text-center shadow-xl space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto">
          <Trophy className="w-9 h-9 text-amber-300" />
        </div>

        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-indigo-200">
            Quiz Complete · {summary.totalQuestions}{' '}
            {summary.totalQuestions === 1 ? 'Question' : 'Questions'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">{winnerTitle}</h1>
        </div>

        {config.playerCount === 2 ? (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div
              className={`p-4 rounded-2xl backdrop-blur-sm border ${
                summary.winner === 'p1'
                  ? 'bg-white/25 border-amber-300/70'
                  : 'bg-white/10 border-white/15'
              }`}
            >
              <div className="text-xs font-bold text-indigo-100 truncate">
                {config.player1Name}
              </div>
              <div className="text-3xl font-black mt-1">
                {summary.p1Score}{' '}
                <span className="text-sm font-bold opacity-80">pts</span>
              </div>
              <div className="text-xs text-indigo-100 mt-0.5">
                {summary.p1Correct}/{summary.totalQuestions} correct (
                {Math.round((summary.p1Correct / summary.totalQuestions) * 100)}%)
              </div>
            </div>

            <div
              className={`p-4 rounded-2xl backdrop-blur-sm border ${
                summary.winner === 'p2'
                  ? 'bg-white/25 border-amber-300/70'
                  : 'bg-white/10 border-white/15'
              }`}
            >
              <div className="text-xs font-bold text-indigo-100 truncate">
                {config.player2Name}
              </div>
              <div className="text-3xl font-black mt-1">
                {summary.p2Score}{' '}
                <span className="text-sm font-bold opacity-80">pts</span>
              </div>
              <div className="text-xs text-indigo-100 mt-0.5">
                {summary.p2Correct}/{summary.totalQuestions} correct (
                {Math.round((summary.p2Correct / summary.totalQuestions) * 100)}%)
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-white/15 border border-white/20 max-w-xs mx-auto">
            <div className="text-3xl font-black">
              {summary.p1Score}{' '}
              <span className="text-base font-semibold opacity-80">
                / {summary.maxPossibleScore} pts
              </span>
            </div>
            <div className="text-xs text-indigo-100 mt-1">
              {summary.p1Correct} of {summary.totalQuestions} correct (
              {Math.round((summary.p1Correct / summary.totalQuestions) * 100)}%)
            </div>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="h-12 rounded-xl bg-white text-indigo-700 font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="h-12 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <Home className="w-4 h-4" />
            <span>Quiz Setup</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenScoreboard}
          className="text-xs font-bold text-amber-200 hover:underline inline-flex items-center gap-1"
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Saved to Road Trip Scoreboard — View Overall Standings →</span>
        </button>
      </section>

      {/* Category Breakdown */}
      {categoryEntries.length > 0 && (
        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h2 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Category Breakdown
          </h2>

          <div className="space-y-2">
            {categoryEntries.map(([catId, b]) => {
              const meta = CATEGORY_MAP[catId];
              return (
                <div
                  key={catId}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg">{meta.emoji}</span>
                      <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {meta.label}
                      </div>
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                      {b.asked} {b.asked === 1 ? 'question' : 'questions'}
                    </div>
                  </div>

                  {config.playerCount === 2 ? (
                    <div className="grid grid-cols-2 sm:flex items-center gap-2 text-xs font-bold">
                      <span className="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-center truncate">
                        {config.player1Name}: {b.p1Points} pts ({b.p1Correct}/
                        {b.asked})
                      </span>
                      <span className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 text-center truncate">
                        {config.player2Name}: {b.p2Points} pts ({b.p2Correct}/
                        {b.asked})
                      </span>
                    </div>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold self-start sm:self-auto shrink-0">
                      {b.p1Points}/{b.maxPoints} pts ({b.p1Correct}/{b.asked})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Expandable Full Question Review */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowReview(!showReview)}
          className="w-full p-4 sm:p-5 flex items-center justify-between text-left font-bold text-sm text-slate-900 dark:text-white"
        >
          <span>
            Review {questions.length === 1 ? 'Question & Answer' : `All ${questions.length} Questions & Answers`}
          </span>
          {showReview ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </button>

        {showReview && (
          <div className="px-4 pb-4 space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
            {questions.map((q, i) => {
              const rec = recordMap.get(q.id);
              const catMeta = CATEGORY_MAP[q.category];
              const diffMeta = DIFFICULTY_META[q.difficulty];

              const formatPick = (choice: string | null | undefined, correct: boolean) => {
                if (rec?.effectiveFormat === 'open_ended') {
                  return correct ? 'Correct (Verbal)' : 'Missed';
                }
                if (!choice || choice === TIMEOUT_SENTINEL) return 'Timed out';
                return choice;
              };

              return (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="text-slate-500 dark:text-slate-400">
                      Q{i + 1} · {catMeta.emoji} {catMeta.shortLabel}
                    </span>
                    <span className={diffMeta.badgeClass + ' px-2 py-0.5 rounded border'}>
                      {diffMeta.label} ({q.points} pt{q.points > 1 ? 's' : ''})
                    </span>
                  </div>

                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    {q.question}
                  </div>

                  <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Answer: {q.correctAnswer}
                  </div>

                  {rec && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        {rec.p1Correct ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        )}
                        <span className="font-bold">{config.player1Name}:</span>
                        <span className="truncate">
                          {formatPick(rec.p1Choice, rec.p1Correct)}
                        </span>
                      </div>

                      {config.playerCount === 2 && (
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          {rec.p2Correct ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          )}
                          <span className="font-bold">{config.player2Name}:</span>
                          <span className="truncate">
                            {formatPick(rec.p2Choice, rec.p2Correct)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
