import { useQuiz } from '../state/QuizContext';
import { useStartTest } from '../state/useStartTest';
import { BOOKMARKS_SCOPE, questionsById } from '../lib/dataset';
import { BookmarkButton } from './BookmarkButton';
import { FullExplanation } from './FullExplanation';

export function Bookmarks() {
  const { state, dispatch, prefs } = useQuiz();
  const { start } = useStartTest();
  const onStart = (questionIds: string[]) =>
    start({
      scope: BOOKMARKS_SCOPE,
      questionIds,
      shuffleQuestions: prefs.shuffleQuestions,
      shuffleOptions: prefs.shuffleOptions,
      instantFeedback: prefs.instantFeedback,
    });
  // Skip ids that no longer exist in the question set
  const questions = state.bookmarks.map(id => questionsById.get(id)).filter(q => q !== undefined);

  const clear = () => {
    if (window.confirm(`Remove all ${questions.length} bookmarks?`)) dispatch({ type: 'CLEAR_BOOKMARKS' });
  };

  return (
    <section className="stack-lg" aria-labelledby="bookmarks-h">
      <div className="row between wrap">
        <h1 id="bookmarks-h">
          Bookmarks <span className="muted">({questions.length})</span>
        </h1>
        <div className="row">
          <button className="btn ghost" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'home' } })}>
            ← Home
          </button>
          {questions.length > 0 && (
            <>
              <button className="btn ghost small" onClick={clear}>
                Clear all
              </button>
              <button className="btn primary" onClick={() => onStart(questions.map(q => q.id))}>
                Practice bookmarked ({questions.length})
              </button>
            </>
          )}
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="card muted small">
          No bookmarks yet. Click <strong>☆ Bookmark</strong> on any question during a test or in the results review to
          save it here.
        </div>
      ) : (
        <ul className="bm-list">
          {questions.map(q => (
            <li key={q.id} className="card bm-item">
              <div className="row between">
                <div className="row wrap">
                  <span className="badge">{q.categoryName}</span>
                  <span className={`badge diff-${q.difficulty}`}>{q.difficulty}</span>
                </div>
                <BookmarkButton questionId={q.id} compact />
              </div>
              <p className="bm-q">{q.question}</p>
              <details>
                <summary>Show answer</summary>
                <div className="bm-answer">
                  <p>
                    <strong className="ok">✓ {q.options[q.answerIndex]}</strong>
                  </p>
                  <p className="muted small">{q.explanation}</p>
                  <FullExplanation text={q.details} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
