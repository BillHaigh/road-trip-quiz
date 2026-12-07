import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  HelpCircle,
  Layers,
  LogOut,
  Pause,
  Play,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { CATEGORY_MAP, DIFFICULTY_META } from '../constants/categories';
import {
  ActiveQuizSession,
  QuestionAnswerRecord,
  TextSizeMode,
} from '../types';
import { soundEffects, speakQuestionText, stopSpeaking } from '../utils/sound';

interface QuizScreenProps {
  session: ActiveQuizSession;
  onUpdateSession: (next: ActiveQuizSession) => void;
  onMarkQuestionSeen: (questionId: string) => void;
  onFinishQuiz: (completedSession: ActiveQuizSession) => void;
  onSaveAndExitHome: () => void;
  onQuitAndDiscard: () => void;
  textSize: TextSizeMode;
  soundEnabled: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
export const TIMEOUT_SENTINEL = '__TIMEOUT__';

export const QuizScreen: React.FC<QuizScreenProps> = ({
  session,
  onUpdateSession,
  onMarkQuestionSeen,
  onFinishQuiz,
  onSaveAndExitHome,
  onQuitAndDiscard,
  textSize,
  soundEnabled,
}) => {
  const { config, questions, currentIndex, phase, effectiveFormat } = session;
  const currentQ = questions[currentIndex];
  const catMeta = CATEGORY_MAP[currentQ.category];
  const diffMeta = DIFFICULTY_META[currentQ.difficulty];

  const [showPauseModal, setShowPauseModal] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Per-turn timer state (in milliseconds remaining)
  const [remainingMs, setRemainingMs] = useState(config.timerSeconds * 1000);
  const lastWarnSecRef = useRef<number | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Reset timer whenever question index, turn phase, hint mode, or round summary changes
  useEffect(() => {
    setRemainingMs(config.timerSeconds * 1000);
    lastWarnSecRef.current = null;
  }, [
    currentIndex,
    phase,
    effectiveFormat,
    session.showingRoundSummary,
    config.timerSeconds,
  ]);

  // Stop speech synthesis on question change or unmount
  useEffect(() => {
    stopSpeaking();
    setIsSpeaking(false);
    return () => stopSpeaking();
  }, [currentIndex, session.showingRoundSummary]);

  const isTimerRunning =
    config.timerEnabled &&
    !session.showingRoundSummary &&
    !showPauseModal &&
    (phase === 'p1_turn' || phase === 'p2_turn');

  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = window.setInterval(() => {
      setRemainingMs((prev) => {
        const next = Math.max(0, prev - 100);
        const secCeil = Math.ceil(next / 1000);
        if (
          secCeil <= 5 &&
          secCeil >= 1 &&
          lastWarnSecRef.current !== secCeil
        ) {
          lastWarnSecRef.current = secCeil;
          soundEffects.tickWarning(soundEnabled);
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [isTimerRunning, soundEnabled]);

  // Handle timer reaching 0
  useEffect(() => {
    if (!isTimerRunning || remainingMs > 0) return;

    const cur = sessionRef.current;
    soundEffects.timeout(soundEnabled);

    if (cur.effectiveFormat === 'multiple_choice') {
      if (cur.phase === 'p1_turn') {
        handleMultipleChoicePick(TIMEOUT_SENTINEL);
      } else if (cur.phase === 'p2_turn') {
        handleMultipleChoicePick(TIMEOUT_SENTINEL);
      }
    } else {
      // Open-ended mode timer expiry
      if (cur.config.playerCount === 2 && cur.phase === 'p1_turn') {
        onUpdateSession({ ...cur, phase: 'p2_turn' });
      } else {
        handleRevealOpenEnded();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingMs, isTimerRunning]);

  // Running total scores
  const p1TotalScore = session.records.reduce((s, r) => s + r.p1Points, 0);
  const p2TotalScore = session.records.reduce((s, r) => s + r.p2Points, 0);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    const ok = speakQuestionText(
      currentQ.question,
      effectiveFormat === 'multiple_choice' ? currentQ.choices : undefined
    );
    if (ok) setIsSpeaking(true);
  };

  function handleMultipleChoicePick(choice: string) {
    const cur = sessionRef.current;
    const q = cur.questions[cur.currentIndex];

    if (cur.phase === 'p1_turn') {
      if (cur.config.playerCount === 1) {
        const isCorrect = choice === q.correctAnswer;
        const pts = isCorrect ? q.points : 0;
        if (choice !== TIMEOUT_SENTINEL) {
          if (isCorrect) soundEffects.correct(soundEnabled);
          else soundEffects.wrong(soundEnabled);
        }
        const record: QuestionAnswerRecord = {
          questionId: q.id,
          category: q.category,
          difficulty: q.difficulty,
          pointsPossible: q.points,
          effectiveFormat: 'multiple_choice',
          usedChoicesHint: cur.usedChoicesHint,
          p1Choice: choice,
          p2Choice: null,
          p1Correct: isCorrect,
          p2Correct: false,
          p1Points: pts,
          p2Points: 0,
        };
        onMarkQuestionSeen(q.id);
        onUpdateSession({
          ...cur,
          currentP1Choice: choice,
          phase: 'revealed',
          records: [...cur.records, record],
        });
      } else {
        // 2-Player mode: lock in P1's visible choice and hand turn to Player 2
        if (choice !== TIMEOUT_SENTINEL) {
          soundEffects.lockIn(soundEnabled);
        }
        onUpdateSession({
          ...cur,
          currentP1Choice: choice,
          phase: 'p2_turn',
        });
      }
      return;
    }

    if (cur.phase === 'p2_turn') {
      const p1Pick = cur.currentP1Choice;
      const p1Correct = p1Pick === q.correctAnswer;
      const p2Correct = choice === q.correctAnswer;
      const p1Points = p1Correct ? q.points : 0;
      const p2Points = p2Correct ? q.points : 0;

      if (choice !== TIMEOUT_SENTINEL) {
        if (p1Correct || p2Correct) soundEffects.correct(soundEnabled);
        else soundEffects.wrong(soundEnabled);
      }

      const record: QuestionAnswerRecord = {
        questionId: q.id,
        category: q.category,
        difficulty: q.difficulty,
        pointsPossible: q.points,
        effectiveFormat: 'multiple_choice',
        usedChoicesHint: cur.usedChoicesHint,
        p1Choice: p1Pick,
        p2Choice: choice,
        p1Correct,
        p2Correct,
        p1Points,
        p2Points,
      };
      onMarkQuestionSeen(q.id);
      onUpdateSession({
        ...cur,
        currentP2Choice: choice,
        phase: 'revealed',
        records: [...cur.records, record],
      });
    }
  }

  function handleShowChoicesHint() {
    onUpdateSession({
      ...session,
      effectiveFormat: 'multiple_choice',
      usedChoicesHint: true,
      phase: 'p1_turn',
    });
  }

  function handleRevealOpenEnded() {
    const cur = sessionRef.current;
    const q = cur.questions[cur.currentIndex];
    const record: QuestionAnswerRecord = {
      questionId: q.id,
      category: q.category,
      difficulty: q.difficulty,
      pointsPossible: q.points,
      effectiveFormat: 'open_ended',
      usedChoicesHint: false,
      p1Choice: null,
      p2Choice: null,
      p1Correct: false,
      p2Correct: false,
      p1Points: 0,
      p2Points: 0,
    };
    onMarkQuestionSeen(q.id);
    onUpdateSession({
      ...cur,
      phase: 'revealed',
      openEndedP1Correct: false,
      openEndedP2Correct: false,
      records: [...cur.records, record],
    });
  }

  function toggleOpenEndedCorrect(player: 'p1' | 'p2') {
    if (phase !== 'revealed' || effectiveFormat !== 'open_ended') return;
    const nextP1 =
      player === 'p1' ? !session.openEndedP1Correct : session.openEndedP1Correct;
    const nextP2 =
      player === 'p2' ? !session.openEndedP2Correct : session.openEndedP2Correct;

    if (
      (player === 'p1' && nextP1) ||
      (player === 'p2' && nextP2)
    ) {
      soundEffects.correct(soundEnabled);
    }

    const updatedRecords = [...session.records];
    const lastIdx = updatedRecords.length - 1;
    if (lastIdx >= 0 && updatedRecords[lastIdx].questionId === currentQ.id) {
      updatedRecords[lastIdx] = {
        ...updatedRecords[lastIdx],
        p1Correct: nextP1,
        p2Correct: nextP2,
        p1Points: nextP1 ? currentQ.points : 0,
        p2Points: nextP2 ? currentQ.points : 0,
      };
    }

    onUpdateSession({
      ...session,
      openEndedP1Correct: nextP1,
      openEndedP2Correct: nextP2,
      records: updatedRecords,
    });
  }

  const isLastQuestion = currentIndex >= questions.length - 1;
  const nextQuestion = !isLastQuestion ? questions[currentIndex + 1] : null;
  const isEndOfCategoryRound =
    !isLastQuestion &&
    config.structureMode === 'per_category' &&
    nextQuestion !== null &&
    nextQuestion.roundIndex !== currentQ.roundIndex;

  function handleAdvanceFromRevealed() {
    if (isLastQuestion) {
      const completed: ActiveQuizSession = {
        ...session,
        isCompleted: true,
      };
      onFinishQuiz(completed);
      return;
    }

    if (isEndOfCategoryRound) {
      onUpdateSession({
        ...session,
        showingRoundSummary: true,
      });
      return;
    }

    advanceToNextQuestion();
  }

  function advanceToNextQuestion() {
    onUpdateSession({
      ...session,
      currentIndex: currentIndex + 1,
      phase: 'p1_turn',
      effectiveFormat: config.answerFormat,
      usedChoicesHint: false,
      currentP1Choice: null,
      currentP2Choice: null,
      openEndedP1Correct: false,
      openEndedP2Correct: false,
      showingRoundSummary: false,
    });
  }

  // BETWEEN-ROUND SUMMARY SCREEN (Per-Category Mode)
  if (session.showingRoundSummary && nextQuestion) {
    const completedRound = session.rounds[currentQ.roundIndex];
    const upcomingRound = session.rounds[nextQuestion.roundIndex];
    const completedCatMeta = completedRound?.category
      ? CATEGORY_MAP[completedRound.category]
      : catMeta;
    const upcomingCatMeta = upcomingRound?.category
      ? CATEGORY_MAP[upcomingRound.category]
      : CATEGORY_MAP[nextQuestion.category];

    const roundRecords = session.records.slice(
      completedRound.startQuestionIndex,
      completedRound.startQuestionIndex + completedRound.questionCount
    );
    const roundP1Pts = roundRecords.reduce((s, r) => s + r.p1Points, 0);
    const roundP2Pts = roundRecords.reduce((s, r) => s + r.p2Points, 0);
    const roundP1Right = roundRecords.filter((r) => r.p1Correct).length;
    const roundP2Right = roundRecords.filter((r) => r.p2Correct).length;

    return (
      <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
            <Layers className="w-3.5 h-3.5" />
            <span>
              Round {currentQ.roundIndex + 1} of {session.rounds.length} Complete
            </span>
          </div>

          <div className="text-4xl">{completedCatMeta.emoji}</div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {completedRound.title}
          </h2>

          {config.playerCount === 2 ? (
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 space-y-1">
                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 truncate">
                  {config.player1Name}
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  +{roundP1Pts} pts
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {roundP1Right}/{roundRecords.length} right this round
                </div>
                <div className="pt-1.5 mt-1.5 border-t border-indigo-500/20 text-xs font-bold text-slate-800 dark:text-slate-200">
                  Total: {p1TotalScore} pts
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/25 space-y-1">
                <div className="text-xs font-bold text-sky-600 dark:text-sky-400 truncate">
                  {config.player2Name}
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  +{roundP2Pts} pts
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {roundP2Right}/{roundRecords.length} right this round
                </div>
                <div className="pt-1.5 mt-1.5 border-t border-sky-500/20 text-xs font-bold text-slate-800 dark:text-slate-200">
                  Total: {p2TotalScore} pts
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 space-y-1">
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                +{roundP1Pts} pts ({roundP1Right}/{roundRecords.length} right)
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Running Total: {p1TotalScore} pts
              </div>
            </div>
          )}

          {/* Up Next Preview */}
          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/70 text-left flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-2xl shrink-0">{upcomingCatMeta.emoji}</span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Up Next · Round {nextQuestion.roundIndex + 1}
                </div>
                <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {upcomingRound?.title} ({upcomingRound?.questionCount}{' '}
                  {upcomingRound?.questionCount === 1 ? 'Q' : 'Qs'})
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={advanceToNextQuestion}
            className="w-full h-14 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg active:scale-[0.99]"
          >
            <span>Start Round {nextQuestion.roundIndex + 1}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const timerPct = Math.max(
    0,
    Math.min(100, (remainingMs / (config.timerSeconds * 1000)) * 100)
  );
  const isTimerUrgent = secondsLeft <= 5 && isTimerRunning;

  const questionFontClass =
    textSize === 'large'
      ? 'text-xl sm:text-2xl leading-snug'
      : 'text-lg sm:text-xl leading-snug';
  const choiceFontClass =
    textSize === 'large' ? 'text-base sm:text-lg' : 'text-sm sm:text-base';

  const latestRecord =
    phase === 'revealed' &&
    session.records.length > 0 &&
    session.records[session.records.length - 1].questionId === currentQ.id
      ? session.records[session.records.length - 1]
      : null;

  return (
    <div className="max-w-xl mx-auto px-4 pt-3 pb-24 space-y-4">
      {/* Top Quiz Progress & Live Score Strip */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPauseModal(true)}
            aria-label="Pause or exit quiz"
            className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 shadow-sm"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>

          <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-800 dark:text-slate-200 shadow-sm">
            Q {currentIndex + 1}{' '}
            <span className="text-slate-400 font-semibold">
              / {questions.length}
            </span>
          </div>
        </div>

        {/* Live Running Score Pill(s) */}
        {config.playerCount === 2 ? (
          <div className="flex items-center gap-1.5">
            <div
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                phase === 'p1_turn'
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <span className="truncate max-w-[72px]">{config.player1Name}</span>
              <span
                className={`px-1.5 py-0.2 rounded-md font-black ${
                  phase === 'p1_turn'
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                }`}
              >
                {p1TotalScore}
              </span>
            </div>

            <div
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                phase === 'p2_turn'
                  ? 'bg-sky-600 text-white border-sky-500 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <span className="truncate max-w-[72px]">{config.player2Name}</span>
              <span
                className={`px-1.5 py-0.2 rounded-md font-black ${
                  phase === 'p2_turn'
                    ? 'bg-white/20 text-white'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                }`}
              >
                {p2TotalScore}
              </span>
            </div>
          </div>
        ) : (
          <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-extrabold text-indigo-600 dark:text-indigo-400 shadow-sm">
            Score: {p1TotalScore} pts
          </div>
        )}
      </div>

      {/* Overall Quiz Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-sky-500 transition-all duration-300"
          style={{
            width: `${((currentIndex + (phase === 'revealed' ? 1 : 0)) / questions.length) * 100}%`,
          }}
        />
      </div>

      {/* Active Turn Banner (2-Player Mode) & Timer Countdown */}
      {(config.playerCount === 2 || config.timerEnabled) && phase !== 'revealed' && (
        <div
          className={`p-3 rounded-2xl border flex flex-col gap-2 transition-colors ${
            phase === 'p1_turn'
              ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
              : 'bg-sky-500/10 border-sky-500/30 text-sky-900 dark:text-sky-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="font-extrabold text-sm flex items-center gap-2">
              {config.playerCount === 2 ? (
                phase === 'p1_turn' ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                    <span>{config.player1Name}&apos;s Turn (1st Pick)</span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse" />
                    <span>
                      {config.player2Name}&apos;s Turn (2nd Pick)
                      {session.currentP1Choice === TIMEOUT_SENTINEL && (
                        <span className="ml-1.5 text-xs font-semibold text-rose-500">
                          · {config.player1Name} timed out
                        </span>
                      )}
                    </span>
                  </>
                )
              ) : (
                <span>Time Remaining</span>
              )}
            </div>

            {config.timerEnabled && (
              <div
                className={`px-2.5 py-0.5 rounded-lg font-black text-sm flex items-center gap-1 ${
                  isTimerUrgent
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-white/70 dark:bg-slate-900/70'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{secondsLeft}s</span>
              </div>
            )}
          </div>

          {config.timerEnabled && (
            <div className="h-2 w-full rounded-full bg-slate-300/70 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  isTimerUrgent
                    ? 'bg-rose-500'
                    : phase === 'p1_turn'
                    ? 'bg-indigo-500'
                    : 'bg-sky-500'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Question Card */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {config.structureMode === 'per_category' && (
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                Round {currentQ.roundIndex + 1}/{session.rounds.length}
              </span>
            )}
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${catMeta.badgeClass}`}
            >
              {catMeta.emoji} {catMeta.label}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${diffMeta.badgeClass}`}
            >
              {diffMeta.label} · {currentQ.points}{' '}
              {currentQ.points === 1 ? 'pt' : 'pts'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleSpeech}
            title={isSpeaking ? 'Stop reading aloud' : 'Read question aloud'}
            aria-label={isSpeaking ? 'Stop reading aloud' : 'Read question aloud'}
            className={`h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors ${
              isSpeaking
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>Read</span>
              </>
            )}
          </button>
        </div>

        <h1
          className={`font-extrabold text-slate-900 dark:text-white ${questionFontClass}`}
        >
          {currentQ.question}
        </h1>
      </div>

      {/* MULTIPLE CHOICE OPTIONS */}
      {effectiveFormat === 'multiple_choice' ? (
        <div className="space-y-2.5">
          {currentQ.choices.map((choice, idx) => {
            const pickedByP1 = session.currentP1Choice === choice;
            const pickedByP2 =
              phase === 'revealed' && latestRecord?.p2Choice === choice;
            const isCorrectChoice = choice === currentQ.correctAnswer;

            let cardStyle =
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-indigo-400 dark:hover:border-indigo-500';

            if (phase === 'p2_turn' && pickedByP1) {
              // Keep P1's choice clearly visible while P2 picks (still tappable by P2!)
              cardStyle =
                'bg-indigo-500/10 border-indigo-500 text-slate-900 dark:text-white ring-1 ring-indigo-500/30';
            } else if (phase === 'revealed') {
              if (isCorrectChoice) {
                cardStyle =
                  'bg-emerald-500/15 border-emerald-500 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/40';
              } else if (pickedByP1 || pickedByP2) {
                cardStyle =
                  'bg-rose-500/12 border-rose-500/80 text-rose-950 dark:text-rose-100';
              } else {
                cardStyle =
                  'bg-white/60 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800/70 text-slate-500 dark:text-slate-400 opacity-75';
              }
            }

            return (
              <button
                key={choice}
                type="button"
                disabled={phase === 'revealed'}
                onClick={() => handleMultipleChoicePick(choice)}
                className={`w-full min-h-[58px] p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 shadow-sm active:scale-[0.99] ${cardStyle}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                      phase === 'revealed' && isCorrectChoice
                        ? 'bg-emerald-600 text-white'
                        : phase === 'revealed' && (pickedByP1 || pickedByP2)
                        ? 'bg-rose-600 text-white'
                        : pickedByP1 && phase === 'p2_turn'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {phase === 'revealed' && isCorrectChoice ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      OPTION_LETTERS[idx]
                    )}
                  </span>
                  <span className={`font-bold ${choiceFontClass} break-words`}>
                    {choice}
                  </span>
                </div>

                {/* Visible Player Pick Badges */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                  {pickedByP1 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                        phase === 'revealed'
                          ? isCorrectChoice
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {config.player1Name}
                      {phase === 'revealed' && isCorrectChoice
                        ? ` +${currentQ.points}`
                        : ''}
                    </span>
                  )}
                  {pickedByP2 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                        isCorrectChoice
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {config.player2Name}
                      {isCorrectChoice ? ` +${currentQ.points}` : ''}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {/* Timeout feedback summary if either player timed out */}
          {phase === 'revealed' &&
            (latestRecord?.p1Choice === TIMEOUT_SENTINEL ||
              latestRecord?.p2Choice === TIMEOUT_SENTINEL) && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {latestRecord.p1Choice === TIMEOUT_SENTINEL &&
                latestRecord.p2Choice === TIMEOUT_SENTINEL
                  ? `Both ${config.player1Name} and ${config.player2Name} ran out of time.`
                  : latestRecord.p1Choice === TIMEOUT_SENTINEL
                  ? `${config.player1Name} ran out of time (0 pts).`
                  : `${config.player2Name} ran out of time (0 pts).`}
              </div>
            )}
        </div>
      ) : (
        /* OPEN-ENDED VERBAL PLAY CONTROLS */
        <div className="space-y-3">
          {phase !== 'revealed' ? (
            <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 text-center">
                {config.playerCount === 2
                  ? `Say your guesses out loud (${config.player1Name} first, then ${config.player2Name}), then reveal the answer!`
                  : 'Say your guess out loud, then reveal the answer!'}
              </p>

              {config.timerEnabled &&
                config.playerCount === 2 &&
                phase === 'p1_turn' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSession({ ...session, phase: 'p2_turn' })
                    }
                    className="w-full h-12 rounded-xl bg-sky-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Clock className="w-4 h-4" />
                    <span>
                      {config.player1Name} Ready → Start {config.player2Name}&apos;s
                      Timer
                    </span>
                  </button>
                )}

              <button
                type="button"
                onClick={handleRevealOpenEnded}
                className="w-full h-14 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
              >
                <Eye className="w-5 h-5" />
                <span>Reveal Answer</span>
              </button>

              <button
                type="button"
                onClick={handleShowChoicesHint}
                className="w-full h-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm flex items-center justify-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-amber-500" />
                <span>Show 4 Choices (Hint)</span>
              </button>
            </div>
          ) : (
            /* OPEN-ENDED REVEALED + SELF-SCORING TOGGLES */
            <div className="space-y-3">
              <div className="p-5 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500 text-center space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Correct Answer
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-950 dark:text-emerald-100">
                  {currentQ.correctAnswer}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-center">
                  {config.playerCount === 2
                    ? `Tap everyone who got it right (+${currentQ.points} ${
                        currentQ.points === 1 ? 'pt' : 'pts'
                      })`
                    : 'Did you get it right?'}
                </div>

                {config.playerCount === 2 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleOpenEndedCorrect('p1')}
                      className={`min-h-[58px] p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                        session.openEndedP1Correct
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">{config.player1Name}</span>
                      <span className="text-xs opacity-90">
                        +{currentQ.points}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleOpenEndedCorrect('p2')}
                      className={`min-h-[58px] p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                        session.openEndedP2Correct
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">{config.player2Name}</span>
                      <span className="text-xs opacity-90">
                        +{currentQ.points}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!session.openEndedP1Correct) {
                          toggleOpenEndedCorrect('p1');
                        }
                      }}
                      className={`min-h-[54px] p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 ${
                        session.openEndedP1Correct
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Got It (+{currentQ.points})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (session.openEndedP1Correct) {
                          toggleOpenEndedCorrect('p1');
                        }
                      }}
                      className={`min-h-[54px] p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 ${
                        !session.openEndedP1Correct
                          ? 'bg-rose-600/15 border-rose-500 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Missed (0)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sticky Bottom Next / Round Summary / Finish Button once Revealed */}
      {phase === 'revealed' && (
        <div className="fixed bottom-0 inset-x-0 z-20 backdrop-blur-md bg-white/90 dark:bg-slate-950/90 border-t border-slate-200 dark:border-slate-800 px-4 py-3">
          <div className="max-w-xl mx-auto">
            <button
              type="button"
              onClick={handleAdvanceFromRevealed}
              className="w-full h-14 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg active:scale-[0.99]"
            >
              <span>
                {isLastQuestion
                  ? 'Finish & View Results'
                  : isEndOfCategoryRound
                  ? `End of Round ${currentQ.roundIndex + 1} Summary`
                  : 'Next Question'}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Pause / Exit Modal */}
      {showPauseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white text-center">
              Quiz Paused
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
              Your progress is automatically saved on this phone — you can leave
              and resume from Question {currentIndex + 1} anytime.
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowPauseModal(false)}
                className="w-full h-12 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continue Quiz</span>
              </button>
              <button
                type="button"
                onClick={onSaveAndExitHome}
                className="w-full h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm flex items-center justify-center gap-2"
              >
                <span>Save & Return Home</span>
              </button>
              <button
                type="button"
                onClick={onQuitAndDiscard}
                className="w-full h-11 rounded-xl text-rose-600 dark:text-rose-400 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Quit & Discard This Quiz</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
