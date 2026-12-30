import { useQuiz } from '../state/QuizContext';
import { useStartTest } from '../state/useStartTest';
import {
  categories,
  dataset,
  fullTestQuestions,
  NEVER_IN_FULL_TEST_CATEGORIES,
  OPTIONAL_FULL_TEST_CATEGORIES,
  settingsLabel,
} from '../lib/dataset';
import { answeredCount } from '../lib/grading';
import { CategoryPicker } from './CategoryPicker';

/** "A", "A and B", "A, B and C" */
const listNames = (names: string[]) =>
  names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export function Home() {
  const { state, dispatch, prefs, setPrefs } = useQuiz();
  const { start } = useStartTest();
  const { shuffleQuestions, shuffleOptions, instantFeedback } = prefs;
  const active = state.active;
  const last = state.attempts[0];

  const startScope = (scope: string) => start({ scope, shuffleQuestions, shuffleOptions, instantFeedback });
  // Ignore saved ids that are no longer optional (e.g. the list was edited)
  const include = prefs.fullTestInclude.filter(id => OPTIONAL_FULL_TEST_CATEGORIES.includes(id));
  const fullCount = fullTestQuestions(include).length;
  const optionalCats = categories.filter(c => OPTIONAL_FULL_TEST_CATEGORIES.includes(c.id));
  const excludedNames = categories
    .filter(
      c =>
        NEVER_IN_FULL_TEST_CATEGORIES.includes(c.id) ||
        (OPTIONAL_FULL_TEST_CATEGORIES.includes(c.id) && !include.includes(c.id)),
    )
    .map(c => c.name);
  const toggleInclude = (id: string, on: boolean) =>
    setPrefs({ ...prefs, fullTestInclude: on ? [...include, id] : include.filter(x => x !== id) });
  const startFull = () =>
    start({
      scope: 'all',
      shuffleQuestions,
      shuffleOptions,
      instantFeedback,
      includeCategories: include.length ? include : undefined,
    });

  const discard = () => {
    if (window.confirm('Discard your unfinished test? Your answers will be lost.'))
      dispatch({ type: 'DISCARD_ACTIVE' });
  };

  return (
    <div className="stack-lg">
      <header className="hero">
        <h1>{dataset.meta.title}</h1>
        <p className="muted">
          {dataset.meta.questionCount} multiple-choice questions across {dataset.meta.categories.length} categories.
          Answer every question, then submit to get your score and a full review with explanations.
        </p>
      </header>

      {active && (
        <section className="banner" aria-label="Unfinished test">
          <div>
            <strong>Unfinished test:</strong> {settingsLabel(active.settings)}
            <div className="muted small">
              {answeredCount(active)} / {active.items.length} answered
            </div>
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => dispatch({ type: 'RESUME' })}>
              Resume
            </button>
            <button className="btn ghost" onClick={discard}>
              Discard
            </button>
          </div>
        </section>
      )}

      <section className="card stack">
        <div className="row between wrap">
          <div>
            <h2>Full test</h2>
            <p className="muted">
              {fullCount} questions from{' '}
              {excludedNames.length ? `every category except ${listNames(excludedNames)}` : 'every category'}.
            </p>
          </div>
          <button className="btn primary lg" onClick={startFull}>
            Start full test
          </button>
        </div>
        <fieldset className="row wrap toggles include-set">
          <legend className="small muted">Include in full test:</legend>
          {optionalCats.map(c => (
            <label key={c.id} className="toggle">
              <input
                type="checkbox"
                checked={include.includes(c.id)}
                onChange={e => toggleInclude(c.id, e.target.checked)}
              />
              {c.name} <span className="muted small">({c.count})</span>
            </label>
          ))}
        </fieldset>
        <div className="row wrap toggles">
          <label className="toggle">
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={e => setPrefs({ ...prefs, shuffleQuestions: e.target.checked })}
            />
            Shuffle questions
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={shuffleOptions}
              onChange={e => setPrefs({ ...prefs, shuffleOptions: e.target.checked })}
            />
            Shuffle options
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={instantFeedback}
              onChange={e => setPrefs({ ...prefs, instantFeedback: e.target.checked })}
            />
            Show correct/incorrect after each answer
          </label>
          <span className="muted small">These settings apply to every test you start.</span>
        </div>
      </section>

      <section className="stack">
        <div className="row between wrap">
          <h2>Practice by category</h2>
          <div className="row">
            <button className="btn link" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'bookmarks' } })}>
              ★ Bookmarks ({state.bookmarks.length}) →
            </button>
            <button className="btn link" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'history' } })}>
              View history ({state.attempts.length}) →
            </button>
          </div>
        </div>
        <CategoryPicker
          attempts={state.attempts}
          onStart={startScope}
          onPreview={categoryId => dispatch({ type: 'NAVIGATE', screen: { name: 'preview', categoryId } })}
        />
      </section>

      {last?.result && (
        <p className="muted small">
          Last attempt: {settingsLabel(last.settings)} — {last.result.correct}/{last.result.total} (
          {last.result.percent}%){' '}
          <button
            className="btn link small"
            onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'results', attemptId: last.id } })}
          >
            View results
          </button>
        </p>
      )}

      <footer className="stack" aria-labelledby="references-heading">
        <h2 id="references-heading">References</h2>
        <p className="muted small">Some questions are based on these sources:</p>
        <ul className="small">
          <li>
            <a
              href="https://medium.com/@veenaraofr/core-java-interview-questions-for-experienced-5-8-years-cec119cb5c27"
              target="_blank"
              rel="noopener noreferrer"
            >
              Core Java Interview Questions for Experienced (5–8 Years)
            </a>{' '}
            <span className="muted">— Medium</span>
          </li>
          <li>
            <a
              href="https://blog.stackademic.com/31-java-backend-interview-questions-for-6-10-years-experience-advanced-guide-de93c15295c0"
              target="_blank"
              rel="noopener noreferrer"
            >
              31 Java Backend Interview Questions for 6–10 Years Experience (Advanced Guide)
            </a>{' '}
            <span className="muted">— Stackademic</span>
          </li>
          <li>
            <a
              href="https://medium.com/@krishsurya1249/100-react-interview-question-and-answer-5bd834f42cbb"
              target="_blank"
              rel="noopener noreferrer"
            >
              100+ React Interview Questions &amp; Answers (Ultimate 2026 Guide)
            </a>{' '}
            <span className="muted">— Krishnakumar, Medium</span>
          </li>
          <li>
            <a href="https://react.dev" target="_blank" rel="noopener noreferrer">
              React documentation
            </a>{' '}
            <span className="muted">— react.dev (answers checked against React 19)</span>
          </li>
        </ul>
      </footer>
    </div>
  );
}
