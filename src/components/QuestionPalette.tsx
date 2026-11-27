import type { AttemptItem } from '../types';
import { isCorrect } from '../lib/grading';

interface Props {
  items: AttemptItem[];
  current: number;
  onJump: (index: number) => void;
}

export function QuestionPalette({ items, current, onJump }: Props) {
  return (
    <nav className="palette" aria-label="Jump to question">
      {items.map((it, i) => {
        const answered = it.selected !== null;
        const ok = it.checked ? isCorrect(it.questionId, it.selected) : null;
        const state = ok === true ? 'right' : ok === false ? 'wrong' : answered ? 'answered' : '';
        const status = ok === true ? 'correct' : ok === false ? 'incorrect' : answered ? 'answered' : 'not answered';
        return (
          <button
            key={it.questionId}
            className={['pal', state, i === current ? 'current' : ''].join(' ')}
            onClick={() => onJump(i)}
            aria-current={i === current ? 'step' : undefined}
            aria-label={`Question ${i + 1}, ${status}`}
          >
            {ok === true ? '✓' : ok === false ? '✗' : i + 1}
          </button>
        );
      })}
    </nav>
  );
}
