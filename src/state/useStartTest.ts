import { useCallback } from 'react';
import type { AttemptSettings } from '../types';
import { useQuiz } from './QuizContext';
import { settingsLabel } from '../lib/dataset';
import { answeredCount } from '../lib/grading';

/** Starts/retakes a test, confirming first if an in-progress attempt would be replaced. */
export function useStartTest() {
  const { state, dispatch } = useQuiz();

  const confirmReplace = useCallback((): boolean => {
    const a = state.active;
    if (!a) return true;
    return window.confirm(
      `You have an unfinished test (${settingsLabel(a.settings)}, ${answeredCount(a)}/${a.items.length} answered).\n\nStart a new one and discard it?`,
    );
  }, [state.active]);

  return {
    start: (settings: AttemptSettings) => confirmReplace() && dispatch({ type: 'START', settings }),
    retake: (attemptId: string) => confirmReplace() && dispatch({ type: 'RETAKE', attemptId }),
    retryIncorrect: (attemptId: string) => confirmReplace() && dispatch({ type: 'RETRY_INCORRECT', attemptId }),
  };
}
