import Link from "next/link";
import { logout } from "@/features/auth/actions";

type AppShellProps = {
  children: React.ReactNode;
  user: {
    username: string;
    role: "ADMIN" | "EMPLOYEE";
  };
};

export function AppShell({ children, user }: AppShellProps) {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b border-[var(--line)] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Office Order</p>
            <h1 className="truncate text-xl font-semibold tracking-tight">会议室预约登记系统</h1>
          </div>
          <nav className="flex flex-wrap items-center justify-end gap-2 text-sm">
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-[var(--panel-muted)]" href="/calendar">
              日历
            </Link>
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-[var(--panel-muted)]" href="/history">
              历史
            </Link>
            <Link className="rounded-md px-3 py-2 font-medium hover:bg-[var(--panel-muted)]" href="/people">
              人员
            </Link>
            {user.role === "ADMIN" ? (
              <>
                <Link className="rounded-md px-3 py-2 font-medium hover:bg-[var(--panel-muted)]" href="/admin/rooms">
                  会议室
                </Link>
                <Link className="rounded-md px-3 py-2 font-medium hover:bg-[var(--panel-muted)]" href="/admin/users">
                  用户
                </Link>
              </>
            ) : null}
            <span className="rounded-md border border-[var(--line)] px-3 py-2 text-[var(--muted)]">
              {user.username} · {user.role === "ADMIN" ? "管理员" : "员工"}
            </span>
            <form action={logout}>
              <button className="focus-ring rounded-md bg-[#172033] px-3 py-2 font-medium text-white hover:bg-[#26344f]">
                退出
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-5">{children}</main>
    </div>
  );
}
