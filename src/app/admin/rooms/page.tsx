import { AppShell } from "@/components/AppShell";
import { deactivateRoom, upsertRoom } from "@/features/rooms/actions";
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
  const rooms = await db.room.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });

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
            <input className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="capacity" type="number" min={1} defaultValue={8} />
            <input className="focus-ring h-10 w-full rounded-md border border-[var(--line)] px-3 py-1" name="color" type="color" defaultValue="#1b6bff" />
            <input className="focus-ring w-full rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="sortOrder" type="number" defaultValue={0} />
            <label className="flex items-center gap-2 text-sm">
              <input name="isActive" type="checkbox" defaultChecked />
              启用
            </label>
            <button className="focus-ring w-full rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white">保存会议室</button>
          </div>
        </form>
        <section className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">会议室列表</h2>
          <div className="mt-4 grid gap-3">
            {rooms.map((room) => (
              <form key={room.id} action={upsertRoom} className="grid gap-3 rounded-md border border-[var(--line)] p-3 md:grid-cols-[1fr_1.3fr_90px_70px_80px_auto]">
                <input type="hidden" name="id" value={room.id} />
                <input className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="name" defaultValue={room.name} />
                <input className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="address" defaultValue={room.address} />
                <input className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="capacity" type="number" defaultValue={room.capacity} />
                <input className="focus-ring h-10 rounded-md border border-[var(--line)] px-1" name="color" type="color" defaultValue={room.color} />
                <input className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-sm" name="sortOrder" type="number" defaultValue={room.sortOrder} />
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1 text-xs">
                    <input name="isActive" type="checkbox" defaultChecked={room.isActive} />
                    启用
                  </label>
                  <button className="rounded-md bg-[#172033] px-3 py-2 text-xs font-semibold text-white">保存</button>
                </div>
              </form>
            ))}
          </div>
          <div className="mt-4 grid gap-2">
            {rooms.filter((room) => room.isActive).map((room) => (
              <form key={`off-${room.id}`} action={deactivateRoom} className="inline">
                <input type="hidden" name="id" value={room.id} />
                <button className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                  停用 {room.name}
                </button>
              </form>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
