import { useState } from 'react';
import type { Attempt } from '../types';
import { questionsById } from '../lib/dataset';
import { isCorrect } from '../lib/grading';
import { BookmarkButton } from './BookmarkButton';
import { FullExplanation } from './FullExplanation';

export function ReviewList({ attempt }: { attempt: Attempt }) {
  const [filter, setFilter] = useState<'all' | 'incorrect'>('all');

  const rows = attempt.items
    .map((item, i) => ({ item, i, q: questionsById.get(item.questionId) }))
    .filter(r => r.q !== undefined);
  const missing = attempt.items.length - rows.length;
  const shown = filter === 'all' ? rows : rows.filter(r => !isCorrect(r.item.questionId, r.item.selected));

  return (
    <section className="stack">
      <div className="row between wrap">
        <h2>Review answers</h2>
        <div className="seg" role="group" aria-label="Filter review">
          <button
            className={filter === 'all' ? 'on' : ''}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            All ({rows.length})
          </button>
          <button
            className={filter === 'incorrect' ? 'on' : ''}
            aria-pressed={filter === 'incorrect'}
            onClick={() => setFilter('incorrect')}
          >
            Incorrect only ({rows.filter(r => !isCorrect(r.item.questionId, r.item.selected)).length})
          </button>
        </div>
      </div>
      {missing > 0 && (
        <p className="note small">
          {missing} question{missing > 1 ? 's' : ''} from this attempt no longer exist in the current question set and
          are hidden.
        </p>
      )}
      {shown.length === 0 && <p className="muted">No incorrect answers — nice work!</p>}
      <ol className="review-list">
        {shown.map(({ item, i, q }) => {
          const ok = isCorrect(item.questionId, item.selected);
          return (
            <li key={item.questionId} className={`card review ${ok ? 'r-ok' : 'r-bad'}`}>
              <div className="row between wrap">
                <span className="small muted">
                  Q{i + 1} · {q!.categoryName} · {q!.difficulty}
                </span>
                <div className="row">
                  <span className={`verdict ${ok ? 'ok' : 'bad'}`}>{ok ? '✓ Correct' : '✗ Incorrect'}</span>
                  <BookmarkButton questionId={item.questionId} />
                </div>
              </div>
              <h3 className="question-text">{q!.question}</h3>
              <ul className="review-options">
                {item.optionOrder.map((orig, pos) => {
                  const isAns = orig === q!.answerIndex;
                  const isPick = orig === item.selected;
                  const cls = isAns ? 'correct' : isPick ? 'wrong' : '';
                  return (
                    <li key={orig} className={`ropt ${cls}`}>
                      <span className="letter">{'ABCD'[pos]}</span>
                      <span className="grow">{q!.options[orig]}</span>
                      {isAns && (
                        <span className="tag ok">{isPick ? '✓ Your answer (correct)' : '✓ Correct answer'}</span>
                      )}
                      {isPick && !isAns && <span className="tag bad">✗ Your answer</span>}
                    </li>
                  );
                })}
              </ul>
              <p className="explanation">
                <strong>Explanation:</strong> {q!.explanation}
              </p>
              <FullExplanation text={q!.details} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
