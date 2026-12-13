const CLINIC_OFFSET = "+07:00";

/** Clinic wall-clock is Asia/Ho_Chi_Minh. Cutoff matches book_appointment SLOT_IN_PAST (`<= now()`). */
export function isSlotInPast(
  slotDate: string,
  startTime: string,
  now: Date = new Date(),
): boolean {
  const time = startTime.length >= 8 ? startTime.slice(0, 8) : `${startTime}:00`;
  return Date.parse(`${slotDate}T${time}${CLINIC_OFFSET}`) <= now.getTime();
}

export function countBookableSlots(
  slots: { slot_date: string; start_time: string; is_available: boolean }[],
  dateStr: string,
  now: Date = new Date(),
): number {
  return slots.filter(
    (s) =>
      String(s.slot_date).slice(0, 10) === dateStr &&
      s.is_available &&
      !isSlotInPast(String(s.slot_date).slice(0, 10), s.start_time, now),
  ).length;
}
