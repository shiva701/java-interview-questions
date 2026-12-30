import raw from '../data/questions.json';
import type { Category, Dataset, Question, TestScope, AttemptSettings } from '../types';

/**
 * Optional local-only questions (git-ignored, so never committed or deployed).
 * import.meta.glob returns {} when the file doesn't exist, so the build works either way.
 */
interface PrivateQuestions {
  categories: Category[];
  questions: Question[];
}
const privateFiles = import.meta.glob<PrivateQuestions>('../data/private-questions.json', {
  eager: true,
  import: 'default',
});
const privateData: PrivateQuestions = Object.values(privateFiles)[0] ?? { categories: [], questions: [] };

const publicData = raw as Dataset;
// Private questions may belong to private categories (e.g. resume) or to shared ones; keep id order.
const allQuestions = [...privateData.questions, ...publicData.questions].sort((a, b) => a.id.localeCompare(b.id));
const allCategories = [...privateData.categories, ...publicData.meta.categories].map(c => ({
  ...c,
  count: allQuestions.filter(q => q.category === c.id).length, // counts reflect what's actually loaded
}));

export const dataset: Dataset = {
  meta: { ...publicData.meta, categories: allCategories, questionCount: allQuestions.length },
  questions: allQuestions,
};
/** Number of local-only questions loaded (0 on the deployed site). */
export const privateQuestionCount = privateData.questions.length;
export const questionsById = new Map<string, Question>(dataset.questions.map(q => [q.id, q]));
export const categories = dataset.meta.categories;

/**
 * Categories left out of the full test unless ticked on the home page.
 * They are always available as category tests.
 */
export const OPTIONAL_FULL_TEST_CATEGORIES: readonly string[] = ['ibm-mq', 'banking'];

/** Categories never part of the full test (practice them on their own). */
export const NEVER_IN_FULL_TEST_CATEGORIES: readonly string[] = ['core-java-qa', 'react-qa'];

const categoryName = (id: string) => categories.find(c => c.id === id)?.name ?? id;

/** Full-test questions: every category, minus never-included ones and optional ones that weren't ticked. */
export function fullTestQuestions(include: readonly string[] = []): Question[] {
  return dataset.questions.filter(
    q =>
      !NEVER_IN_FULL_TEST_CATEGORIES.includes(q.category) &&
      (!OPTIONAL_FULL_TEST_CATEGORIES.includes(q.category) || include.includes(q.category)),
  );
}

export function questionsForScope(scope: TestScope, include: readonly string[] = []): Question[] {
  return scope === 'all' ? fullTestQuestions(include) : dataset.questions.filter(q => q.category === scope);
}

export const BOOKMARKS_SCOPE = 'bookmarks';

export function scopeLabel(scope: TestScope): string {
  if (scope === 'all') return 'Full test';
  if (scope === BOOKMARKS_SCOPE) return 'Bookmarked questions';
  return categories.find(c => c.id === scope)?.name ?? scope;
}

export function settingsLabel(s: AttemptSettings): string {
  // Older retry attempts predate `isRetry` and are recognised by a non-bookmark questionIds list
  const retry = s.isRetry ?? (!!s.questionIds && s.scope !== BOOKMARKS_SCOPE);
  let label = scopeLabel(s.scope);
  if (s.scope === 'all' && s.includeCategories?.length)
    label += ` + ${s.includeCategories.map(categoryName).join(' + ')}`;
  return retry ? `Retry: ${label}` : label;
}
