import type { AttemptItem, Question } from '../types';
import { BookmarkButton } from './BookmarkButton';
import { FullExplanation } from './FullExplanation';

interface Props {
  item: AttemptItem;
  question: Question;
  index: number;
  total: number;
  onSelect: (originalIndex: number) => void;
}

export function QuestionCard({ item, question: q, index, total, onSelect }: Props) {
  const revealed = !!item.checked;
  const correct = revealed && item.selected === q.answerIndex;

  return (
    <article className="card question-card" aria-labelledby={`q-${q.id}`}>
      <div className="row between wrap">
        <span className="muted small">
          Question {index + 1} of {total}
        </span>
        <div className="row">
          <span className="badge">{q.categoryName}</span>
          <span className={`badge diff-${q.difficulty}`}>{q.difficulty}</span>
          <BookmarkButton questionId={q.id} />
        </div>
      </div>
      <h2 id={`q-${q.id}`} className="question-text">
        {q.question}
      </h2>
      <div className="options" role="group" aria-label="Answer options">
        {item.optionOrder.map((orig, pos) => {
          const isPick = item.selected === orig;
          const isAns = orig === q.answerIndex;
          const cls = [
            'option',
            isPick ? 'selected' : '',
            revealed && isAns ? 'correct' : '',
            revealed && isPick && !isAns ? 'wrong' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button key={orig} className={cls} aria-pressed={isPick} disabled={revealed} onClick={() => onSelect(orig)}>
              <span className="letter">{'ABCD'[pos]}</span>
              <span className="grow">{q.options[orig]}</span>
              {revealed && isAns && <span className="tag ok">✓ Correct answer</span>}
              {revealed && isPick && !isAns && <span className="tag bad">✗ Your answer</span>}
            </button>
          );
        })}
      </div>
      {revealed && (
        <div className={`feedback ${correct ? 'fb-ok' : 'fb-bad'}`} role="status">
          <strong>{correct ? '✓ Correct!' : '✗ Incorrect'}</strong>
          <p>{q.explanation}</p>
          {/* key resets the open/closed state when moving to another question */}
          <FullExplanation key={q.id} text={q.details} />
        </div>
      )}
    </article>
  );
}
