import { AppShell } from "@/components/AppShell";
import { cancelBooking } from "@/features/bookings/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string; status?: string; person?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const [rooms, people, bookings] = await Promise.all([
    db.room.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.person.findMany({ orderBy: [{ usageCount: "desc" }, { name: "asc" }] }),
    db.booking.findMany({
      where: {
        ...(user.role === "ADMIN" ? {} : { creatorId: user.id }),
        ...(params.room ? { roomId: params.room } : {}),
        ...(params.status === "ACTIVE" || params.status === "CANCELLED" ? { status: params.status } : {}),
        ...(params.person
          ? {
              people: {
                some: { person: { name: params.person } },
              },
            }
          : {}),
      },
      include: {
        room: true,
        creator: true,
        cancelledBy: true,
        people: { include: { person: true } },
      },
      orderBy: { startAt: "desc" },
      take: 200,
    }),
  ]);

  return (
    <AppShell user={user}>
      <section className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">历史预约记录</h2>
            <p className="text-sm text-[var(--muted)]">管理员可查看全部记录，员工查看自己创建的记录。</p>
          </div>
          <form className="flex flex-wrap gap-2">
            <select className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="room" defaultValue={params.room || ""}>
              <option value="">全部会议室</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
            <select className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="person" defaultValue={params.person || ""}>
              <option value="">全部人员</option>
              {people.map((person) => (
                <option key={person.id} value={person.name}>
                  {person.name}
                </option>
              ))}
            </select>
            <select className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="status" defaultValue={params.status || ""}>
              <option value="">全部状态</option>
              <option value="ACTIVE">有效</option>
              <option value="CANCELLED">已取消</option>
            </select>
            <button className="focus-ring rounded-md bg-[#172033] px-3 py-2 text-sm font-semibold text-white">筛选</button>
          </form>
        </div>
        <div className="mt-4 overflow-auto">
          <table className="w-full min-w-[980px] border-collapse text-sm">
            <thead>
              <tr className="border-y border-[var(--line)] bg-[#f8fafc] text-left text-xs text-[var(--muted)]">
                <th className="px-3 py-2">标题</th>
                <th className="px-3 py-2">会议室</th>
                <th className="px-3 py-2">时间</th>
                <th className="px-3 py-2">预约人</th>
                <th className="px-3 py-2">参会人员</th>
                <th className="px-3 py-2">状态</th>
                <th className="px-3 py-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id} className="border-b border-[var(--line)]">
                  <td className="px-3 py-3 font-semibold">{booking.title}</td>
                  <td className="px-3 py-3">{booking.room.name}</td>
                  <td className="px-3 py-3">{formatDateTime(booking.startAt)} - {formatDateTime(booking.endAt)}</td>
                  <td className="px-3 py-3">{booking.organizerName}</td>
                  <td className="px-3 py-3">{booking.people.map((item) => item.person.name).join("、") || "无"}</td>
                  <td className="px-3 py-3">
                    <span className={`rounded px-2 py-1 text-xs font-semibold ${booking.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>
                      {booking.status === "ACTIVE" ? "有效" : "已取消"}
                    </span>
                    {booking.cancelReason ? <p className="mt-1 text-xs text-[var(--muted)]">{booking.cancelReason}</p> : null}
                  </td>
                  <td className="px-3 py-3">
                    {booking.status === "ACTIVE" && (user.role === "ADMIN" || booking.creatorId === user.id) ? (
                      <form action={cancelBooking}>
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <input type="hidden" name="cancelReason" value="从历史记录取消" />
                        <button className="rounded-md border border-red-200 px-2 py-1 text-xs font-semibold text-red-700">
                          取消
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
