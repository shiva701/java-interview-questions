import { useState } from 'react';
import { useQuiz } from '../state/QuizContext';
import { useStartTest } from '../state/useStartTest';
import { categories, questionsForScope } from '../lib/dataset';
import { BookmarkButton } from './BookmarkButton';
import { FullExplanation } from './FullExplanation';

/** Read-only list of a category's questions. Answers stay hidden until revealed. */
export function Preview({ categoryId }: { categoryId: string }) {
  const { dispatch, prefs } = useQuiz();
  const { start } = useStartTest();
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const category = categories.find(c => c.id === categoryId);
  const questions = questionsForScope(categoryId);
  const allShown = questions.length > 0 && revealed.size === questions.length;

  const toggle = (id: string) =>
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () => setRevealed(allShown ? new Set() : new Set(questions.map(q => q.id)));
  const home = () => dispatch({ type: 'NAVIGATE', screen: { name: 'home' } });

  if (!category) {
    return (
      <div className="card stack">
        <p>That category could not be found.</p>
        <button className="btn primary" onClick={home}>
          Go home
        </button>
      </div>
    );
  }

  return (
    <section className="stack-lg" aria-labelledby="preview-h">
      <div className="row between wrap">
        <div className="stack-sm">
          <span className="muted small">Preview · answers hidden</span>
          <h1 id="preview-h">
            {category.name} <span className="muted">({questions.length})</span>
          </h1>
        </div>
        <div className="row wrap">
          <button className="btn ghost" onClick={home}>
            ← Home
          </button>
          <button className="btn secondary" onClick={toggleAll} aria-pressed={allShown}>
            {allShown ? 'Hide all answers' : 'Show all answers'}
          </button>
          <button
            className="btn primary"
            onClick={() =>
              start({
                scope: categoryId,
                shuffleQuestions: prefs.shuffleQuestions,
                shuffleOptions: prefs.shuffleOptions,
                instantFeedback: prefs.instantFeedback,
              })
            }
          >
            Start test
          </button>
        </div>
      </div>

      <ol className="review-list">
        {questions.map((q, i) => {
          const shown = revealed.has(q.id);
          return (
            <li key={q.id} className="card review preview-item">
              <div className="row between wrap">
                <span className="small muted">
                  Q{i + 1} · {q.difficulty}
                </span>
                <BookmarkButton questionId={q.id} />
              </div>
              <h3 className="question-text">{q.question}</h3>
              <ul className="review-options">
                {q.options.map((opt, pos) => {
                  const isAns = shown && pos === q.answerIndex;
                  return (
                    <li key={pos} className={`ropt ${isAns ? 'correct' : ''}`}>
                      <span className="letter">{'ABCD'[pos]}</span>
                      <span className="grow">{opt}</span>
                      {isAns && <span className="tag ok">✓ Correct answer</span>}
                    </li>
                  );
                })}
              </ul>
              {shown && (
                <div className="explanation">
                  <p>
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                  <FullExplanation text={q.details} />
                </div>
              )}
              <button className="btn link small reveal" aria-expanded={shown} onClick={() => toggle(q.id)}>
                {shown ? 'Hide answer' : 'Show answer'}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
