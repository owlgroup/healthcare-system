import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import EmailStep from "@/components/auth/EmailStep";

/** Case 3 — mục 4: thông báo đăng ký trùng email. */
const EMAIL_EXISTS_MESSAGE =
  "Tài khoản đã tồn tại. Vui lòng đăng nhập để tiếp tục hoặc hoàn tất hồ sơ.";

function renderEmailStep(errorMessage: string) {
  return render(
    <MemoryRouter>
      <EmailStep
        email="patient@example.com"
        agreed
        isSubmitting={false}
        errorMessage={errorMessage}
        lockSeconds={0}
        onEmailChange={vi.fn()}
        onAgreedChange={vi.fn()}
        onSubmit={vi.fn()}
      />
    </MemoryRouter>,
  );
}

describe("Thông báo đăng ký trùng email", () => {
  it("hiển thị đúng nội dung mới kèm link Đăng nhập và Quên mật khẩu", () => {
    renderEmailStep(EMAIL_EXISTS_MESSAGE);

    expect(screen.getByRole("alert")).toHaveTextContent(EMAIL_EXISTS_MESSAGE);

    const loginLink = screen.getByRole("link", { name: "Đăng nhập" });
    expect(loginLink).toHaveAttribute("href", "/login");

    const forgotLink = screen.getByRole("link", { name: "Quên mật khẩu" });
    expect(forgotLink).toHaveAttribute("href", "/forgot-password");
  });

  it("không hiện hai link đó với lỗi khác", () => {
    renderEmailStep("OTP không đúng");

    expect(screen.queryByRole("link", { name: "Đăng nhập" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Quên mật khẩu" })).not.toBeInTheDocument();
  });
});
