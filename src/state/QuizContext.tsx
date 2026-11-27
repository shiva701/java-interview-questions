import { createContext, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import {
  loadActive,
  loadAttempts,
  loadBookmarks,
  loadPrefs,
  saveActive,
  saveAttempts,
  saveBookmarks,
  savePrefs,
} from '../lib/storage';
import type { TestPrefs } from '../types';
import { reducer, type Action, type State } from './quizReducer';

interface Ctx {
  state: State;
  dispatch: Dispatch<Action>;
  storageOk: boolean;
  prefs: TestPrefs;
  setPrefs: (p: TestPrefs) => void;
}

const QuizContext = createContext<Ctx | null>(null);

export function QuizProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    screen: { name: 'home' } as State['screen'],
    active: loadActive(),
    attempts: loadAttempts(),
    bookmarks: loadBookmarks(),
  }));
  const [activeOk, setActiveOk] = useState(true);
  const [attemptsOk, setAttemptsOk] = useState(true);
  const [bookmarksOk, setBookmarksOk] = useState(true);
  const [prefs, setPrefsState] = useState<TestPrefs>(loadPrefs);
  const setPrefs = (p: TestPrefs) => {
    setPrefsState(p);
    savePrefs(p);
  };

  // Effect bodies are blocks so they never return a value (React treats it as a cleanup function).
  // Only set state when the flag actually flips: an unconditional setState after every answer
  // adds a re-render per keystroke and trips React's update-depth warning under fast input.
  useEffect(() => {
    const ok = saveActive(state.active);
    // Mirrors the result of a localStorage write (an external system); guarded so it only fires on change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ok !== activeOk) setActiveOk(ok);
  }, [state.active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ok = saveAttempts(state.attempts);
    // Mirrors the result of a localStorage write (an external system); guarded so it only fires on change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ok !== attemptsOk) setAttemptsOk(ok);
  }, [state.attempts]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ok = saveBookmarks(state.bookmarks);
    // Mirrors the result of a localStorage write (an external system); guarded so it only fires on change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ok !== bookmarksOk) setBookmarksOk(ok);
  }, [state.bookmarks]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll to top on screen change
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [state.screen]);

  return (
    <QuizContext.Provider
      value={{ state, dispatch, storageOk: activeOk && attemptsOk && bookmarksOk, prefs, setPrefs }}
    >
      {children}
    </QuizContext.Provider>
  );
}

export function useQuiz(): Ctx {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error('useQuiz must be used inside QuizProvider');
  return ctx;
}
