import type { Attempt } from '../types';
import { categories } from '../lib/dataset';

interface Props {
  attempts: Attempt[];
  onStart: (scope: string) => void;
  onPreview: (categoryId: string) => void;
}

export function CategoryPicker({ attempts, onStart, onPreview }: Props) {
  return (
    <div className="cat-grid">
      {categories.map(c => {
        // Only full category attempts (not "retry incorrect") count toward best/last
        const mine = attempts.filter(a => a.settings.scope === c.id && !a.settings.questionIds && a.result);
        const lastPct = mine[0]?.result?.percent;
        const bestPct = mine.length ? Math.max(...mine.map(a => a.result!.percent)) : undefined;
        return (
          <div key={c.id} className="card cat-card">
            <div className="stack-sm">
              <h3>{c.name}</h3>
              <div className="muted small">{c.count} questions</div>
              <div className="small">
                {mine.length ? (
                  <>
                    Last <strong>{lastPct}%</strong> · Best <strong>{bestPct}%</strong> · {mine.length} attempt
                    {mine.length > 1 ? 's' : ''}
                  </>
                ) : (
                  <span className="muted">Not attempted yet</span>
                )}
              </div>
            </div>
            <div className="row">
              <button className="btn secondary" disabled={c.count === 0} onClick={() => onStart(c.id)}>
                Start
              </button>
              <button
                className="btn ghost"
                disabled={c.count === 0}
                onClick={() => onPreview(c.id)}
                aria-label={`Preview ${c.name} questions`}
              >
                Preview
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
