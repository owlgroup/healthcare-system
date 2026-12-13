import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppointmentSlot } from "@/types/appointment";

const fetchSlotsInRange = vi.fn();
const fetchDoctorsBySpecialty = vi.fn();

vi.mock("@/lib/appointment-api", () => ({
  fetchSlotsInRange: (...args: unknown[]) => fetchSlotsInRange(...args),
  fetchDoctorsBySpecialty: (...args: unknown[]) => fetchDoctorsBySpecialty(...args),
}));

import BookingStep2 from "@/components/patient/booking/BookingStep2";

const specialty = {
  id: "sp-1",
  name: "Nội tổng hợp",
  description: null,
  icon: null,
};

function makeSlot(
  id: string,
  date: string,
  start: string,
  isAvailable: boolean,
): AppointmentSlot {
  return {
    id,
    specialty_id: "sp-1",
    slot_date: date,
    start_time: start,
    end_time: start.replace(/:00$/, ":30:00").replace(/30:00:00$/, "00:00"),
    is_available: isAvailable,
  };
}

function renderStep(onSelect = vi.fn()) {
  return render(
    <BookingStep2 specialty={specialty} onSelect={onSelect} onBack={vi.fn()} />,
  );
}

describe("BookingStep2 past slots", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T22:39:00+07:00"));
    fetchSlotsInRange.mockReset();
    fetchDoctorsBySpecialty.mockReset();
    fetchDoctorsBySpecialty.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should show Qua for elapsed free slots and Đầy for booked slots, and keep Tiếp theo disabled", async () => {
    fetchSlotsInRange.mockResolvedValue([
      makeSlot("slot-0800", "2026-12-07", "08:00:00", false),
      makeSlot("slot-0900", "2026-12-07", "09:00:00", true),
    ]);

    renderStep();

    fireEvent.click(await screen.findByRole("button", { name: /^7\s+0 giờ trống/ }));

    const booked = await screen.findByRole("button", { name: /08:00/ });
    const elapsed = screen.getByRole("button", { name: /09:00/ });
    expect(booked).toHaveTextContent("Đầy");
    expect(elapsed).toHaveTextContent("Qua");
    expect(elapsed).not.toHaveTextContent("Còn");
    expect(booked).toBeDisabled();
    expect(elapsed).toBeDisabled();
    expect(screen.getByRole("button", { name: /Tiếp theo \(Xác nhận đặt lịch\)/ })).toBeDisabled();
  });

  it("should keep tomorrow's free slots selectable as Còn", async () => {
    const onSelect = vi.fn();
    fetchSlotsInRange.mockResolvedValue([
      makeSlot("slot-tom-0900", "2026-12-08", "09:00:00", true),
    ]);

    renderStep(onSelect);

    fireEvent.click(await screen.findByRole("button", { name: /^8\s+1 giờ trống/ }));

    const slotButton = await screen.findByRole("button", { name: /09:00/ });
    expect(slotButton).toBeEnabled();
    expect(slotButton).toHaveTextContent("Còn");

    fireEvent.click(slotButton);
    expect(slotButton).toHaveTextContent("Đang chọn");

    const next = screen.getByRole("button", { name: /Tiếp theo \(Xác nhận đặt lịch\)/ });
    expect(next).toBeEnabled();
    fireEvent.click(next);

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalled();
    });
  });

  it("should show real bookable counts instead of random placeholders", async () => {
    fetchSlotsInRange.mockResolvedValue([
      makeSlot("slot-0800", "2026-12-07", "08:00:00", false),
      makeSlot("slot-0900", "2026-12-07", "09:00:00", true),
      makeSlot("slot-tom-0900", "2026-12-08", "09:00:00", true),
      makeSlot("slot-tom-1000", "2026-12-08", "10:00:00", true),
    ]);

    renderStep();

    expect(await screen.findByRole("button", { name: /^8\s+2 giờ trống/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^7\s+0 giờ trống/ })).toBeInTheDocument();
    expect(screen.getAllByText("2 giờ trống")).toHaveLength(1);
    expect(screen.queryByText("Không lịch")).not.toBeInTheDocument();
  });
});
