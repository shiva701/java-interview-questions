import { describe, expect, it } from 'vitest';
import { dataset, privateQuestionCount, questionsById, questionsForScope } from './lib/dataset';
import { allAnswered, gradeAttempt } from './lib/grading';
import { createAttempt, reducer, type State } from './state/quizReducer';

const base = (): State => ({ screen: { name: 'home' }, active: null, attempts: [], bookmarks: [] });

function answerAll(state: State, correct: (qid: string) => boolean): State {
  for (const item of state.active!.items) {
    const q = questionsById.get(item.questionId)!;
    const pick = correct(q.id) ? q.answerIndex : (q.answerIndex + 1) % 4;
    state = reducer(state, { type: 'SELECT', questionId: q.id, originalIndex: pick });
  }
  return state;
}

describe('dataset', () => {
  it('is valid', () => {
    const ids = new Set<string>();
    const cats = new Set(dataset.meta.categories.map(c => c.id));
    for (const q of dataset.questions) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
      expect(q.answerIndex).toBeLessThanOrEqual(3);
      expect(cats.has(q.category)).toBe(true);
      expect(q.details, `${q.id} is missing its full explanation`).toBeTruthy();
    }
  });
  it('scopes', () => {
    const full = questionsForScope('all');
    // 408 shared questions, plus local-only ones when src/data/private-questions.json exists
    const total = 408 + privateQuestionCount;
    expect(dataset.questions).toHaveLength(total);
    // Full test always leaves out "Core Java Q&A" (107) and "React Interview Q&A" (100), and MQ (17) + Banking (12) unless ticked
    const inFullTest = total - 107 - 100;
    expect(full).toHaveLength(inFullTest - 17 - 12);
    expect(full.some(q => q.category === 'core-java-qa')).toBe(false);
    expect(full.some(q => q.category === 'react-qa')).toBe(false);
    expect(questionsForScope('core-java-qa')).toHaveLength(107);
    expect(questionsForScope('react-qa')).toHaveLength(100);
    expect(questionsForScope('backend-essentials')).toHaveLength(31);
    expect(questionsForScope('all', ['ibm-mq'])).toHaveLength(inFullTest - 12);
    expect(questionsForScope('all', ['ibm-mq', 'banking'])).toHaveLength(inFullTest);
    // Even if someone tries to include them, the never-in-full-test categories stay out
    for (const id of ['core-java-qa', 'react-qa'])
      expect(questionsForScope('all', [id]).some(q => q.category === id)).toBe(false);
    for (const c of dataset.meta.categories) expect(questionsForScope(c.id)).toHaveLength(c.count);
    expect(full.some(q => q.category === 'ibm-mq' || q.category === 'banking')).toBe(false);
    expect(questionsForScope('ibm-mq')).toHaveLength(17);
  });
});

describe('grading', () => {
  it('grades by original index regardless of shuffled option order', () => {
    const a = createAttempt({ scope: 'oracle-sql', shuffleQuestions: true, shuffleOptions: true });
    a.items = a.items.map((it, i) => {
      const q = questionsById.get(it.questionId)!;
      return { ...it, selected: i < 10 ? q.answerIndex : (q.answerIndex + 1) % 4 };
    });
    const r = gradeAttempt(a);
    expect(r.correct).toBe(10);
    expect(r.total).toBe(24);
    expect(r.percent).toBe(41.7);
  });
  it('allAnswered is false with any null', () => {
    const a = createAttempt({ scope: 'frontend', shuffleQuestions: false, shuffleOptions: false });
    expect(allAnswered(a)).toBe(false);
  });
});

