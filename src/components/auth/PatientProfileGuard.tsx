import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { usePatientDobVerification } from "@/hooks/usePatientDobVerification";

export const ONBOARDING_PATH = "/onboarding";
/** Đích khi tài khoản đã có hồ sơ mà vẫn mở màn Tạo hồ sơ. Dùng chính màn hồ sơ
 *  cá nhân để trùng với đích điều hướng sau khi submit onboarding thành công,
 *  nhờ vậy không có tranh chấp điều hướng giữa guard và trang. */
export const PATIENT_PROFILE_PATH = "/account/personal";

type PatientProfileGuardProps = {
  children: ReactNode;
  /**
   * require-profile  — màn chức năng: bắt buộc đã có hồ sơ bệnh nhân (BR-02).
   * require-onboarding — màn Tạo hồ sơ: chỉ dành cho tài khoản chưa có hồ sơ,
   *                      tránh mở lại form và ghi đè dữ liệu đã lưu.
   */
  mode?: "require-profile" | "require-onboarding";
};

/**
 * Case 3 — tài khoản đã có nhưng chưa có hồ sơ bệnh nhân.
 *
 * BR-02: chưa có hồ sơ → điều hướng về màn Tạo hồ sơ.
 * BR-03: đã có hồ sơ → giữ nguyên luồng hiện tại.
 * BR-04: không xác định được trạng thái hồ sơ (lỗi hệ thống) → KHÔNG tự điều
 *        hướng về màn Tạo hồ sơ, tránh tạo trùng hoặc ghi đè dữ liệu.
 */
const PatientProfileGuard = ({ children, mode = "require-profile" }: PatientProfileGuardProps) => {
  const { role } = useAuth();
  const { requiresOnboarding, statusError, statusChecked } = usePatientDobVerification();

  // Chỉ áp dụng cho cổng Bệnh nhân.
  if (role !== "patient") {
    return <>{children}</>;
  }

  // Chỉ chờ ở lần kiểm tra đầu tiên. Các lần làm mới sau (vd. refresh token)
  // vẫn giữ nguyên nội dung để không nháy màn hình.
  if (!statusChecked && !statusError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Đang kiểm tra hồ sơ bệnh nhân…</p>
      </div>
    );
  }

  // BR-04 — fail-safe: không điều hướng khi trạng thái hồ sơ không xác định.
  if (statusError) {
    return <>{children}</>;
  }

  if (mode === "require-profile" && requiresOnboarding) {
    return <Navigate to={ONBOARDING_PATH} replace />;
  }

  // Đã có hồ sơ → không mở lại form Tạo hồ sơ (tránh ghi đè dữ liệu đã lưu).
  if (mode === "require-onboarding" && !requiresOnboarding) {
    return <Navigate to={PATIENT_PROFILE_PATH} replace />;
  }

  return <>{children}</>;
};

export default PatientProfileGuard;
