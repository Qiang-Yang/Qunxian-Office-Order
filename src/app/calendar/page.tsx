import { AppShell } from "@/components/AppShell";
import { CalendarWorkspace } from "@/features/calendar/CalendarWorkspace";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { visibleRange } from "@/lib/dates";
import { decodeMessageParam } from "@/lib/message-param";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const range = visibleRange(new Date(), "month");

  const [rooms, people, bookings] = await Promise.all([
    db.room.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.person.findMany({ orderBy: [{ usageCount: "desc" }, { lastUsedAt: "desc" }, { name: "asc" }], take: 48 }),
    db.booking.findMany({
      where: {
        startAt: { lt: range.end },
        endAt: { gt: range.start },
        ...(user.role === "ADMIN" ? {} : { creatorId: user.id }),
      },
      include: {
        creator: true,
        people: { include: { person: true } },
      },
      orderBy: { startAt: "asc" },
    }),
  ]);

  return (
    <AppShell user={user}>
      <CalendarWorkspace
        rooms={rooms.map((room) => ({
          id: room.id,
          name: room.name,
          address: room.address,
          capacity: room.capacity,
          color: room.color,
          isActive: room.isActive,
        }))}
        people={people.map((person) => ({
          id: person.id,
          name: person.name,
          usageCount: person.usageCount,
        }))}
        bookings={bookings.map((booking) => ({
          id: booking.id,
          title: booking.title,
          roomId: booking.roomId,
          startAt: booking.startAt.toISOString(),
          endAt: booking.endAt.toISOString(),
          organizerName: booking.organizerName,
          status: booking.status,
          creatorId: booking.creatorId,
          creatorName: booking.creator.username,
          cancelReason: booking.cancelReason,
          people: booking.people.map((item) => item.person.name),
        }))}
        user={{ id: user.id, username: user.username, role: user.role }}
        message={decodeMessageParam(params.success)}
        error={decodeMessageParam(params.error)}
      />
    </AppShell>
  );
}
