export type CategoryId =
  | 'general_knowledge'
  | 'science_and_nature'
  | 'history'
  | 'geography'
  | 'politics'
  | 'music'
  | 'film_and_tv'
  | 'sport_and_leisure'
  | 'arts_and_literature'
  | 'food_and_drink'
  | 'society_and_culture'
  | 'technology_and_gaming';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type AnswerFormat = 'multiple_choice' | 'open_ended';

export type StructureMode = 'shuffled' | 'per_category';

export type ThemeMode = 'light' | 'dark' | 'system';

export type TextSizeMode = 'normal' | 'large';

export interface CompactQuestion {
  id: string;
  c: CategoryId;
  d: Difficulty;
  q: string;
  a: string;
  i: string[];
  rc?: 1; // requiresChoices flag for questions phrased "Which of the following..."
}

export interface QuestionBankPayload {
  version: number;
  generatedAt: string;
  totalCount: number;
  stats: Record<
    CategoryId,
    { total: number; easy: number; medium: number; hard: number }
  >;
  questions: CompactQuestion[];
}

export interface QuizConfig {
  playerCount: 1 | 2;
  player1Name: string;
  player2Name: string;
  answerFormat: AnswerFormat;
  timerEnabled: boolean;
  timerSeconds: number;
  structureMode: StructureMode;
  totalQuestions: number;
  questionsPerCategory: number;
  selectedCategories: CategoryId[];
  selectedDifficulties: Difficulty[];
}

export interface AppPreferences {
  theme: ThemeMode;
  textSize: TextSizeMode;
  soundEnabled: boolean;
}

export interface PreparedQuestion {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  points: number;
  question: string;
  correctAnswer: string;
  choices: string[]; // deterministically shuffled 4 choices
  roundIndex: number;
  roundName: string;
}

export type TurnPhase = 'p1_turn' | 'p2_turn' | 'revealed';

export interface QuestionAnswerRecord {
  questionId: string;
  category: CategoryId;
  difficulty: Difficulty;
  pointsPossible: number;
  effectiveFormat: AnswerFormat;
  usedChoicesHint: boolean;
  p1Choice: string | null; // '__TIMEOUT__' when timer expires without choice
  p2Choice: string | null;
  p1Correct: boolean;
  p2Correct: boolean;
  p1Points: number;
  p2Points: number;
}

export interface ActiveQuizSession {
  id: string;
  startedAt: string;
  config: QuizConfig;
  questions: PreparedQuestion[];
  rounds: {
    index: number;
    category: CategoryId | null;
    title: string;
    startQuestionIndex: number;
    questionCount: number;
  }[];
  currentIndex: number;
  phase: TurnPhase;
  effectiveFormat: AnswerFormat;
  usedChoicesHint: boolean;
  currentP1Choice: string | null;
  currentP2Choice: string | null;
  openEndedP1Correct: boolean;
  openEndedP2Correct: boolean;
  showingRoundSummary: boolean;
  records: QuestionAnswerRecord[];
  isCompleted: boolean;
  savedToScoreboard: boolean;
}

export interface CategoryMatchBreakdown {
  asked: number;
  maxPoints: number;
  p1Correct: number;
  p2Correct: number;
  p1Points: number;
  p2Points: number;
}

export interface CompletedMatchSummary {
  id: string;
  completedAt: string;
  playerCount: 1 | 2;
  player1Name: string;
  player2Name: string;
  p1Score: number;
  p2Score: number;
  p1Correct: number;
  p2Correct: number;
  totalQuestions: number;
  maxPossibleScore: number;
  structureMode: StructureMode;
  answerFormat: AnswerFormat;
  categories: CategoryId[];
  difficulties: Difficulty[];
  winner: 'p1' | 'p2' | 'draw' | 'solo';
  categoryBreakdown: Partial<Record<CategoryId, CategoryMatchBreakdown>>;
}
