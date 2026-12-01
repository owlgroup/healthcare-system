import type { InterventionRule, QuestionnaireQuestion } from '@/types/questionnaire';

export type MatrixAnswer = Record<string, string>;

export type AnswerValue = string | string[] | number | MatrixAnswer;

export type QuestionnaireAnswerPayload = {
  question_id: string;
  answer_value: AnswerValue;
  score_value: number;
};

export type AnswerState = Record<string, AnswerValue>;

export function getScaleBounds(config: Record<string, unknown>): { min: number; max: number } {
  const min = Number(config.min ?? 0);
  const max = Number(config.max ?? 10);
  return { min, max: Math.max(min + 1, max) };
}

/** Split comma-separated matrix axis config into trimmed non-empty labels. */
export function parseMatrixAxes(config: Record<string, unknown>): { rows: string[]; cols: string[] } {
  const split = (raw: unknown): string[] => {
    if (typeof raw !== 'string') return [];
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  };
  return { rows: split(config.rows), cols: split(config.cols) };
}

export function isMatrixAnswer(value: unknown): value is MatrixAnswer {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.values(value as Record<string, unknown>).every((v) => typeof v === 'string');
}

/** True when every configured row has a non-empty column selection. */
export function isMatrixAnswerComplete(
  config: Record<string, unknown>,
  answer: unknown,
): boolean {
  const { rows } = parseMatrixAxes(config);
  if (rows.length === 0) return false;
  if (!isMatrixAnswer(answer)) return false;
  return rows.every((row) => Boolean(answer[row]?.trim()));
}

export function scoreForOption(question: QuestionnaireQuestion, optionId: string): number {
  const opt = question.options.find((o) => o.id === optionId);
  return opt?.score ?? 0;
}

export function buildAnswerPayloads(
  questions: QuestionnaireQuestion[],
  answers: AnswerState,
): QuestionnaireAnswerPayload[] {
  return questions.flatMap((q) => {
    const raw = answers[q.id];
    if (raw === undefined || raw === '' || (Array.isArray(raw) && raw.length === 0)) {
      return [];
    }

    if (q.type === 'GRID_MATRIX') {
      if (!isMatrixAnswer(raw) || !isMatrixAnswerComplete(q.config, raw)) return [];
      return [{ question_id: q.id, answer_value: raw, score_value: 0 }];
    }

    if (q.type === 'MULTIPLE_CHOICE' && Array.isArray(raw)) {
      const score = raw.reduce((sum, id) => sum + scoreForOption(q, id), 0);
      return [{ question_id: q.id, answer_value: raw, score_value: score }];
    }

    if (q.type === 'SINGLE_CHOICE') {
      const optionId = String(raw);
      return [{ question_id: q.id, answer_value: optionId, score_value: scoreForOption(q, optionId) }];
    }

    if (q.type === 'SCALE') {
      const num = Number(raw);
      return [{ question_id: q.id, answer_value: num, score_value: num }];
    }

    if (q.type === 'NUMBER') {
      return [{ question_id: q.id, answer_value: Number(raw), score_value: 0 }];
    }

    return [{ question_id: q.id, answer_value: String(raw), score_value: 0 }];
  });
}

export function matchInterventionLabel(
  totalScore: number,
  rules: InterventionRule[],
): string | null {
  for (const rule of rules) {
    const cond = rule.condition.trim();
    if (!cond) continue;
    const ge = cond.match(/^score\s*>=\s*(\d+(?:\.\d+)?)$/i);
    if (ge && totalScore >= Number(ge[1])) return rule.label;
    const gt = cond.match(/^score\s*>\s*(\d+(?:\.\d+)?)$/i);
    if (gt && totalScore > Number(gt[1])) return rule.label;
    const le = cond.match(/^score\s*<=\s*(\d+(?:\.\d+)?)$/i);
    if (le && totalScore <= Number(le[1])) return rule.label;
    const lt = cond.match(/^score\s*<\s*(\d+(?:\.\d+)?)$/i);
    if (lt && totalScore < Number(lt[1])) return rule.label;
    const eq = cond.match(/^score\s*=\s*(\d+(?:\.\d+)?)$/i);
    if (eq && totalScore === Number(eq[1])) return rule.label;
  }
  return null;
}

export function flattenQuestions(
  sections: { questions: QuestionnaireQuestion[] }[],
): QuestionnaireQuestion[] {
  return sections.flatMap((s) => [...s.questions].sort((a, b) => a.sort_order - b.sort_order));
}

/** Default SCALE answers to min so the slider is controlled and submittable without an extra drag. */
export function buildInitialAnswers(questions: QuestionnaireQuestion[]): AnswerState {
  const initial: AnswerState = {};
  for (const q of questions) {
    if (q.type === 'SCALE') {
      initial[q.id] = getScaleBounds(q.config).min;
    }
  }
  return initial;
}

export function parseStoredAnswer(value: unknown): AnswerValue {
  if (typeof value === 'number') return value;
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') {
    // Completed matrix answers may have been stringified historically.
    if (value.startsWith('{') && value.endsWith('}')) {
      try {
        const parsed: unknown = JSON.parse(value);
        if (isMatrixAnswer(parsed)) return parsed;
      } catch {
        /* keep as string */
      }
    }
    return value;
  }
  if (isMatrixAnswer(value)) return value;
  if (value != null && typeof value === 'object') return JSON.stringify(value);
  return '';
}

/** Whether a question has a complete answer for submit validation. */
export function isAnswerMissing(question: QuestionnaireQuestion, value: AnswerValue | undefined): boolean {
  if (question.type === 'GRID_MATRIX') {
    return !isMatrixAnswerComplete(question.config, value);
  }
  if (value === undefined || value === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}
