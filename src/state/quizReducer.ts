import type { Attempt, AttemptSettings, Screen } from '../types';
import { dataset, questionsById, questionsForScope } from '../lib/dataset';
import { shuffle } from '../lib/shuffle';
import { allAnswered, gradeAttempt, isCorrect } from '../lib/grading';

export interface State {
  screen: Screen;
  active: Attempt | null; // in-progress attempt
  attempts: Attempt[]; // submitted, newest first
  bookmarks: string[]; // question ids, most recently bookmarked first
}

export type Action =
  | { type: 'START'; settings: AttemptSettings }
  | { type: 'RESUME' }
  | { type: 'DISCARD_ACTIVE' }
  | { type: 'SELECT'; questionId: string; originalIndex: number }
  | { type: 'CHECK'; questionId: string }
  | { type: 'GOTO'; index: number }
  | { type: 'SUBMIT' }
  | { type: 'RETAKE'; attemptId: string }
  | { type: 'RETRY_INCORRECT'; attemptId: string }
  | { type: 'DELETE_ATTEMPT'; attemptId: string }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'TOGGLE_BOOKMARK'; questionId: string }
  | { type: 'CLEAR_BOOKMARKS' }
  | { type: 'NAVIGATE'; screen: Screen };

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function createAttempt(settings: AttemptSettings): Attempt {
  let qs = settings.questionIds
    ? settings.questionIds.map(id => questionsById.get(id)).filter(q => q !== undefined)
    : questionsForScope(settings.scope, settings.includeCategories);
  if (settings.shuffleQuestions) qs = shuffle(qs);
  return {
    id: newId(),
    datasetVersion: dataset.meta.version,
    settings,
    items: qs.map(q => ({
      questionId: q.id,
      optionOrder: settings.shuffleOptions ? shuffle([0, 1, 2, 3]) : [0, 1, 2, 3],
      selected: null,
    })),
    currentIndex: 0,
    startedAt: new Date().toISOString(),
    submittedAt: null,
    durationSec: null,
    result: null,
  };
}

function start(state: State, settings: AttemptSettings): State {
  const attempt = createAttempt(settings);
  if (attempt.items.length === 0) return state;
  return { ...state, active: attempt, screen: { name: 'quiz' } };
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'START':
      return start(state, action.settings);

    case 'RESUME':
      return state.active ? { ...state, screen: { name: 'quiz' } } : state;

    case 'DISCARD_ACTIVE':
      return { ...state, active: null, screen: state.screen.name === 'quiz' ? { name: 'home' } : state.screen };

    case 'SELECT': {
      if (!state.active) return state;
      return {
        ...state,
        active: {
          ...state.active,
          items: state.active.items.map(i =>
            // a checked answer is locked
            i.questionId === action.questionId && !i.checked ? { ...i, selected: action.originalIndex } : i,
          ),
        },
      };
    }

    case 'CHECK': {
      if (!state.active?.settings.instantFeedback) return state;
      return {
        ...state,
        active: {
          ...state.active,
          items: state.active.items.map(i =>
            i.questionId === action.questionId && i.selected !== null ? { ...i, checked: true } : i,
          ),
        },
      };
    }

    case 'GOTO': {
      if (!state.active) return state;
      const max = state.active.items.length - 1;
      const index = Math.max(0, Math.min(max, action.index));
      return { ...state, active: { ...state.active, currentIndex: index } };
    }

    case 'SUBMIT': {
      const a = state.active;
      if (!a || !allAnswered(a)) return state; // guard
      const now = new Date();
      const submitted: Attempt = {
        ...a,
        submittedAt: now.toISOString(),
        durationSec: Math.max(0, Math.round((now.getTime() - new Date(a.startedAt).getTime()) / 1000)),
      };
      submitted.result = gradeAttempt(submitted);
      return {
        ...state,
        active: null,
        attempts: [submitted, ...state.attempts],
        screen: { name: 'results', attemptId: submitted.id },
      };
    }

    case 'RETAKE': {
      const prev = state.attempts.find(a => a.id === action.attemptId);
      return prev ? start(state, prev.settings) : state;
    }

    case 'RETRY_INCORRECT': {
      const prev = state.attempts.find(a => a.id === action.attemptId);
      if (!prev) return state;
      const wrong = prev.items.filter(i => questionsById.has(i.questionId) && !isCorrect(i.questionId, i.selected));
      if (wrong.length === 0) return state;
      return start(state, { ...prev.settings, questionIds: wrong.map(i => i.questionId), isRetry: true });
    }

    case 'DELETE_ATTEMPT': {
      const attempts = state.attempts.filter(a => a.id !== action.attemptId);
      const screen =
        state.screen.name === 'results' && state.screen.attemptId === action.attemptId
          ? ({ name: 'history' } as Screen)
          : state.screen;
      return { ...state, attempts, screen };
    }

    case 'CLEAR_HISTORY':
      return { ...state, attempts: [], screen: state.screen.name === 'results' ? { name: 'history' } : state.screen };

    case 'TOGGLE_BOOKMARK': {
      const has = state.bookmarks.includes(action.questionId);
      return {
        ...state,
        bookmarks: has
          ? state.bookmarks.filter(id => id !== action.questionId)
          : [action.questionId, ...state.bookmarks],
      };
    }

    case 'CLEAR_BOOKMARKS':
      return { ...state, bookmarks: [] };

    case 'NAVIGATE':
      return { ...state, screen: action.screen };
  }
}
