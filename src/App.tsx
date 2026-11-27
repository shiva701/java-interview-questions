import { useQuiz } from './state/QuizContext';
import { Home } from './components/Home';
import { Quiz } from './components/Quiz';
import { Results } from './components/Results';
import { History } from './components/History';
import { Bookmarks } from './components/Bookmarks';
import { Preview } from './components/Preview';

export default function App() {
  const { state, dispatch, storageOk } = useQuiz();
  const s = state.screen;

  return (
    <>
      <nav className="topbar">
        <button className="brand" onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'home' } })}>
          <span className="logo">☕</span> Java FSD Quiz
        </button>
        <div className="row">
          {state.active && s.name !== 'quiz' && (
            <button className="btn link small" onClick={() => dispatch({ type: 'RESUME' })}>
              Resume test
            </button>
          )}
          <button
            className="btn link small"
            aria-current={s.name === 'bookmarks' ? 'page' : undefined}
            onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'bookmarks' } })}
          >
            ★ Bookmarks ({state.bookmarks.length})
          </button>
          <button
            className="btn link small"
            aria-current={s.name === 'history' ? 'page' : undefined}
            onClick={() => dispatch({ type: 'NAVIGATE', screen: { name: 'history' } })}
          >
            History
          </button>
        </div>
      </nav>
      {!storageOk && (
        <div className="warn small" role="status">
          Your browser blocked local storage, so progress and history couldn't be saved. The app still works until you
          close this tab.
        </div>
      )}
      <main className="container">
        {s.name === 'home' && <Home />}
        {s.name === 'quiz' && <Quiz />}
        {s.name === 'results' && <Results attemptId={s.attemptId} />}
        {s.name === 'history' && <History />}
        {s.name === 'bookmarks' && <Bookmarks />}
        {s.name === 'preview' && <Preview key={s.categoryId} categoryId={s.categoryId} />}
      </main>
    </>
  );
}
