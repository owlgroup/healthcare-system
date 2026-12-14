import { describe, expect, it } from "vitest";
import { countBookableSlots, isSlotInPast } from "@/lib/slot-time";

const now = new Date("2026-12-07T22:39:00+07:00");

describe("isSlotInPast", () => {
  it("should treat elapsed slots on the same day as past", () => {
    expect(isSlotInPast("2026-12-07", "09:00:00", now)).toBe(true);
  });

  it("should treat a slot that starts exactly now as past to match SLOT_IN_PAST", () => {
    expect(isSlotInPast("2026-12-07", "22:39:00", now)).toBe(true);
  });

  it("should treat a later slot the same day as bookable", () => {
    expect(isSlotInPast("2026-12-07", "23:00:00", now)).toBe(false);
  });

  it("should treat tomorrow morning as bookable", () => {
    expect(isSlotInPast("2026-12-08", "08:00:00", now)).toBe(false);
  });

  it("should accept HH:MM without seconds", () => {
    expect(isSlotInPast("2026-12-07", "22:39", now)).toBe(true);
    expect(isSlotInPast("2026-12-07", "23:00", now)).toBe(false);
  });
});

describe("countBookableSlots", () => {
  it("should ignore booked and elapsed slots on the same day", () => {
    const slots = [
      { slot_date: "2026-12-07", start_time: "08:00:00", is_available: false },
      { slot_date: "2026-12-07", start_time: "09:00:00", is_available: true },
    ];
    expect(countBookableSlots(slots, "2026-12-07", now)).toBe(0);
  });

  it("should count free future slots on another day", () => {
    const slots = [
      { slot_date: "2026-12-08", start_time: "09:00:00", is_available: true },
      { slot_date: "2026-12-08", start_time: "10:00:00", is_available: true },
      { slot_date: "2026-12-08", start_time: "11:00:00", is_available: false },
      { slot_date: "2026-12-07", start_time: "09:00:00", is_available: true },
    ];
    expect(countBookableSlots(slots, "2026-12-08", now)).toBe(2);
  });
});
