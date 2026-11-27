export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  id: string;
  category: string;
  categoryName: string;
  difficulty: Difficulty;
  question: string;
  options: string[]; // length 4
  answerIndex: number; // 0..3, in dataset order
  explanation: string;
  /** Longer, plain-language explanation shown in a collapsed section. */
  details?: string;
}

export interface Category {
  id: string;
  name: string;
  count: number;
}

export interface Dataset {
  meta: { title: string; version: string; generated: string; questionCount: number; categories: Category[] };
  questions: Question[];
}

/** 'all' = full test, 'bookmarks' = bookmarked questions, otherwise a category id */
export type TestScope = 'all' | string;

export interface AttemptSettings {
  scope: TestScope;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  /** Reveal correct/incorrect + explanation after each answer is checked. */
  instantFeedback?: boolean;
  /** When set, the attempt uses exactly these questions (e.g. "retry incorrect only"). */
  questionIds?: string[];
  /** Created by "Retry incorrect only". */
  isRetry?: boolean;
  /** Full test only: optional categories (see OPTIONAL_FULL_TEST_CATEGORIES) that were ticked to include. */
  includeCategories?: string[];
}

export interface AttemptItem {
  questionId: string;
  /** optionOrder[displayPos] = original option index */
  optionOrder: number[];
  /** original option index the user picked, or null */
  selected: number | null;
  /** Instant-feedback mode: the answer was checked and is now locked. */
  checked?: boolean;
}

export interface CategoryScore {
  categoryId: string;
  name: string;
  correct: number;
  total: number;
}

export interface AttemptResult {
  correct: number;
  total: number;
  percent: number; // 0..100, 1 decimal
  byCategory: CategoryScore[];
}

export interface Attempt {
  id: string;
  datasetVersion: string;
  settings: AttemptSettings;
  items: AttemptItem[];
  currentIndex: number;
  startedAt: string; // ISO
  submittedAt: string | null; // null = in progress
  durationSec: number | null;
  result: AttemptResult | null;
}

export type Screen =
  | { name: 'home' }
  | { name: 'quiz' }
  | { name: 'results'; attemptId: string }
  | { name: 'history' }
  | { name: 'bookmarks' }
  | { name: 'preview'; categoryId: string };

/** Test settings chosen on the home page; remembered between visits. */
export interface TestPrefs {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  instantFeedback: boolean;
  /** Optional categories to include in the full test. */
  fullTestInclude: string[];
}
