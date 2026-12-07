import React, { useState } from 'react';
import {
  Award,
  Calendar,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { CATEGORY_MAP } from '../constants/categories';
import { CategoryId, CompletedMatchSummary } from '../types';

interface ScoreboardScreenProps {
  matches: CompletedMatchSummary[];
  defaultP1Name: string;
  defaultP2Name: string;
  onBackToSetup: () => void;
  onResetScoreboard: () => void;
}

export const ScoreboardScreen: React.FC<ScoreboardScreenProps> = ({
  matches,
  defaultP1Name,
  defaultP2Name,
  onBackToSetup,
  onResetScoreboard,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const twoPlayerMatches = matches.filter((m) => m.playerCount === 2);
  const soloMatches = matches.filter((m) => m.playerCount === 1);

  const p1Display =
    twoPlayerMatches[0]?.player1Name || defaultP1Name || 'Player 1';
  const p2Display =
    twoPlayerMatches[0]?.player2Name || defaultP2Name || 'Player 2';

  let p1Wins = 0;
  let p2Wins = 0;
  let draws = 0;
  let p1TotalPoints = 0;
  let p2TotalPoints = 0;
  let p1TotalCorrect = 0;
  let p2TotalCorrect = 0;
  let twoPlayerQuestionsAsked = 0;

  // Per-category cumulative accuracy tracking across 2P matches (aligned by player name when swapped!)
  const catStats: Partial<
    Record<
      CategoryId,
      { asked: number; p1Correct: number; p2Correct: number }
    >
  > = {};

  for (const m of twoPlayerMatches) {
    // Match names smartly even if players swapped seats for a quiz!
    const swapped =
      m.player1Name.toLowerCase() === p2Display.toLowerCase() &&
      m.player2Name.toLowerCase() === p1Display.toLowerCase();

    const mP1Score = swapped ? m.p2Score : m.p1Score;
    const mP2Score = swapped ? m.p1Score : m.p2Score;
    const mP1Correct = swapped ? m.p2Correct : m.p1Correct;
    const mP2Correct = swapped ? m.p1Correct : m.p2Correct;

    if (mP1Score > mP2Score) p1Wins++;
    else if (mP2Score > mP1Score) p2Wins++;
    else draws++;

    p1TotalPoints += mP1Score;
    p2TotalPoints += mP2Score;
    p1TotalCorrect += mP1Correct;
    p2TotalCorrect += mP2Correct;
    twoPlayerQuestionsAsked += m.totalQuestions;

    for (const [catKey, b] of Object.entries(m.categoryBreakdown || {})) {
      if (!b) continue;
      const cid = catKey as CategoryId;
      const cur = catStats[cid] || { asked: 0, p1Correct: 0, p2Correct: 0 };
      cur.asked += b.asked;
      cur.p1Correct += swapped ? b.p2Correct : b.p1Correct;
      cur.p2Correct += swapped ? b.p1Correct : b.p2Correct;
      catStats[cid] = cur;
    }
  }

  const p1Acc =
    twoPlayerQuestionsAsked > 0
      ? Math.round((p1TotalCorrect / twoPlayerQuestionsAsked) * 100)
      : 0;
  const p2Acc =
    twoPlayerQuestionsAsked > 0
      ? Math.round((p2TotalCorrect / twoPlayerQuestionsAsked) * 100)
      : 0;

  function findBestCategory(player: 'p1' | 'p2'): string {
    let bestCat: CategoryId | null = null;
    let bestRate = -1;
    for (const [catKey, st] of Object.entries(catStats)) {
      if (!st || st.asked < 2) continue;
      const correct = player === 'p1' ? st.p1Correct : st.p2Correct;
      const rate = correct / st.asked;
      if (rate > bestRate) {
        bestRate = rate;
        bestCat = catKey as CategoryId;
      }
    }
    if (!bestCat) return 'Play more rounds';
    const meta = CATEGORY_MAP[bestCat];
    return `${meta.emoji} ${meta.shortLabel} (${Math.round(bestRate * 100)}%)`;
  }

  const soloPoints = soloMatches.reduce((s, m) => s + m.p1Score, 0);
  const soloCorrect = soloMatches.reduce((s, m) => s + m.p1Correct, 0);
  const soloAsked = soloMatches.reduce((s, m) => s + m.totalQuestions, 0);

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-16 space-y-5">
      {/* Top Mode Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onBackToSetup}
          className="h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <span>Quiz Setup</span>
        </button>
        <button
          type="button"
          className="h-11 rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
        >
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>Trip Scoreboard</span>
        </button>
      </div>

      {matches.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7" />
          </div>
          <h2 className="font-bold text-lg text-slate-900 dark:text-white">
            No Completed Quizzes Yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Finish your first road trip quiz and your head-to-head wins, total
            points, best categories, and match log will appear right here.
          </p>
          <button
            type="button"
            onClick={onBackToSetup}
            className="mt-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm"
          >
            Set Up First Quiz
          </button>
        </div>
      ) : (
        <>
          {/* 2-Player Head-to-Head Hero Card */}
          {twoPlayerMatches.length > 0 && (
            <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Trophy className="w-4 h-4" />
                  <span>Head-to-Head Trip Record</span>
                </div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {twoPlayerMatches.length}{' '}
                  {twoPlayerMatches.length === 1 ? 'quiz' : 'quizzes'}
                </span>
              </div>

              <div className="grid grid-cols-3 items-center text-center gap-2">
                <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                  <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 truncate">
                    {p1Display}
                  </div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">
                    {p1Wins}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {p1Wins === 1 ? 'Win' : 'Wins'}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Draws
                  </div>
                  <div className="text-2xl font-extrabold text-slate-700 dark:text-slate-200 mt-1">
                    {draws}
                  </div>
                  <div className="text-[11px] text-slate-400">Tied</div>
                </div>

                <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/20">
                  <div className="text-xs font-bold text-sky-600 dark:text-sky-400 truncate">
                    {p2Display}
                  </div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">
                    {p2Wins}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {p2Wins === 1 ? 'Win' : 'Wins'}
                  </div>
                </div>
              </div>

              {/* Cumulative Trip Points & Accuracy */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                  <div className="font-bold text-xs text-indigo-600 dark:text-indigo-400 truncate">
                    {p1Display} Stats
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Total Points</span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {p1TotalPoints} pts
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Accuracy</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {p1Acc}% ({p1TotalCorrect}/{twoPlayerQuestionsAsked})
                    </span>
                  </div>
                  <div className="pt-1 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px]">
                    <span className="text-slate-400 block">Strongest Topic</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {findBestCategory('p1')}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                  <div className="font-bold text-xs text-sky-600 dark:text-sky-400 truncate">
                    {p2Display} Stats
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Total Points</span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {p2TotalPoints} pts
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Accuracy</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {p2Acc}% ({p2TotalCorrect}/{twoPlayerQuestionsAsked})
                    </span>
                  </div>
                  <div className="pt-1 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px]">
                    <span className="text-slate-400 block">Strongest Topic</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {findBestCategory('p2')}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 1-Player Solo Summary (if any) */}
          {soloMatches.length > 0 && (
            <section className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    Solo Quizzes ({soloMatches.length})
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {soloPoints} total pts ·{' '}
                    {soloAsked > 0 ? Math.round((soloCorrect / soloAsked) * 100) : 0}%
                    accuracy ({soloCorrect}/{soloAsked})
                  </div>
                </div>
              </div>
              <Flame className="w-5 h-5 text-amber-500" />
            </section>
          )}

          {/* Match History Log */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recent Quizzes
              </h3>
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-xs font-semibold text-slate-400 hover:text-rose-500"
                >
                  Clear Scoreboard
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs font-semibold text-slate-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetScoreboard();
                      setConfirmClear(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Confirm Clear
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {matches.map((m) => {
                const dateStr = new Date(m.completedAt).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>{dateStr}</span>
                        <span>·</span>
                        <span>{m.totalQuestions} Qs</span>
                        <span>·</span>
                        <span>
                          {m.structureMode === 'per_category'
                            ? 'Rounds'
                            : 'Shuffled'}
                        </span>
                      </div>

                      {m.playerCount === 2 ? (
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {m.player1Name}{' '}
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {m.p1Score}
                          </span>{' '}
                          –{' '}
                          <span className="text-sky-600 dark:text-sky-400">
                            {m.p2Score}
                          </span>{' '}
                          {m.player2Name}
                        </div>
                      ) : (
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {m.player1Name}: {m.p1Score} / {m.maxPossibleScore} pts (
                          {m.p1Correct}/{m.totalQuestions})
                        </div>
                      )}
                    </div>

                    {m.playerCount === 2 && (
                      <div
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1 ${
                          m.winner === 'draw'
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            : m.winner === 'p1'
                            ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                            : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>
                          {m.winner === 'draw'
                            ? 'Draw'
                            : m.winner === 'p1'
                            ? m.player1Name
                            : m.player2Name}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
