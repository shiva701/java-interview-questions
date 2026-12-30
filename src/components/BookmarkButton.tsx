import { useQuiz } from '../state/QuizContext';

export function BookmarkButton({ questionId, compact = false }: { questionId: string; compact?: boolean }) {
  const { state, dispatch } = useQuiz();
  const on = state.bookmarks.includes(questionId);
  return (
    <button
      type="button"
      className={`bookmark ${on ? 'on' : ''}`}
      aria-pressed={on}
      title={on ? 'Remove bookmark' : 'Bookmark this question'}
      onClick={e => {
        dispatch({ type: 'TOGGLE_BOOKMARK', questionId });
        // After a mouse click, drop focus so a later Enter goes to the quiz shortcuts
        // (check / next) instead of toggling the bookmark again. Keyboard users keep focus.
        if (e.detail > 0) e.currentTarget.blur();
      }}
    >
      <span aria-hidden="true">{on ? '★' : '☆'}</span>
      {!compact && <span>{on ? 'Bookmarked' : 'Bookmark'}</span>}
      {compact && <span className="sr-only">{on ? 'Remove bookmark' : 'Bookmark'}</span>}
    </button>
  );
}
