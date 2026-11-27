import type { Attempt, AttemptResult, CategoryScore } from '../types';
import { questionsById } from './dataset';

export function isCorrect(questionId: string, selected: number | null): boolean {
  const q = questionsById.get(questionId);
  return !!q && selected !== null && selected === q.answerIndex;
}

export function gradeAttempt(attempt: Attempt): AttemptResult {
  const cats = new Map<string, CategoryScore>();
  let correct = 0;
  let total = 0;

  for (const item of attempt.items) {
    const q = questionsById.get(item.questionId);
    if (!q) continue; // question removed in a newer dataset
    total++;
    const c = cats.get(q.category) ?? { categoryId: q.category, name: q.categoryName, correct: 0, total: 0 };
    c.total++;
    if (isCorrect(q.id, item.selected)) {
      c.correct++;
      correct++;
    }
    cats.set(q.category, c);
  }

  return {
    correct,
    total,
    percent: total ? Math.round((correct / total) * 1000) / 10 : 0,
    // weakest first
    byCategory: [...cats.values()].sort((a, b) => a.correct / a.total - b.correct / b.total),
  };
}

export const allAnswered = (a: Attempt) => a.items.every(i => i.selected !== null);
export const answeredCount = (a: Attempt) => a.items.filter(i => i.selected !== null).length;
