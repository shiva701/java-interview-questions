import { useQuiz } from '../state/QuizContext';
import { useStartTest } from '../state/useStartTest';
import { dataset, settingsLabel } from '../lib/dataset';
import { formatDate, formatDuration, PASS_THRESHOLD } from '../lib/format';
import { ProgressBar } from './ProgressBar';
import { ReviewList } from './ReviewList';

export function Results({ attemptId }: { attemptId: string }) {
  const { state, dispatch } = useQuiz();
  const { start, retake, retryIncorrect } = useStartTest();
  const attempt = state.attempts.find(a => a.id === attemptId);
  const nav = (name: 'home' | 'history') => dispatch({ type: 'NAVIGATE', screen: { name } });

  if (!attempt || !attempt.result) {
    return (
      <div className="card stack">
        <p>That attempt could not be found.</p>
        <button className="btn primary" onClick={() => nav('home')}>
          Go home
        </button>
      </div>
    );
  }

  const r = attempt.result;
  const passed = r.percent >= PASS_THRESHOLD;
  const wrong = r.total - r.correct;

  return (
    <div className="stack-lg">
      <section className="card score-card">
        <div className="stack-sm">
          <span className="muted small">{settingsLabel(attempt.settings)}</span>
          <div className="score">
            <span className="score-num">
              {r.correct}
              <span className="muted"> / {r.total}</span>
            </span>
            <span className={`score-pct ${passed ? 'ok' : 'bad'}`}>{r.percent}%</span>
          </div>
          <span className={`pill ${passed ? 'ok' : 'bad'}`}>
            {passed ? '✓ Pass' : '✗ Below pass mark'} (pass mark {PASS_THRESHOLD}%)
          </span>
          <div className="muted small">
            Submitted {formatDate(attempt.submittedAt)} · Time taken {formatDuration(attempt.durationSec)}
            {attempt.datasetVersion !== dataset.meta.version && <> · Taken on dataset v{attempt.datasetVersion}</>}
          </div>
        </div>
        <div className="row wrap actions">
          <button className="btn primary" onClick={() => retake(attempt.id)}>
            Re-attempt this test
          </button>
          <button className="btn secondary" disabled={wrong === 0} onClick={() => retryIncorrect(attempt.id)}>
            Retry incorrect only ({wrong})
          </button>
          <button className="btn ghost" onClick={() => nav('history')}>
            History
          </button>
          <button className="btn ghost" onClick={() => nav('home')}>
            Home
          </button>
        </div>
      </section>

      <section className="card stack">
        <h2>
          By category <span className="muted small">(weakest first)</span>
        </h2>
        <table className="table">
          <thead>
            <tr>
              <th>Category</th>
              <th className="num">Score</th>
              <th className="bar-col">%</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {r.byCategory.map(c => {
              const pct = Math.round((c.correct / c.total) * 1000) / 10;
              return (
                <tr key={c.categoryId}>
                  <td>{c.name}</td>
                  <td className="num">
                    {c.correct}/{c.total}
                  </td>
                  <td className="bar-col">
                    <div className="row">
                      <ProgressBar value={c.correct} max={c.total} label={`${c.name} score`} />
                      <span className="small num pct">{pct}%</span>
                    </div>
                  </td>
                  <td className="num">
                    <button
                      className="btn link small"
                      onClick={() =>
                        start({
                          scope: c.categoryId,
                          shuffleQuestions: attempt.settings.shuffleQuestions,
                          shuffleOptions: attempt.settings.shuffleOptions,
                          instantFeedback: attempt.settings.instantFeedback,
                        })
                      }
                    >
                      Practice
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <ReviewList attempt={attempt} />
    </div>
  );
}
