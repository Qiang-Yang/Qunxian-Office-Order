"use client";

import { useMemo, useRef, useState } from "react";
import { cancelBooking, createBooking, updateBooking } from "@/features/bookings/actions";
import {
  CalendarView,
  addDays,
  clampMinutes,
  dateWithMinutes,
  formatDate,
  formatDateTime,
  formatTime,
  getVisibleDays,
  isSameDay,
  roundToFiveMinutes,
  toDateInputValue,
  toDateTimeInputValue,
} from "@/lib/dates";

type Room = {
  id: string;
  name: string;
  address: string;
  capacity: number;
  color: string;
  isActive: boolean;
};

type Person = {
  id: string;
  name: string;
  usageCount: number;
};

type Booking = {
  id: string;
  title: string;
  roomId: string;
  startAt: string;
  endAt: string;
  organizerName: string;
  status: "ACTIVE" | "CANCELLED";
  creatorId: string;
  creatorName: string;
  cancelReason: string | null;
  people: string[];
};

type CalendarWorkspaceProps = {
  rooms: Room[];
  people: Person[];
  bookings: Booking[];
  user: {
    id: string;
    username: string;
    role: "ADMIN" | "EMPLOYEE";
  };
  message?: string;
  error?: string;
};

const HOURS = Array.from({ length: 13 }, (_, index) => index + 8);
const WORK_START_MINUTES = 8 * 60;
const WORK_END_MINUTES = 21 * 60;
const MINUTES_PER_HOUR = 60;
const HOUR_ROW_HEIGHT = 72;
const MEETING_TITLE_SUGGESTIONS = ["家长邀约", "渠道接待", "家校沟通"];

type TimeSlotTarget = {
  roomId: string;
  date: Date;
  minutes: number;
};

type DraftSelection = {
  roomId: string;
  day: Date;
  startAt: Date;
  endAt: Date;
};

type LockedTimeLine = {
  roomId: string;
  day: Date;
  minutes: number;
};

