import { CategoryId, Difficulty } from '../types';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  emoji: string;
  badgeClass: string;
  chipActiveClass: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'general_knowledge',
    label: 'General Knowledge',
    shortLabel: 'General',
    emoji: '💡',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    chipActiveClass: 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-200',
  },
  {
    id: 'science_and_nature',
    label: 'Science & Nature',
    shortLabel: 'Science',
    emoji: '🔬',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    chipActiveClass: 'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200',
  },
  {
    id: 'history',
    label: 'History',
    shortLabel: 'History',
    emoji: '🏛️',
    badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    chipActiveClass: 'bg-orange-500/15 border-orange-500 text-orange-800 dark:text-orange-200',
  },
  {
    id: 'geography',
    label: 'Geography',
    shortLabel: 'Geography',
    emoji: '🌍',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    chipActiveClass: 'bg-sky-500/15 border-sky-500 text-sky-800 dark:text-sky-200',
  },
  {
    id: 'politics',
    label: 'Politics',
    shortLabel: 'Politics',
    emoji: '🗳️',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    chipActiveClass: 'bg-indigo-500/15 border-indigo-500 text-indigo-800 dark:text-indigo-200',
  },
  {
    id: 'music',
    label: 'Music',
    shortLabel: 'Music',
    emoji: '🎵',
    badgeClass: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
    chipActiveClass: 'bg-pink-500/15 border-pink-500 text-pink-800 dark:text-pink-200',
  },
  {
    id: 'film_and_tv',
    label: 'Film & TV',
    shortLabel: 'Film & TV',
    emoji: '🎬',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    chipActiveClass: 'bg-purple-500/15 border-purple-500 text-purple-800 dark:text-purple-200',
  },
  {
    id: 'sport_and_leisure',
    label: 'Sport & Leisure',
    shortLabel: 'Sport',
    emoji: '⚽',
    badgeClass: 'bg-lime-500/15 text-lime-700 dark:text-lime-300 border-lime-500/30',
    chipActiveClass: 'bg-lime-500/15 border-lime-500 text-lime-800 dark:text-lime-200',
  },
  {
    id: 'arts_and_literature',
    label: 'Arts & Literature',
    shortLabel: 'Arts & Lit',
    emoji: '📚',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    chipActiveClass: 'bg-rose-500/15 border-rose-500 text-rose-800 dark:text-rose-200',
  },
  {
    id: 'food_and_drink',
    label: 'Food & Drink',
    shortLabel: 'Food & Drink',
    emoji: '🍷',
    badgeClass: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
    chipActiveClass: 'bg-red-500/15 border-red-500 text-red-800 dark:text-red-200',
  },
  {
    id: 'society_and_culture',
    label: 'Society & Culture',
    shortLabel: 'Culture',
    emoji: '🎭',
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    chipActiveClass: 'bg-teal-500/15 border-teal-500 text-teal-800 dark:text-teal-200',
  },
  {
    id: 'technology_and_gaming',
    label: 'Technology & Gaming',
    shortLabel: 'Tech & Games',
    emoji: '💻',
    badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    chipActiveClass: 'bg-cyan-500/15 border-cyan-500 text-cyan-800 dark:text-cyan-200',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export const ALL_CATEGORY_IDS: CategoryId[] = CATEGORIES.map((c) => c.id);

export const DIFFICULTY_POINTS: Record<Difficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; points: number; badgeClass: string; activeBoxClass: string }
> = {
  easy: {
    label: 'Easy',
    points: 1,
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    activeBoxClass: 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200',
  },
  medium: {
    label: 'Medium',
    points: 2,
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    activeBoxClass: 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200',
  },
  hard: {
    label: 'Hard',
    points: 3,
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    activeBoxClass: 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200',
  },
};
