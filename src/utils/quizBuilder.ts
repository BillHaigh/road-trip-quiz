import { CATEGORIES, CATEGORY_MAP, DIFFICULTY_POINTS } from '../constants/categories';
import {
  ActiveQuizSession,
  CategoryId,
  CategoryMatchBreakdown,
  CompactQuestion,
  CompletedMatchSummary,
  PreparedQuestion,
  QuestionBankPayload,
  QuizConfig,
} from '../types';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface PoolAvailability {
  totalMatching: number;
  unseenMatching: number;
  perCategoryUnseen: Record<CategoryId, number>;
  perCategoryTotal: Record<CategoryId, number>;
  requestedTotal: number;
}

export function getPoolAvailability(
  bank: QuestionBankPayload | null,
  config: QuizConfig,
  seenIds: string[]
): PoolAvailability {
  const perCategoryUnseen = {} as Record<CategoryId, number>;
  const perCategoryTotal = {} as Record<CategoryId, number>;
  for (const cat of CATEGORIES) {
    perCategoryUnseen[cat.id] = 0;
    perCategoryTotal[cat.id] = 0;
  }

  if (!bank) {
    return {
      totalMatching: 0,
      unseenMatching: 0,
      perCategoryUnseen,
      perCategoryTotal,
      requestedTotal:
        config.structureMode === 'shuffled'
          ? config.totalQuestions
          : config.selectedCategories.length * config.questionsPerCategory,
    };
  }

  const seenSet = new Set(seenIds);
  const diffSet = new Set(config.selectedDifficulties);
  const catSet = new Set(config.selectedCategories);
  const isOpenEnded = config.answerFormat === 'open_ended';

  let totalMatching = 0;
  let unseenMatching = 0;

  for (const q of bank.questions) {
    if (!diffSet.has(q.d)) continue;
    if (isOpenEnded && q.rc === 1) continue;

    perCategoryTotal[q.c] = (perCategoryTotal[q.c] || 0) + 1;
    const isSeen = seenSet.has(q.id);
    if (!isSeen) {
      perCategoryUnseen[q.c] = (perCategoryUnseen[q.c] || 0) + 1;
    }

    if (catSet.has(q.c)) {
      totalMatching++;
      if (!isSeen) unseenMatching++;
    }
  }

  const requestedTotal =
    config.structureMode === 'shuffled'
      ? Math.min(config.totalQuestions, Math.max(totalMatching, 1))
      : config.selectedCategories.reduce(
          (sum, catId) =>
            sum + Math.min(config.questionsPerCategory, perCategoryTotal[catId] || 0),
          0
        );

  return {
    totalMatching,
    unseenMatching,
    perCategoryUnseen,
    perCategoryTotal,
    requestedTotal,
  };
}

function pickFromPool(
  candidates: CompactQuestion[],
  count: number,
  seenOrderMap: Map<string, number>
): CompactQuestion[] {
  const unseen: CompactQuestion[] = [];
  const seen: CompactQuestion[] = [];

  for (const q of candidates) {
    if (seenOrderMap.has(q.id)) {
      seen.push(q);
    } else {
      unseen.push(q);
    }
  }

  const shuffledUnseen = shuffleArray(unseen);
  if (shuffledUnseen.length >= count) {
    return shuffledUnseen.slice(0, count);
  }

  // Fallback to oldest-seen first if narrow filter runs out of unseen questions
  seen.sort(
    (a, b) => (seenOrderMap.get(a.id) ?? 0) - (seenOrderMap.get(b.id) ?? 0)
  );
  const needed = count - shuffledUnseen.length;
  return shuffleArray([...shuffledUnseen, ...seen.slice(0, needed)]);
}

function toPreparedQuestion(
  q: CompactQuestion,
  roundIndex: number,
  roundName: string
): PreparedQuestion {
  return {
    id: q.id,
    category: q.c,
    difficulty: q.d,
    points: DIFFICULTY_POINTS[q.d],
    question: q.q,
    correctAnswer: q.a,
    choices: shuffleArray([q.a, ...q.i]),
    roundIndex,
    roundName,
  };
}

