import { AppShell } from "@/components/AppShell";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function UsersPage() {
  const user = await requireAdmin();
  const users = await db.user.findMany({
    include: { _count: { select: { createdBookings: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <AppShell user={user}>
      <section className="rounded-lg border border-[var(--line)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">注册账号</h2>
        <p className="text-sm text-[var(--muted)]">账号由用户自由注册，管理员账号由种子数据创建。</p>
        <div className="mt-4 overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-y border-[var(--line)] bg-[#f8fafc] text-left text-xs text-[var(--muted)]">
                <th className="px-3 py-2">用户名</th>
                <th className="px-3 py-2">角色</th>
                <th className="px-3 py-2">创建预约数</th>
                <th className="px-3 py-2">注册时间</th>
              </tr>
            </thead>
            <tbody>
              {users.map((item) => (
                <tr key={item.id} className="border-b border-[var(--line)]">
                  <td className="px-3 py-3 font-semibold">{item.username}</td>
                  <td className="px-3 py-3">{item.role === "ADMIN" ? "管理员" : "员工"}</td>
                  <td className="px-3 py-3">{item._count.createdBookings}</td>
                  <td className="px-3 py-3">{item.createdAt.toLocaleString("zh-CN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
