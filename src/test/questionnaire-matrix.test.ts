import { describe, expect, it } from "vitest";
import {
  buildAnswerPayloads,
  isAnswerMissing,
  isMatrixAnswerComplete,
  parseMatrixAxes,
  parseStoredAnswer,
} from "@/lib/questionnaire-scoring";
import type { QuestionnaireQuestion } from "@/types/questionnaire";
import { computeTreeCoverage, countIncompleteItems } from "@/pages/admin/clinical-logic/builder/TreeCoveragePanel";
import type { QuestionnaireSection } from "@/types/questionnaire";

function matrixQuestion(overrides: Partial<QuestionnaireQuestion> = {}): QuestionnaireQuestion {
  return {
    id: "q-matrix",
    section_id: "s1",
    type: "GRID_MATRIX",
    text: "Triệu chứng 7 ngày",
    sort_order: 0,
    options: [],
    config: {
      rows: "Đau đầu, Chóng mặt, Buồn nôn",
      cols: "Không, Thỉnh thoảng, Thường xuyên",
    },
    skip_logic: [],
    ...overrides,
  };
}

describe("parseMatrixAxes", () => {
  it("splits and trims comma-separated rows and cols", () => {
    expect(parseMatrixAxes({ rows: " A , B ", cols: "X,Y, Z" })).toEqual({
      rows: ["A", "B"],
      cols: ["X", "Y", "Z"],
    });
  });

  it("returns empty arrays for missing or non-string config", () => {
    expect(parseMatrixAxes({})).toEqual({ rows: [], cols: [] });
    expect(parseMatrixAxes({ rows: 1, cols: null })).toEqual({ rows: [], cols: [] });
  });
});

describe("GRID_MATRIX answer helpers", () => {
  const q = matrixQuestion();

  it("isMatrixAnswerComplete requires every row", () => {
    expect(isMatrixAnswerComplete(q.config, { "Đau đầu": "Không" })).toBe(false);
    expect(
      isMatrixAnswerComplete(q.config, {
        "Đau đầu": "Không",
        "Chóng mặt": "Thỉnh thoảng",
        "Buồn nôn": "Thường xuyên",
      }),
    ).toBe(true);
  });

  it("buildAnswerPayloads stores matrix object with score 0", () => {
    const answer = {
      "Đau đầu": "Không",
      "Chóng mặt": "Thỉnh thoảng",
      "Buồn nôn": "Thường xuyên",
    };
    expect(buildAnswerPayloads([q], { [q.id]: answer })).toEqual([
      { question_id: q.id, answer_value: answer, score_value: 0 },
    ]);
  });

  it("buildAnswerPayloads skips incomplete matrix", () => {
    expect(buildAnswerPayloads([q], { [q.id]: { "Đau đầu": "Không" } })).toEqual([]);
  });

  it("isAnswerMissing treats incomplete matrix as missing", () => {
    expect(isAnswerMissing(q, undefined)).toBe(true);
    expect(isAnswerMissing(q, { "Đau đầu": "Không" })).toBe(true);
    expect(
      isAnswerMissing(q, {
        "Đau đầu": "Không",
        "Chóng mặt": "Thỉnh thoảng",
        "Buồn nôn": "Thường xuyên",
      }),
    ).toBe(false);
  });

  it("parseStoredAnswer keeps matrix objects and parses JSON strings", () => {
    const obj = { A: "1", B: "2" };
    expect(parseStoredAnswer(obj)).toEqual(obj);
    expect(parseStoredAnswer(JSON.stringify(obj))).toEqual(obj);
  });
});

describe("TreeCoveragePanel GRID_MATRIX completeness", () => {
  it("marks matrix without axes as incomplete", () => {
    const sections: QuestionnaireSection[] = [
      {
        id: "s1",
        questionnaire_id: "q1",
        key: "symptom",
        role: "DOCTOR",
        title: "Triệu chứng",
        sort_order: 0,
        questions: [matrixQuestion({ config: { rows: "", cols: "" } })],
      },
    ];
    expect(countIncompleteItems(sections)).toBe(1);
    expect(computeTreeCoverage(sections)).toBe(50);
  });

  it("marks configured matrix as complete", () => {
    const sections: QuestionnaireSection[] = [
      {
        id: "s1",
        questionnaire_id: "q1",
        key: "symptom",
        role: "DOCTOR",
        title: "Triệu chứng",
        sort_order: 0,
        questions: [matrixQuestion()],
      },
    ];
    expect(countIncompleteItems(sections)).toBe(0);
    expect(computeTreeCoverage(sections)).toBe(100);
  });
});
