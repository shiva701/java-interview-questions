import { useCallback, useEffect } from 'react';
import { useQuiz } from '../state/QuizContext';
import { questionsById, settingsLabel } from '../lib/dataset';
import { allAnswered, answeredCount, isCorrect } from '../lib/grading';
import { ProgressBar } from './ProgressBar';
import { QuestionCard } from './QuestionCard';
import { QuestionPalette } from './QuestionPalette';

export function Quiz() {
  const { state, dispatch } = useQuiz();
  const a = state.active;

  const idx = a?.currentIndex ?? 0;
  const item = a?.items[idx];
  const q = item ? questionsById.get(item.questionId) : undefined;

  const goto = (index: number) => dispatch({ type: 'GOTO', index });
  const select = (originalIndex: number) =>
    item && dispatch({ type: 'SELECT', questionId: item.questionId, originalIndex });

  const feedback = !!a?.settings.instantFeedback;
  // In feedback mode, "Next" first checks a fresh answer, then moves on.
  const needsCheck = feedback && !!item && item.selected !== null && !item.checked;
  const advance = useCallback(() => {
    if (!item) return;
    if (needsCheck) dispatch({ type: 'CHECK', questionId: item.questionId });
    else dispatch({ type: 'GOTO', index: idx + 1 });
  }, [item, needsCheck, idx, dispatch]);

  const nextUnanswered = () => {
    if (!a) return;
    const n = a.items.length;
    for (let k = 1; k <= n; k++) {
      const j = (idx + k) % n;
      if (a.items[j].selected === null) return goto(j);
    }
  };

  // Keyboard: 1-4 / A-D to pick, ←/→ to move
  useEffect(() => {
    if (!a || !item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const key = e.key.toLowerCase();
      const pos = '1234'.indexOf(key) >= 0 ? '1234'.indexOf(key) : 'abcd'.indexOf(key);
      if (key.length === 1 && pos >= 0) {
        e.preventDefault();
        dispatch({ type: 'SELECT', questionId: item.questionId, originalIndex: item.optionOrder[pos] });
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        // Let focused non-option buttons (Next, Submit, palette…) handle Enter themselves
        if (e.key === 'Enter' && t?.tagName === 'BUTTON' && !t.classList.contains('option')) return;
        e.preventDefault();
        advance();
      } else if (e.key === 'ArrowLeft') {
        dispatch({ type: 'GOTO', index: idx - 1 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [a, item, idx, dispatch, needsCheck, advance]);

  if (!a || !item || !q) {
    return (
      <div className="card stack">
        <p>No test in progress.</p>
        <button className="btn primary" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'home' } })}>
          Go home
        </button>
      </div>
    );
  }

  const total = a.items.length;
  const done = answeredCount(a);
  const remaining = total - done;
  const canSubmit = allAnswered(a);
  const checkedItems = a.items.filter(i => i.checked);
  const checkedCount = checkedItems.length;
  const checkedRight = checkedItems.filter(i => isCorrect(i.questionId, i.selected)).length;

  const submit = () => {
    if (!canSubmit) return;
    if (
      window.confirm(
        `Submit your test? You answered all ${total} questions. Answers can't be changed after submitting.`,
      )
    )
      dispatch({ type: 'SUBMIT' });
  };

  return (
    <div className="quiz-layout">
      <div className="stack">
        <header className="quiz-header stack-sm">
          <div className="row between wrap">
            <h1 className="h-sm">{settingsLabel(a.settings)}</h1>
            <button className="btn ghost" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'home' } })}>
              Exit (progress saved)
            </button>
          </div>
          <div className="row between small">
            <span>
              <strong>{done}</strong> / {total} answered
            </span>
            <span className="muted">{Math.round((done / total) * 100)}%</span>
          </div>
          <ProgressBar value={done} max={total} label="Answered" />
        </header>

        <QuestionCard item={item} question={q} index={idx} total={total} onSelect={select} />

        <div className="row between wrap">
          <button className="btn secondary" onClick={() => goto(idx - 1)} disabled={idx === 0}>
            ← Previous
          </button>
          <div className="row">
            <button className="btn ghost" onClick={nextUnanswered} disabled={remaining === 0}>
              Next unanswered
            </button>
            <button className="btn primary" onClick={advance} disabled={!needsCheck && idx === total - 1}>
              {needsCheck ? 'Check answer' : 'Next →'}
            </button>
          </div>
        </div>
        <p className="muted small kbd-hint">
          Keyboard: <kbd>1</kbd>–<kbd>4</kbd> or <kbd>A</kbd>–<kbd>D</kbd> to answer, <kbd>←</kbd> <kbd>→</kbd> to move
          {feedback && (
            <>
              , <kbd>Enter</kbd> to check
            </>
          )}
          .
        </p>
      </div>

      <aside className="card stack side">
        <h2 className="h-sm">Questions</h2>
        {feedback && checkedCount > 0 && (
          <p className="small">
            Running score: <strong>{checkedRight}</strong> / {checkedCount} correct
          </p>
        )}
        <QuestionPalette items={a.items} current={idx} onJump={goto} />
        <div className="legend small muted">
          <span>
            <i className="pal-swatch answered" /> answered
          </span>
          {feedback && (
            <>
              <span>
                <i className="pal-swatch right" /> correct
              </span>
              <span>
                <i className="pal-swatch wrong" /> incorrect
              </span>
            </>
          )}
          <span>
            <i className="pal-swatch" /> unanswered
          </span>
        </div>
        <button className="btn primary lg" disabled={!canSubmit} onClick={submit}>
          Submit test
        </button>
        {!canSubmit && <p className="muted small center">Answer all questions to submit ({remaining} remaining)</p>}
      </aside>
    </div>
  );
}