export function CalendarWorkspace({ rooms, people, bookings, user, message, error }: CalendarWorkspaceProps) {
  const [view, setView] = useState<CalendarView>("week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [roomFilter, setRoomFilter] = useState("all");
  const [personFilter, setPersonFilter] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftRoomId, setDraftRoomId] = useState("");
  const [draftStartAt, setDraftStartAt] = useState("");
  const [draftEndAt, setDraftEndAt] = useState("");

  const days = useMemo(() => getVisibleDays(anchor, view), [anchor, view]);
  const visibleRooms = rooms.filter((room) => room.isActive && (roomFilter === "all" || room.id === roomFilter));
  const roomById = useMemo(() => new Map(rooms.map((room) => [room.id, room])), [rooms]);
  const normalizedKeyword = keyword.trim().toLowerCase();

  const filteredBookings = bookings.filter((booking) => {
    if (roomFilter !== "all" && booking.roomId !== roomFilter) return false;
    if (personFilter !== "all" && !booking.people.includes(personFilter)) return false;
    if (!normalizedKeyword) return true;
    return [booking.title, booking.organizerName, booking.creatorName, ...booking.people]
      .join(" ")
      .toLowerCase()
      .includes(normalizedKeyword);
  });

  const initialStart = new Date(anchor);
  initialStart.setHours(9, 0, 0, 0);
  const initialEnd = new Date(anchor);
  initialEnd.setHours(10, 0, 0, 0);
  const defaultRoomId = rooms.find((room) => room.isActive)?.id ?? "";
  const formRoomId = draftRoomId || defaultRoomId;
  const formStartAt = draftStartAt || toDateTimeInputValue(initialStart);
  const formEndAt = draftEndAt || toDateTimeInputValue(initialEnd);

  function applyDraftSelection(selection: DraftSelection) {
    setDraftRoomId(selection.roomId);
    setDraftStartAt(toDateTimeInputValue(selection.startAt));
    setDraftEndAt(toDateTimeInputValue(selection.endAt));
  }

  return (
    <div className="space-y-5">
      {(message || error) && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {error || message}
        </div>
      )}

      <section className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">预约日历</h2>
            <p className="text-sm text-[var(--muted)]">按会议室、时间段和参会人员查看占用情况。</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["day", "week", "month"] as CalendarView[]).map((item) => (
              <button
                key={item}
                onClick={() => setView(item)}
                className={`focus-ring rounded-md px-3 py-2 text-sm font-semibold ${
                  view === item ? "bg-[#172033] text-white" : "border border-[var(--line)] bg-white"
                }`}
              >
                {item === "day" ? "日" : item === "week" ? "周" : "月"}
              </button>
            ))}
            <button
              onClick={() => setAnchor(addDays(anchor, view === "month" ? -30 : view === "week" ? -7 : -1))}
              className="focus-ring rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold"
            >
              上一页
            </button>
            <button
              onClick={() => setAnchor(new Date())}
              className="focus-ring rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold"
            >
              今天
            </button>
            <button
              onClick={() => setAnchor(addDays(anchor, view === "month" ? 30 : view === "week" ? 7 : 1))}
              className="focus-ring rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold"
            >
              下一页
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-[1.2fr_1fr_1fr]">
          <input
            className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            placeholder="搜索标题、预约人、参会人员"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <select
            className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            value={roomFilter}
            onChange={(event) => setRoomFilter(event.target.value)}
          >
            <option value="all">全部会议室</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
          <select
            className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            value={personFilter}
            onChange={(event) => setPersonFilter(event.target.value)}
          >
            <option value="all">全部参会人员</option>
            {people.map((person) => (
              <option key={person.id} value={person.name}>
                {person.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 rounded-lg border border-[var(--line)] bg-white p-3 shadow-sm">
          {view === "month" ? (
            <MonthGrid days={days} bookings={filteredBookings} onSelect={setSelected} />
          ) : (
            <TimeGrid
              days={days}
              rooms={visibleRooms}
              roomById={roomById}
              bookings={filteredBookings}
              onSelect={setSelected}
              onDraftSelection={applyDraftSelection}
            />
          )}
        </div>
        <aside className="space-y-4">
          <BookingForm
            rooms={rooms.filter((room) => room.isActive)}
            people={people}
            userName={user.username}
            roomId={formRoomId}
            setRoomId={setDraftRoomId}
            startAt={formStartAt}
            setStartAt={setDraftStartAt}
            endAt={formEndAt}
            setEndAt={setDraftEndAt}
          />
          {selected ? (
            <BookingDetail
              booking={selected}
              rooms={rooms}
              people={people}
              canEdit={user.role === "ADMIN" || selected.creatorId === user.id}
              editing={editing}
              setEditing={setEditing}
            />
          ) : null}
        </aside>
      </section>
    </div>
  );
}

function TimeGrid({
  days,
  rooms,
  roomById,
  bookings,
  onSelect,
  onDraftSelection,
}: {
  days: Date[];
  rooms: Room[];
  roomById: Map<string, Room>;
  bookings: Booking[];
  onSelect: (booking: Booking) => void;
  onDraftSelection: (selection: DraftSelection) => void;
}) {
  const [hoverTarget, setHoverTarget] = useState<TimeSlotTarget | null>(null);
  const [lockedStartLine, setLockedStartLine] = useState<LockedTimeLine | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const columns = days.flatMap((day) => rooms.map((room) => ({ day, room })));

  function selectionFromLines(startLine: LockedTimeLine, endTarget: TimeSlotTarget): DraftSelection {
    const earliest = Math.min(startLine.minutes, endTarget.minutes);
    const latest = Math.max(startLine.minutes, endTarget.minutes);
    const startMinutes = clampMinutes(earliest, WORK_START_MINUTES, WORK_END_MINUTES - 5);
    const endMinutes = clampMinutes(latest === earliest ? earliest + 5 : latest, startMinutes + 5, WORK_END_MINUTES);

    return {
      roomId: startLine.roomId,
      day: startLine.day,
      startAt: dateWithMinutes(startLine.day, startMinutes),
      endAt: dateWithMinutes(startLine.day, endMinutes),
    };
  }

  function handleSlotClick(target: TimeSlotTarget) {
    if (!lockedStartLine) {
      setLockedStartLine({
        roomId: target.roomId,
        day: target.date,
        minutes: target.minutes,
      });
      return;
    }

    if (lockedStartLine.roomId !== target.roomId || !isSameDay(lockedStartLine.day, target.date)) {
      setLockedStartLine({
        roomId: target.roomId,
        day: target.date,
        minutes: target.minutes,
      });
      return;
    }

    onDraftSelection(selectionFromLines(lockedStartLine, target));
    setLockedStartLine(null);
    setHoverTarget(target);
  }

  function clearPreview() {
    if (!lockedStartLine) setHoverTarget(null);
  }

  function handleGridPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const grid = gridRef.current;
    if (!grid || columns.length === 0) return;

    const columnIndex = Array.from(grid.querySelectorAll<HTMLElement>("[data-time-column]")).findIndex((element) => {
      const rect = element.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX <= rect.right;
    });
    const firstHourCell = grid.querySelector<HTMLElement>("[data-hour-start='true']");
    if (columnIndex < 0 || !firstHourCell) return;

    const rowTop = firstHourCell.getBoundingClientRect().top;
    const offsetY = clampMinutes(event.clientY - rowTop, 0, HOURS.length * HOUR_ROW_HEIGHT);
    const minutesFromStart = roundToFiveMinutes((offsetY / HOUR_ROW_HEIGHT) * MINUTES_PER_HOUR);
    const minutes = clampMinutes(WORK_START_MINUTES + minutesFromStart, WORK_START_MINUTES, WORK_END_MINUTES);
    const column = columns[columnIndex];

    if (column) {
      setHoverTarget({ roomId: column.room.id, date: column.day, minutes });
    }
  }

  return (
    <div className="overflow-auto" onMouseLeave={clearPreview}>
      <div
        ref={gridRef}
        className="grid min-w-[920px]"
        style={{ gridTemplateColumns: `80px repeat(${Math.max(columns.length, 1)}, minmax(170px, 1fr))` }}
        onPointerMove={handleGridPointerMove}
      >
        <div className="sticky left-0 z-10 border-b border-r border-[var(--line)] bg-white p-2 text-xs font-semibold text-[var(--muted)]">
          时间
        </div>
        {columns.map(({ day, room }) => (
          <div
            key={`${toDateInputValue(day)}-${room.id}`}
            data-time-column
            className="border-b border-r border-[var(--line)] p-2"
            style={{ backgroundColor: `${room.color}18`, boxShadow: `inset 0 3px 0 ${room.color}` }}
          >
            <p className="text-xs font-semibold">{formatDate(day)}</p>
            <p className="mt-1 truncate text-xs text-[var(--muted)]">{room.name}</p>
          </div>
        ))}
        {HOURS.map((hour) => (
          <HourRow
            key={hour}
            hour={hour}
            days={days}
            rooms={rooms}
            roomById={roomById}
            bookings={bookings}
            hoverTarget={hoverTarget}
            lockedStartLine={lockedStartLine}
            onSelect={onSelect}
            onSlotClick={handleSlotClick}
          />
        ))}
      </div>
    </div>
  );
}

function HourRow({
  hour,
  days,
  rooms,
  roomById,
  bookings,
  hoverTarget,
  lockedStartLine,
  onSelect,
  onSlotClick,
}: {
  hour: number;
  days: Date[];
  rooms: Room[];
  roomById: Map<string, Room>;
  bookings: Booking[];
  hoverTarget: TimeSlotTarget | null;
  lockedStartLine: LockedTimeLine | null;
  onSelect: (booking: Booking) => void;
  onSlotClick: (target: TimeSlotTarget) => void;
}) {
  return (
    <>
      <div
        className="sticky left-0 z-10 min-h-[72px] border-b border-r border-[var(--line)] bg-white p-2 text-xs font-semibold text-[var(--muted)]"
        data-hour-start={hour === HOURS[0] ? "true" : undefined}
      >
        {String(hour).padStart(2, "0")}:00
      </div>
      {days.flatMap((day) =>
        rooms.map((room) => {
          const cellStart = new Date(day);
          cellStart.setHours(hour, 0, 0, 0);
          const cellEnd = new Date(day);
          cellEnd.setHours(hour + 1, 0, 0, 0);
          const hourStartMinutes = hour * MINUTES_PER_HOUR;
          const cellBookings = bookings.filter((booking) => {
            const bookingStart = new Date(booking.startAt);
            return booking.roomId === room.id && booking.status === "ACTIVE" && bookingStart >= cellStart && bookingStart < cellEnd;
          });
          const hoverLine =
            hoverTarget?.roomId === room.id &&
            isSameDay(hoverTarget.date, day) &&
            hoverTarget.minutes >= hourStartMinutes &&
            hoverTarget.minutes < hourStartMinutes + MINUTES_PER_HOUR
              ? hoverTarget.minutes
              : null;
          const lockedLine =
            lockedStartLine?.roomId === room.id &&
            isSameDay(lockedStartLine.day, day) &&
            lockedStartLine.minutes >= hourStartMinutes &&
            lockedStartLine.minutes < hourStartMinutes + MINUTES_PER_HOUR
              ? lockedStartLine.minutes
              : null;
          const hasActiveRange =
            lockedStartLine?.roomId === room.id &&
            hoverTarget?.roomId === room.id &&
            isSameDay(lockedStartLine.day, day) &&
            isSameDay(hoverTarget.date, day);
          const rangeStart = hasActiveRange ? Math.min(lockedStartLine.minutes, hoverTarget.minutes) : null;
          const rangeEnd = hasActiveRange ? Math.max(lockedStartLine.minutes, hoverTarget.minutes) : null;
          const rangeOverlapsCell =
            rangeStart !== null &&
            rangeEnd !== null &&
            rangeStart < hourStartMinutes + MINUTES_PER_HOUR &&
            rangeEnd > hourStartMinutes;
          const rangeTopPercent =
            rangeStart !== null
              ? ((clampMinutes(rangeStart, hourStartMinutes, hourStartMinutes + MINUTES_PER_HOUR) - hourStartMinutes) / MINUTES_PER_HOUR) * 100
              : 0;
          const rangeBottomPercent =
            rangeEnd !== null
              ? ((clampMinutes(rangeEnd, hourStartMinutes, hourStartMinutes + MINUTES_PER_HOUR) - hourStartMinutes) / MINUTES_PER_HOUR) * 100
              : 0;
          const rangeHeightPercent = Math.max(rangeBottomPercent - rangeTopPercent, 0);

          function targetFromPointer(event: React.MouseEvent<HTMLDivElement> | React.PointerEvent<HTMLDivElement>): TimeSlotTarget {
            const rect = event.currentTarget.getBoundingClientRect();
            const cellHeight = Math.max(rect.height, 1);
            const offsetY = clampMinutes(event.clientY - rect.top, 0, cellHeight);
            const minutesIntoHour = roundToFiveMinutes((offsetY / cellHeight) * MINUTES_PER_HOUR);
            const minutes = clampMinutes(hourStartMinutes + minutesIntoHour, WORK_START_MINUTES, WORK_END_MINUTES);

            return {
              roomId: room.id,
              date: day,
              minutes,
            };
          }

          return (
            <div
              key={`${toDateInputValue(day)}-${room.id}-${hour}`}
              className={`relative h-[72px] select-none overflow-visible border-b border-r border-[var(--line)] bg-white p-1.5 ${
                cellBookings.length ? "z-40" : "z-0"
              }`}
              onClick={(event) => {
                onSlotClick(targetFromPointer(event));
              }}
            >
              {rangeOverlapsCell && rangeHeightPercent > 0 ? (
                <div
                  className="pointer-events-none absolute left-1 right-1 z-10 rounded-sm bg-blue-100/40"
                  style={{ top: `${rangeTopPercent}%`, height: `${rangeHeightPercent}%` }}
                />
              ) : null}
              {lockedLine !== null ? (
                <TimeLine
                  minutes={lockedLine}
                  hourStartMinutes={hourStartMinutes}
                  tone="locked"
                  label={`开始 ${formatTime(dateWithMinutes(day, lockedLine))}`}
                />
              ) : null}
              {hoverLine !== null ? (
                <TimeLine
                  minutes={hoverLine}
                  hourStartMinutes={hourStartMinutes}
                  tone={lockedStartLine ? "end" : "hover"}
                  label={`${lockedStartLine ? "结束" : "选择"} ${formatTime(dateWithMinutes(day, hoverLine))}`}
                />
              ) : null}
              <div className="absolute inset-0 z-40">
                {cellBookings.map((booking) => {
                  const start = new Date(booking.startAt);
                  const end = new Date(booking.endAt);
                  const startMinutes = start.getHours() * MINUTES_PER_HOUR + start.getMinutes();
                  const durationMinutes = Math.max((end.getTime() - start.getTime()) / 60000, 5);
                  const topPercent = ((startMinutes - hourStartMinutes) / MINUTES_PER_HOUR) * 100;
                  const heightPx = (durationMinutes / MINUTES_PER_HOUR) * HOUR_ROW_HEIGHT;

                  return (
                    <div
                      key={booking.id}
                      className="absolute left-1 right-1"
                      style={{ top: `${topPercent}%`, height: heightPx, minHeight: 34 }}
                    >
                      <BookingChip booking={booking} room={roomById.get(booking.roomId)} onSelect={onSelect} />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }),
      )}
    </>
  );
}

function TimeLine({
  minutes,
  hourStartMinutes,
  tone,
  label,
}: {
  minutes: number;
  hourStartMinutes: number;
  tone: "hover" | "locked" | "end";
  label: string;
}) {
  const top = ((minutes - hourStartMinutes) / MINUTES_PER_HOUR) * 100;
  const styles = {
    hover: "border-blue-500 bg-blue-500/10 text-blue-700",
    locked: "border-slate-900 bg-slate-900/10 text-slate-900",
    end: "border-emerald-600 bg-emerald-600/10 text-emerald-700",
  };

  return (
    <div className="pointer-events-none absolute left-1 right-1 z-30" style={{ top: `${top}%` }}>
      <div className={`border-t-2 ${styles[tone]}`} />
      <span className={`absolute -top-3 left-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold shadow-sm ${styles[tone]}`}>
        {label}
      </span>
    </div>
  );
}

function BookingChip({
  booking,
  room,
  onSelect,
}: {
  booking: Booking;
  room?: Room;
  onSelect: (booking: Booking) => void;
}) {
  const roomColor = room?.color ?? "#2563eb";
  const roomLabel = room ? `${room.address}@${room.name}` : "未知地点@未知会议室";

  return (
    <div className="group/booking relative h-full">
      <button
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(booking);
        }}
        className="focus-ring h-full w-full overflow-hidden rounded-md border px-2 py-1.5 text-left text-xs shadow-sm ring-1 ring-white/60"
        style={{
          borderColor: roomColor,
          backgroundColor: `${roomColor}2e`,
          boxShadow: `inset 4px 0 0 ${roomColor}, 0 1px 3px rgb(15 23 42 / 0.08)`,
        }}
      >
        <span className="block font-semibold">{booking.title}</span>
        <span className="block text-[var(--muted)]">
          {formatTime(new Date(booking.startAt))}-{formatTime(new Date(booking.endAt))}
        </span>
        <span className="block truncate text-[var(--foreground)]">{roomLabel}</span>
        <span className="block truncate text-[var(--muted)]">{booking.organizerName}</span>
      </button>
      <div className="pointer-events-none invisible absolute left-2 top-full z-[999] mt-2 w-80 rounded-lg border border-slate-200 bg-[#ffffff] p-3 text-left text-xs opacity-0 shadow-2xl ring-1 ring-slate-900/5 transition-opacity delay-[3000ms] duration-150 group-hover/booking:visible group-hover/booking:opacity-100">
        <div className="mb-2 flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: roomColor }} />
          <span className="font-semibold">{booking.title}</span>
        </div>
        <dl className="space-y-1 text-[var(--muted)]">
          <div className="flex justify-between gap-3">
            <dt>时间</dt>
            <dd className="text-right text-[var(--foreground)]">
              {formatDateTime(new Date(booking.startAt))} - {formatTime(new Date(booking.endAt))}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>地点</dt>
            <dd className="text-right text-[var(--foreground)]">{roomLabel}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>预约人</dt>
            <dd className="text-right text-[var(--foreground)]">{booking.organizerName}</dd>
          </div>
          <div>
            <dt>参会人员</dt>
            <dd className="mt-1 text-[var(--foreground)]">{booking.people.join("、") || "无"}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function MonthGrid({
  days,
  bookings,
  onSelect,
}: {
  days: Date[];
  bookings: Booking[];
  onSelect: (booking: Booking) => void;
}) {
  return (
    <div className="grid grid-cols-7 overflow-hidden rounded-md border border-[var(--line)]">
      {days.map((day) => {
        const dayBookings = bookings.filter((booking) => isSameDay(new Date(booking.startAt), day));
        const isCurrentMonth = day.getMonth() === new Date().getMonth();

        return (
          <div key={day.toISOString()} className={`min-h-[132px] border-b border-r border-[var(--line)] p-2 ${isCurrentMonth ? "bg-white" : "bg-[#f7f9fb]"}`}>
            <p className="text-xs font-semibold text-[var(--muted)]">{formatDate(day)}</p>
            <div className="mt-2 space-y-1">
              {dayBookings.slice(0, 4).map((booking) => (
                <button
                  key={booking.id}
                  onClick={() => onSelect(booking)}
                  className={`focus-ring block w-full truncate rounded px-2 py-1 text-left text-xs ${
                    booking.status === "CANCELLED" ? "bg-gray-100 text-[var(--muted)] line-through" : "bg-blue-50 text-blue-800"
                  }`}
                >
                  {formatTime(new Date(booking.startAt))} {booking.title}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PersonPicker({ people, selectedPeople = [] }: { people: Person[]; selectedPeople?: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {people.slice(0, 24).map((person) => (
        <label key={person.id} className="flex items-center gap-1 rounded-md border border-[var(--line)] bg-white px-2 py-1 text-xs">
          <input name="personName" type="checkbox" value={person.name} defaultChecked={selectedPeople.includes(person.name)} />
          {person.name}
        </label>
      ))}
    </div>
  );
}

function SuggestionInput({
  name,
  value,
  setValue,
  placeholder,
  suggestions,
  required = false,
}: {
  name: string;
  value: string;
  setValue: (value: string) => void;
  placeholder: string;
  suggestions: string[];
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <input
        className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
        name={name}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        required={required}
      />
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => setValue(suggestion)}
            className="rounded-md border border-[var(--line)] bg-white px-2 py-1 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}

function BookingForm({
  rooms,
  people,
  userName,
  roomId,
  setRoomId,
  startAt,
  setStartAt,
  endAt,
  setEndAt,
}: {
  rooms: Room[];
  people: Person[];
  userName: string;
  roomId: string;
  setRoomId: (roomId: string) => void;
  startAt: string;
  setStartAt: (startAt: string) => void;
  endAt: string;
  setEndAt: (endAt: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const organizerSuggestions = Array.from(new Set([userName, ...people.map((person) => person.name)].filter(Boolean)));

  return (
    <form action={createBooking} className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
      <h3 className="text-base font-semibold">创建预约</h3>
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-semibold text-[var(--muted)]">
          会议主题
          <div className="mt-1">
            <SuggestionInput
              name="title"
              value={title}
              setValue={setTitle}
              placeholder="输入会议主题"
              suggestions={MEETING_TITLE_SUGGESTIONS}
              required
            />
          </div>
        </label>
        <select
          className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
          name="roomId"
          value={roomId}
          onChange={(event) => setRoomId(event.target.value)}
          required
        >
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name} · {room.address}
            </option>
          ))}
        </select>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          预约人
          <div className="mt-1">
            <SuggestionInput
              name="organizerName"
              value={organizerName}
              setValue={setOrganizerName}
              placeholder="输入预约人，或从下方选择"
              suggestions={organizerSuggestions}
              required
            />
          </div>
        </label>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          开始时间
          <input
            className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            name="startAt"
            type="datetime-local"
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
            required
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          结束时间
          <input
            className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            name="endAt"
            type="datetime-local"
            value={endAt}
            onChange={(event) => setEndAt(event.target.value)}
            required
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          参会人员
          <textarea
            className="focus-ring mt-1 min-h-20 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            name="participantText"
            placeholder="自由输入参会人员，可用逗号、空格或换行分隔"
          />
        </label>
        <PersonPicker people={people} />
        <button className="focus-ring w-full rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-strong)]">
          保存预约
        </button>
      </div>
    </form>
  );
}

function BookingEditForm({
  booking,
  rooms,
  people,
  setEditing,
}: {
  booking: Booking;
  rooms: Room[];
  people: Person[];
  setEditing: (editing: boolean) => void;
}) {
  const [title, setTitle] = useState(booking.title);
  const [organizerName, setOrganizerName] = useState(booking.organizerName);
  const organizerSuggestions = Array.from(new Set([booking.organizerName, ...people.map((person) => person.name)].filter(Boolean)));

  return (
    <form action={updateBooking} className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">编辑预约</h3>
        <button type="button" onClick={() => setEditing(false)} className="text-sm font-semibold text-[var(--muted)]">
          取消编辑
        </button>
      </div>
      <input type="hidden" name="bookingId" value={booking.id} />
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-semibold text-[var(--muted)]">
          会议主题
          <div className="mt-1">
            <SuggestionInput
              name="title"
              value={title}
              setValue={setTitle}
              placeholder="输入会议主题"
              suggestions={MEETING_TITLE_SUGGESTIONS}
              required
            />
          </div>
        </label>
        <select className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="roomId" defaultValue={booking.roomId} required>
          {rooms.filter((room) => room.isActive || room.id === booking.roomId).map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          预约人
          <div className="mt-1">
            <SuggestionInput
              name="organizerName"
              value={organizerName}
              setValue={setOrganizerName}
              placeholder="输入预约人，或从下方选择"
              suggestions={organizerSuggestions}
              required
            />
          </div>
        </label>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          开始时间
          <input
            className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            name="startAt"
            type="datetime-local"
            defaultValue={toDateTimeInputValue(new Date(booking.startAt))}
            required
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          结束时间
          <input
            className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            name="endAt"
            type="datetime-local"
            defaultValue={toDateTimeInputValue(new Date(booking.endAt))}
            required
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--muted)]">
          参会人员
          <textarea
            className="focus-ring mt-1 min-h-20 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm"
            name="participantText"
            defaultValue={booking.people.join(" ")}
            placeholder="自由输入参会人员，可用逗号、空格或换行分隔"
          />
        </label>
        <PersonPicker people={people} selectedPeople={booking.people} />
        <button className="focus-ring w-full rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white">
          更新预约
        </button>
      </div>
    </form>
  );
}

function BookingDetail({
  booking,
  rooms,
  people,
  canEdit,
  editing,
  setEditing,
}: {
  booking: Booking;
  rooms: Room[];
  people: Person[];
  canEdit: boolean;
  editing: boolean;
  setEditing: (editing: boolean) => void;
}) {
  if (editing) {
    return <BookingEditForm booking={booking} rooms={rooms} people={people} setEditing={setEditing} />;
  }

  return (
    <section className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{booking.title}</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">{formatDateTime(new Date(booking.startAt))} - {formatTime(new Date(booking.endAt))}</p>
        </div>
        <span className={`rounded px-2 py-1 text-xs font-semibold ${booking.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>
          {booking.status === "ACTIVE" ? "有效" : "已取消"}
        </span>
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--muted)]">预约人</dt>
          <dd className="font-medium">{booking.organizerName}</dd>
        </div>
        <div>
          <dt className="text-[var(--muted)]">参会人员</dt>
          <dd className="mt-1 flex flex-wrap gap-1">
            {booking.people.length ? booking.people.map((name) => <span key={name} className="rounded bg-[var(--panel-muted)] px-2 py-1 text-xs">{name}</span>) : "无"}
          </dd>
        </div>
        {booking.cancelReason ? (
          <div>
            <dt className="text-[var(--muted)]">取消原因</dt>
            <dd>{booking.cancelReason}</dd>
          </div>
        ) : null}
      </dl>
      {canEdit && booking.status === "ACTIVE" ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={() => setEditing(true)} className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold">
            编辑
          </button>
          <form action={cancelBooking}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <input type="hidden" name="cancelReason" value="用户主动取消" />
            <button className="focus-ring w-full rounded-md bg-[var(--danger)] px-3 py-2 text-sm font-semibold text-white">
              取消预约
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
}
