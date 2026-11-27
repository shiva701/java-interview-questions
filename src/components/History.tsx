import { useMemo, useState } from 'react';
import type { Attempt } from '../types';
import { useQuiz } from '../state/QuizContext';
import { useStartTest } from '../state/useStartTest';
import { BOOKMARKS_SCOPE, categories, scopeLabel, settingsLabel } from '../lib/dataset';
import { formatDate, formatDuration } from '../lib/format';

interface Summary {
  scope: string;
  count: number;
  best: number;
  latest: number;
  previous: number | null;
}

function summarize(attempts: Attempt[]): Summary[] {
  const byScope = new Map<string, Attempt[]>();
  for (const a of attempts) {
    if (!a.result || a.settings.questionIds) continue; // skip retries in summaries
    const list = byScope.get(a.settings.scope) ?? [];
    list.push(a); // attempts are newest first
    byScope.set(a.settings.scope, list);
  }
  return [...byScope.entries()].map(([scope, list]) => ({
    scope,
    count: list.length,
    best: Math.max(...list.map(a => a.result!.percent)),
    latest: list[0].result!.percent,
    previous: list[1]?.result?.percent ?? null,
  }));
}

export function History() {
  const { state, dispatch } = useQuiz();
  const { retake } = useStartTest();
  const [scope, setScope] = useState<string>('any');

  const submitted = state.attempts.filter(a => a.result);
  const rows = scope === 'any' ? submitted : submitted.filter(a => a.settings.scope === scope);
  const summaries = useMemo(() => summarize(state.attempts), [state.attempts]);
  const scopesUsed = new Set(submitted.map(a => a.settings.scope));

  const del = (id: string) => {
    if (window.confirm('Delete this attempt from history?')) dispatch({ type: 'DELETE_ATTEMPT', attemptId: id });
  };
  const clear = () => {
    if (window.confirm(`Delete all ${submitted.length} attempts? This cannot be undone.`))
      dispatch({ type: 'CLEAR_HISTORY' });
  };

  return (
    <div className="stack-lg">
      <div className="row between wrap">
        <h1>History</h1>
        <div className="row">
          <button className="btn ghost" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'home' } })}>
            ← Home
          </button>
          <button className="btn danger" disabled={submitted.length === 0} onClick={clear}>
            Clear history
          </button>
        </div>
      </div>

      {submitted.length === 0 ? (
        <div className="card">
          <p className="muted">No attempts yet. Finish a test and it will show up here.</p>
        </div>
      ) : (
        <>
          <section className="summary-grid">
            {summaries.map(s => {
              const delta = s.previous == null ? null : Math.round((s.latest - s.previous) * 10) / 10;
              return (
                <div key={s.scope} className="card stack-sm">
                  <h3>{scopeLabel(s.scope)}</h3>
                  <div className="small muted">
                    {s.count} attempt{s.count > 1 ? 's' : ''}
                  </div>
                  <div className="row between small">
                    <span>
                      Latest <strong>{s.latest}%</strong>
                    </span>
                    <span>
                      Best <strong>{s.best}%</strong>
                    </span>
                  </div>
                  {delta !== null && (
                    <div className={`small trend ${delta > 0 ? 'ok' : delta < 0 ? 'bad' : ''}`}>
                      {delta > 0 ? '▲' : delta < 0 ? '▼' : '■'} {delta > 0 ? '+' : ''}
                      {delta} pts vs previous
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          <section className="card stack">
            <div className="row between wrap">
              <h2>Attempts</h2>
              <label className="row small">
                Filter
                <select value={scope} onChange={e => setScope(e.target.value)}>
                  <option value="any">All scopes</option>
                  {scopesUsed.has('all') && <option value="all">Full test</option>}
                  {scopesUsed.has(BOOKMARKS_SCOPE) && <option value={BOOKMARKS_SCOPE}>Bookmarked questions</option>}
                  {categories
                    .filter(c => scopesUsed.has(c.id))
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Test</th>
                    <th className="num">Score</th>
                    <th className="num">%</th>
                    <th className="num">Time</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(a => (
                    <tr key={a.id}>
                      <td className="nowrap">{formatDate(a.submittedAt)}</td>
                      <td>{settingsLabel(a.settings)}</td>
                      <td className="num">
                        {a.result!.correct}/{a.result!.total}
                      </td>
                      <td className="num">
                        <strong>{a.result!.percent}%</strong>
                      </td>
                      <td className="num nowrap">{formatDuration(a.durationSec)}</td>
                      <td className="num nowrap">
                        <button
                          className="btn link small"
                          onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'results', attemptId: a.id } })}
                        >
                          View
                        </button>
                        <button className="btn link small" onClick={() => retake(a.id)}>
                          Re-attempt
                        </button>
                        <button className="btn link small danger-text" onClick={() => del(a.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
