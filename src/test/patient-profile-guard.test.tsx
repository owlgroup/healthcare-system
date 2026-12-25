import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PortalType } from "@/types/portal";

type DobState = {
  isVerified: boolean;
  isLoading: boolean;
  requiresOnboarding: boolean;
  statusError: boolean;
  statusChecked: boolean;
};

const authState: { role: PortalType | null } = { role: "patient" };

const dobState: DobState = {
  isVerified: true,
  isLoading: false,
  requiresOnboarding: false,
  statusError: false,
  statusChecked: true,
};

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    session: { user: { id: "user-1" } },
    role: authState.role,
    isLoading: false,
  }),
}));

vi.mock("@/hooks/usePatientDobVerification", () => ({
  usePatientDobVerification: () => ({
    ...dobState,
    lockSeconds: 0,
    attemptsLeft: null,
    refreshStatus: vi.fn(),
    verify: vi.fn(),
  }),
}));

import PatientProfileGuard from "@/components/auth/PatientProfileGuard";

/** Route chức năng (vd /home) được bọc guard; /onboarding là màn đích. */
function renderRequireProfile() {
  return render(
    <MemoryRouter initialEntries={["/home"]}>
      <Routes>
        <Route
          path="/home"
          element={
            <PatientProfileGuard>
              <p>NỘI DUNG TRANG CHỦ</p>
            </PatientProfileGuard>
          }
        />
        <Route path="/onboarding" element={<p>MÀN TẠO HỒ SƠ</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Route /onboarding được bọc guard; /home là màn đích. */
function renderRequireOnboarding() {
  return render(
    <MemoryRouter initialEntries={["/onboarding"]}>
      <Routes>
        <Route
          path="/onboarding"
          element={
            <PatientProfileGuard mode="require-onboarding">
              <p>FORM TẠO HỒ SƠ</p>
            </PatientProfileGuard>
          }
        />
        <Route path="/account/personal" element={<p>HỒ SƠ CÁ NHÂN</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  authState.role = "patient";
  dobState.isVerified = true;
  dobState.isLoading = false;
  dobState.requiresOnboarding = false;
  dobState.statusError = false;
  dobState.statusChecked = true;
});

describe("PatientProfileGuard — Case 3: tài khoản chưa có hồ sơ bệnh nhân", () => {
  it("BR-02: bệnh nhân chưa có hồ sơ bị điều hướng về màn Tạo hồ sơ", () => {
    dobState.requiresOnboarding = true;

    renderRequireProfile();

    expect(screen.getByText("MÀN TẠO HỒ SƠ")).toBeInTheDocument();
    expect(screen.queryByText("NỘI DUNG TRANG CHỦ")).not.toBeInTheDocument();
  });

  it("BR-03: bệnh nhân đã có hồ sơ giữ nguyên luồng hiện tại", () => {
    dobState.requiresOnboarding = false;

    renderRequireProfile();

    expect(screen.getByText("NỘI DUNG TRANG CHỦ")).toBeInTheDocument();
  });

  it("BR-04: lỗi hệ thống không tự điều hướng về màn Tạo hồ sơ", () => {
    dobState.statusError = true;
    dobState.requiresOnboarding = true;

    renderRequireProfile();

    expect(screen.getByText("NỘI DUNG TRANG CHỦ")).toBeInTheDocument();
    expect(screen.queryByText("MÀN TẠO HỒ SƠ")).not.toBeInTheDocument();
  });

  it("BR-04: lỗi hệ thống khi đang ở màn Tạo hồ sơ cũng không bị đẩy đi", () => {
    dobState.statusError = true;
    dobState.requiresOnboarding = false;

    renderRequireOnboarding();

    expect(screen.getByText("FORM TẠO HỒ SƠ")).toBeInTheDocument();
  });

  it("không áp dụng cho vai trò khác Bệnh nhân", () => {
    authState.role = "doctor";
    dobState.requiresOnboarding = true;

    renderRequireProfile();

    expect(screen.getByText("NỘI DUNG TRANG CHỦ")).toBeInTheDocument();
  });

  it("đang kiểm tra lần đầu thì hiện màn chờ, chưa điều hướng", () => {
    dobState.isLoading = true;
    dobState.statusChecked = false;
    dobState.requiresOnboarding = true;

    renderRequireProfile();

    expect(screen.getByText("Đang kiểm tra hồ sơ bệnh nhân…")).toBeInTheDocument();
    expect(screen.queryByText("MÀN TẠO HỒ SƠ")).not.toBeInTheDocument();
    expect(screen.queryByText("NỘI DUNG TRANG CHỦ")).not.toBeInTheDocument();
  });

  it("chưa gọi xong patient-dob-status thì chưa điều hướng (tránh nháy trang)", () => {
    dobState.statusChecked = false;
    dobState.requiresOnboarding = false;

    renderRequireProfile();

    expect(screen.getByText("Đang kiểm tra hồ sơ bệnh nhân…")).toBeInTheDocument();
  });

  it("làm mới trạng thái sau lần đầu không nháy màn chờ", () => {
    dobState.isLoading = true;
    dobState.statusChecked = true;
    dobState.requiresOnboarding = false;

    renderRequireProfile();

    expect(screen.getByText("NỘI DUNG TRANG CHỦ")).toBeInTheDocument();
    expect(screen.queryByText("Đang kiểm tra hồ sơ bệnh nhân…")).not.toBeInTheDocument();
  });

  it("đã có hồ sơ mà mở màn Tạo hồ sơ thì bị đưa sang màn hồ sơ cá nhân", () => {
    dobState.requiresOnboarding = false;

    renderRequireOnboarding();

    expect(screen.getByText("HỒ SƠ CÁ NHÂN")).toBeInTheDocument();
    expect(screen.queryByText("FORM TẠO HỒ SƠ")).not.toBeInTheDocument();
  });

  it("chưa có hồ sơ thì vẫn vào được màn Tạo hồ sơ", () => {
    dobState.requiresOnboarding = true;

    renderRequireOnboarding();

    expect(screen.getByText("FORM TẠO HỒ SƠ")).toBeInTheDocument();
  });
});
