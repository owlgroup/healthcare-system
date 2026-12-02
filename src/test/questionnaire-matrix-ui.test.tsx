import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PreviewDialog from "@/pages/admin/clinical-logic/builder/PreviewDialog";
import type { QuestionnaireSection, QuestionnaireWithSections } from "@/types/questionnaire";
import type { QuestionnaireAssignmentWithResponse } from "@/lib/questionnaire-assignment-api";

vi.mock("@/lib/questionnaire-api", () => ({
  fetchQuestionnaireById: vi.fn(),
}));

vi.mock("@/lib/questionnaire-assignment-api", () => ({
  getAssignmentAnswers: vi.fn(),
  submitQuestionnaireResponse: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

import { fetchQuestionnaireById } from "@/lib/questionnaire-api";
import { getAssignmentAnswers } from "@/lib/questionnaire-assignment-api";
import QuestionnaireFillForm from "@/components/emr/QuestionnaireFillForm";

const matrixSections: QuestionnaireSection[] = [
  {
    id: "s1",
    questionnaire_id: "qn1",
    key: "symptom",
    role: "DOCTOR",
    title: "Khai thác triệu chứng",
    sort_order: 0,
    questions: [
      {
        id: "q1",
        section_id: "s1",
        type: "GRID_MATRIX",
        text: "Trong 7 ngày gần đây",
        sort_order: 0,
        options: [
          { id: "leftover-1", label: "", score: 0 },
          { id: "leftover-2", label: "", score: 1 },
        ],
        config: {
          rows: "Đau đầu, Chóng mặt",
          cols: "Không, Thỉnh thoảng",
        },
        skip_logic: [],
      },
    ],
  },
];

describe("PreviewDialog GRID_MATRIX", () => {
  it("renders matrix axes instead of leftover choice placeholders", () => {
    render(
      <PreviewDialog
        open
        onClose={() => undefined}
        name="Phiếu khám"
        sections={matrixSections}
      />,
    );

    expect(screen.getByText("Đau đầu")).toBeInTheDocument();
    expect(screen.getByText("Chóng mặt")).toBeInTheDocument();
    expect(screen.getByText("Không")).toBeInTheDocument();
    expect(screen.getByText("Thỉnh thoảng")).toBeInTheDocument();
    expect(screen.queryByText("(lựa chọn)")).not.toBeInTheDocument();
  });
});

describe("QuestionnaireFillForm GRID_MATRIX", () => {
  beforeEach(() => {
    vi.mocked(fetchQuestionnaireById).mockReset();
    vi.mocked(getAssignmentAnswers).mockReset();
  });

  it("renders interactive matrix table instead of unsupported stub", async () => {
    const questionnaire: QuestionnaireWithSections = {
      id: "qn1",
      name: "Phiếu khám",
      category_id: null,
      description: null,
      status: "ACTIVE",
      version: 1,
      parent_id: null,
      intervention_matrix: [],
      scoring_config: { formula: "" },
      created_at: "",
      updated_at: "",
      sections: matrixSections,
    };

    vi.mocked(fetchQuestionnaireById).mockResolvedValue(questionnaire);

    const assignment: QuestionnaireAssignmentWithResponse = {
      id: "a1",
      questionnaire_id: "qn1",
      patient_id: "p1",
      appointment_id: null,
      assigned_by: "doctor-1",
      status: "PENDING",
      due_at: null,
      completed_at: null,
      note: null,
      created_at: "",
      updated_at: "",
    };

    render(<QuestionnaireFillForm assignment={assignment} onSubmitted={() => undefined} />);

    expect(await screen.findByRole("radio", { name: "Đau đầu: Không" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Chóng mặt: Thỉnh thoảng" })).toBeInTheDocument();
    expect(screen.getByText(/Trong 7 ngày gần đây/)).toBeInTheDocument();
    expect(screen.queryByText(/chưa hỗ trợ trên màn khám/i)).not.toBeInTheDocument();
  });
});
