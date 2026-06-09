import { AppShell } from "@/components/AppShell";
import { deleteRoom, upsertRoom } from "@/features/rooms/actions";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { decodeMessageParam } from "@/lib/message-param";

export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await requireAdmin();
  const params = await searchParams;
  const error = decodeMessageParam(params.error);
  const success = decodeMessageParam(params.success);
  const rooms = await db.room.findMany({
    include: { _count: { select: { bookings: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <AppShell user={user}>
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <form action={upsertRoom} className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">新增会议室</h2>
          {error || success ? (
            <p className={`mt-3 rounded-md px-3 py-2 text-sm ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
              {error || success}
            </p>
          ) : null}
          <div className="mt-4 space-y-3">
            <input className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="name" placeholder="会议室名称" required />
            <input className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="address" placeholder="地址" required />
            <label className="block text-xs font-semibold text-[var(--muted)]">
              容量
              <input className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="capacity" type="number" min={1} defaultValue={8} />
            </label>
            <label className="block text-xs font-semibold text-[var(--muted)]">
              颜色
              <input className="focus-ring mt-1 h-10 w-full rounded-md border border-[var(--line)] px-3 py-1" name="color" type="color" defaultValue="#1b6bff" />
            </label>
            <label className="block text-xs font-semibold text-[var(--muted)]">
              排序
              <input className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="sortOrder" type="number" defaultValue={0} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input name="isActive" type="checkbox" defaultChecked />
              启用
            </label>
            <button className="focus-ring w-full rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white">保存会议室</button>
          </div>
        </form>
        <section className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">会议室列表</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">容量表示可容纳人数，排序数字越小越靠前；已有预约历史的会议室不能硬删除，可取消启用。</p>
          <div className="mt-4 grid gap-3">
            {rooms.map((room) => (
              <div key={room.id} className="rounded-md border border-[var(--line)] p-3">
                <div className="grid gap-3 md:grid-cols-[1fr_1.3fr_90px_84px_90px_86px_112px]">
                  <form action={upsertRoom} className="contents">
                    <input type="hidden" name="id" value={room.id} />
                    <label className="block text-xs font-semibold text-[var(--muted)]">
                      名称
                      <input className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="name" defaultValue={room.name} />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--muted)]">
                      校区/位置
                      <input className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="address" defaultValue={room.address} />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--muted)]">
                      容量
                      <input className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="capacity" type="number" min={1} defaultValue={room.capacity} />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--muted)]">
                      颜色
                      <input className="focus-ring mt-1 h-10 w-full rounded-md border border-[var(--line)] px-1" name="color" type="color" defaultValue={room.color} />
                    </label>
                    <label className="block text-xs font-semibold text-[var(--muted)]">
                      排序
                      <input className="focus-ring mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="sortOrder" type="number" defaultValue={room.sortOrder} />
                    </label>
                    <label className="mt-6 flex items-center gap-1 text-xs font-semibold">
                      <input name="isActive" type="checkbox" defaultChecked={room.isActive} />
                      启用
                    </label>
                    <button className="mt-5 rounded-md bg-[#172033] px-3 py-2 text-xs font-semibold text-white">保存</button>
                  </form>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
                  <span>预约记录：{room._count.bookings}</span>
                  <form action={deleteRoom}>
                    <input type="hidden" name="id" value={room.id} />
                    <button
                      className="rounded-md border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={room._count.bookings > 0}
                      title={room._count.bookings > 0 ? "已有预约历史，不能删除；可取消启用后保存" : "删除该会议室"}
                    >
                      删除
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
