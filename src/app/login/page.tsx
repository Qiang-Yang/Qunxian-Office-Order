import Link from "next/link";
import { redirect } from "next/navigation";
import { SubmitButton } from "@/components/SubmitButton";
import { login } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth";
import { decodeMessageParam } from "@/lib/message-param";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/calendar");
  const params = await searchParams;
  const error = decodeMessageParam(params.error);

  return (
    <main className="grid min-h-screen place-items-center px-5">
      <section className="w-full max-w-md rounded-lg border border-[var(--line)] bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold tracking-tight">登录会议室系统</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">演示管理员：admin / admin</p>
        {error ? (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <form action={login} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            用户名
            <input
              className="focus-ring mt-2 w-full rounded-md border border-[var(--line)] px-3 py-2"
              name="username"
              required
            />
          </label>
          <label className="block text-sm font-medium">
            密码
            <input
              className="focus-ring mt-2 w-full rounded-md border border-[var(--line)] px-3 py-2"
              name="password"
              type="password"
              required
            />
          </label>
          <SubmitButton className="focus-ring w-full rounded-md bg-[var(--accent)] px-4 py-2.5 font-semibold text-white hover:bg-[var(--accent-strong)]">
            登录
          </SubmitButton>
        </form>
        <p className="mt-5 text-center text-sm text-[var(--muted)]">
          没有账号？{" "}
          <Link className="font-semibold text-[var(--accent)]" href="/register">
            自由注册
          </Link>
        </p>
      </section>
    </main>
  );
}
