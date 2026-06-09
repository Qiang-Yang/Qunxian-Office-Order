import { AppShell } from "@/components/AppShell";
import { createPerson, deletePerson, updatePerson } from "@/features/people/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { decodeMessageParam } from "@/lib/message-param";

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const people = await db.person.findMany({
    orderBy: [{ usageCount: "desc" }, { lastUsedAt: "desc" }, { name: "asc" }],
  });
  const message = decodeMessageParam(params.success);
  const error = decodeMessageParam(params.error);

  return (
    <AppShell user={user}>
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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">人员名册</h2>
              <p className="text-sm text-[var(--muted)]">预约人和参会人员会自动入册，也可以在这里手动维护。</p>
            </div>
            <form action={createPerson} className="flex min-w-[280px] flex-1 gap-2 sm:max-w-md">
              <input
                className="focus-ring min-w-0 flex-1 rounded-md border border-[var(--line)] px-3 py-2 text-sm"
                name="name"
                placeholder="新增姓名"
                required
              />
              <button className="focus-ring rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-strong)]">
                添加
              </button>
            </form>
          </div>

          <div className="mt-4 overflow-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-y border-[var(--line)] bg-[#f8fafc] text-left text-xs text-[var(--muted)]">
                  <th className="px-3 py-2">姓名</th>
                  <th className="px-3 py-2">使用次数</th>
                  <th className="px-3 py-2">最近使用</th>
                  <th className="px-3 py-2 text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {people.map((person) => (
                  <tr key={person.id} className="border-b border-[var(--line)] align-middle">
                    <td className="px-3 py-3">
                      <form action={updatePerson} className="flex gap-2">
                        <input type="hidden" name="personId" value={person.id} />
                        <input
                          className="focus-ring min-w-0 max-w-xs flex-1 rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold"
                          name="name"
                          defaultValue={person.name}
                          required
                        />
                        <button className="focus-ring rounded-md border border-[var(--line)] px-3 py-2 text-xs font-semibold hover:bg-[var(--panel-muted)]">
                          保存
                        </button>
                      </form>
                    </td>
                    <td className="px-3 py-3">{person.usageCount}</td>
                    <td className="px-3 py-3 text-[var(--muted)]">
                      {person.lastUsedAt ? person.lastUsedAt.toLocaleString("zh-CN") : "尚未使用"}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <form action={deletePerson}>
                        <input type="hidden" name="personId" value={person.id} />
                        <button className="focus-ring rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">
                          删除
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
                {people.length === 0 ? (
                  <tr>
                    <td className="px-3 py-8 text-center text-[var(--muted)]" colSpan={4}>
                      暂无人员
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