export function buildQuizSession(
  bank: QuestionBankPayload,
  config: QuizConfig,
  seenOrderedIds: string[]
): ActiveQuizSession {
  const seenOrderMap = new Map<string, number>();
  seenOrderedIds.forEach((id, idx) => seenOrderMap.set(id, idx));

  const diffSet = new Set(config.selectedDifficulties);
  const catSet = new Set(config.selectedCategories);
  const isOpenEnded = config.answerFormat === 'open_ended';

  const eligible = bank.questions.filter(
    (q) =>
      catSet.has(q.c) &&
      diffSet.has(q.d) &&
      !(isOpenEnded && q.rc === 1)
  );

  const questions: PreparedQuestion[] = [];
  const rounds: ActiveQuizSession['rounds'] = [];

  if (config.structureMode === 'shuffled') {
    const picked = pickFromPool(eligible, config.totalQuestions, seenOrderMap);
    picked.forEach((q) => {
      questions.push(toPreparedQuestion(q, 0, 'Mixed Categories'));
    });
    rounds.push({
      index: 0,
      category: null,
      title: 'Mixed Categories',
      startQuestionIndex: 0,
      questionCount: questions.length,
    });
  } else {
    // Per-Category Rounds in canonical category order
    const orderedSelectedCats = CATEGORIES.map((c) => c.id).filter((id) =>
      catSet.has(id)
    );
    let roundIdx = 0;
    for (const catId of orderedSelectedCats) {
      const catPool = eligible.filter((q) => q.c === catId);
      if (catPool.length === 0) continue;
      const picked = pickFromPool(
        catPool,
        config.questionsPerCategory,
        seenOrderMap
      );
      if (picked.length === 0) continue;

      const startIdx = questions.length;
      const catLabel = CATEGORY_MAP[catId].label;
      picked.forEach((q) => {
        questions.push(toPreparedQuestion(q, roundIdx, catLabel));
      });
      rounds.push({
        index: roundIdx,
        category: catId,
        title: catLabel,
        startQuestionIndex: startIdx,
        questionCount: picked.length,
      });
      roundIdx++;
    }
  }

  return {
    id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startedAt: new Date().toISOString(),
    config: {
      ...config,
      player1Name: config.player1Name.trim() || 'Player 1',
      player2Name: config.player2Name.trim() || 'Player 2',
    },
    questions,
    rounds,
    currentIndex: 0,
    phase: 'p1_turn',
    effectiveFormat: config.answerFormat,
    usedChoicesHint: false,
    currentP1Choice: null,
    currentP2Choice: null,
    openEndedP1Correct: false,
    openEndedP2Correct: false,
    showingRoundSummary: false,
    records: [],
    isCompleted: false,
    savedToScoreboard: false,
  };
}

export function buildCompletedMatchSummary(
  session: ActiveQuizSession
): CompletedMatchSummary {
  let p1Score = 0;
  let p2Score = 0;
  let p1Correct = 0;
  let p2Correct = 0;
  let maxPossibleScore = 0;
  const categoryBreakdown: Partial<Record<CategoryId, CategoryMatchBreakdown>> = {};

  for (const rec of session.records) {
    p1Score += rec.p1Points;
    p2Score += rec.p2Points;
    if (rec.p1Correct) p1Correct++;
    if (rec.p2Correct) p2Correct++;
    maxPossibleScore += rec.pointsPossible;

    const existing = categoryBreakdown[rec.category] || {
      asked: 0,
      maxPoints: 0,
      p1Correct: 0,
      p2Correct: 0,
      p1Points: 0,
      p2Points: 0,
    };
    existing.asked += 1;
    existing.maxPoints += rec.pointsPossible;
    if (rec.p1Correct) existing.p1Correct += 1;
    if (rec.p2Correct) existing.p2Correct += 1;
    existing.p1Points += rec.p1Points;
    existing.p2Points += rec.p2Points;
    categoryBreakdown[rec.category] = existing;
  }

  let winner: CompletedMatchSummary['winner'] = 'solo';
  if (session.config.playerCount === 2) {
    if (p1Score > p2Score) winner = 'p1';
    else if (p2Score > p1Score) winner = 'p2';
    else winner = 'draw';
  }

  return {
    id: session.id,
    completedAt: new Date().toISOString(),
    playerCount: session.config.playerCount,
    player1Name: session.config.player1Name,
    player2Name: session.config.player2Name,
    p1Score,
    p2Score,
    p1Correct,
    p2Correct,
    totalQuestions: session.questions.length,
    maxPossibleScore,
    structureMode: session.config.structureMode,
    answerFormat: session.config.answerFormat,
    categories: [...session.config.selectedCategories],
    difficulties: [...session.config.selectedDifficulties],
    winner,
    categoryBreakdown,
  };
}