describe('reducer', () => {
  it('SUBMIT is a no-op when unanswered questions remain', () => {
    let s = reducer(base(), {
      type: 'START',
      settings: { scope: 'frontend', shuffleQuestions: true, shuffleOptions: true },
    });
    const before = s;
    s = reducer(s, { type: 'SUBMIT' });
    expect(s).toBe(before);
  });

  it('submits, saves, retakes and retries incorrect', () => {
    let s = reducer(base(), {
      type: 'START',
      settings: { scope: 'ibm-mq', shuffleQuestions: true, shuffleOptions: true },
    });
    const firstFive = new Set(s.active!.items.slice(0, 5).map(i => i.questionId));
    s = answerAll(s, qid => !firstFive.has(qid));
    s = reducer(s, { type: 'SUBMIT' });
    expect(s.active).toBeNull();
    expect(s.attempts).toHaveLength(1);
    expect(s.attempts[0].result!.correct).toBe(12);
    expect(s.screen).toEqual({ name: 'results', attemptId: s.attempts[0].id });

    const retake = reducer(s, { type: 'RETAKE', attemptId: s.attempts[0].id });
    expect(retake.active!.settings.scope).toBe('ibm-mq');
    expect(retake.active!.items).toHaveLength(17);
    expect(retake.active!.items.every(i => i.selected === null)).toBe(true);

    const retry = reducer(s, { type: 'RETRY_INCORRECT', attemptId: s.attempts[0].id });
    expect(new Set(retry.active!.items.map(i => i.questionId))).toEqual(firstFive);
  });

  it('CHECK locks the answer in instant-feedback mode only', () => {
    let s = reducer(base(), {
      type: 'START',
      settings: { scope: 'frontend', shuffleQuestions: false, shuffleOptions: false, instantFeedback: true },
    });
    const qid = s.active!.items[0].questionId;
    s = reducer(s, { type: 'CHECK', questionId: qid }); // nothing selected: no-op
    expect(s.active!.items[0].checked).toBeFalsy();
    s = reducer(s, { type: 'SELECT', questionId: qid, originalIndex: 1 });
    s = reducer(s, { type: 'CHECK', questionId: qid });
    expect(s.active!.items[0].checked).toBe(true);
    s = reducer(s, { type: 'SELECT', questionId: qid, originalIndex: 2 }); // locked
    expect(s.active!.items[0].selected).toBe(1);

    let exam = reducer(base(), {
      type: 'START',
      settings: { scope: 'frontend', shuffleQuestions: false, shuffleOptions: false },
    });
    const eq = exam.active!.items[0].questionId;
    exam = reducer(exam, { type: 'SELECT', questionId: eq, originalIndex: 1 });
    exam = reducer(exam, { type: 'CHECK', questionId: eq });
    expect(exam.active!.items[0].checked).toBeFalsy();
  });

  it('toggles bookmarks and starts a bookmark test that keeps them across submit', () => {
    let s = reducer(base(), { type: 'TOGGLE_BOOKMARK', questionId: 'q010' });
    s = reducer(s, { type: 'TOGGLE_BOOKMARK', questionId: 'q020' });
    s = reducer(s, { type: 'TOGGLE_BOOKMARK', questionId: 'q010' });
    expect(s.bookmarks).toEqual(['q020']);
    s = reducer(s, { type: 'TOGGLE_BOOKMARK', questionId: 'q030' });
    s = reducer(s, {
      type: 'START',
      settings: { scope: 'bookmarks', questionIds: s.bookmarks, shuffleQuestions: true, shuffleOptions: true },
    });
    expect(s.active!.items.map(i => i.questionId).sort()).toEqual(['q020', 'q030']);
    s = answerAll(s, () => true);
    s = reducer(s, { type: 'SUBMIT' });
    expect(s.bookmarks).toEqual(['q030', 'q020']);
    expect(s.attempts[0].result!.percent).toBe(100);
  });

  it('full test with included categories is reproduced on retake', () => {
    let s = reducer(base(), {
      type: 'START',
      settings: { scope: 'all', includeCategories: ['banking'], shuffleQuestions: true, shuffleOptions: true },
    });
    const expected = dataset.questions.length - 107 - 100 - 17;
    expect(s.active!.items).toHaveLength(expected);
    expect(s.active!.items.some(i => questionsById.get(i.questionId)!.category === 'banking')).toBe(true);
    s = answerAll(s, () => true);
    s = reducer(s, { type: 'SUBMIT' });
    s = reducer(s, { type: 'RETAKE', attemptId: s.attempts[0].id });
    expect(s.active!.items).toHaveLength(expected);
  });
});
