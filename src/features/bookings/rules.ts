export function hasTimeConflict(
  existingStart: Date,
  existingEnd: Date,
  nextStart: Date,
  nextEnd: Date,
) {
  return existingStart < nextEnd && existingEnd > nextStart;
}

export function assertValidBookingRange(startAt: Date, endAt: Date) {
  if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    throw new Error("请选择有效的开始和结束时间");
  }

  if (startAt >= endAt) {
    throw new Error("结束时间必须晚于开始时间");
  }
}
