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
      onClick={() => dispatch({ type: 'TOGGLE_BOOKMARK', questionId })}
    >
      <span aria-hidden="true">{on ? '★' : '☆'}</span>
      {!compact && <span>{on ? 'Bookmarked' : 'Bookmark'}</span>}
      {compact && <span className="sr-only">{on ? 'Remove bookmark' : 'Bookmark'}</span>}
    </button>
  );
}
