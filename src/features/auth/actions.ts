"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { encodeMessageParam } from "@/lib/message-param";

export async function register(formData: FormData) {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");

  if (username.length < 2 || password.length < 4) {
    redirect(`/register?error=${encodeMessageParam("用户名至少2位，密码至少4位")}`);
  }

  const existing = await db.user.findUnique({ where: { username } });
  if (existing) {
    redirect(`/register?error=${encodeMessageParam("用户名已存在")}`);
  }

  const user = await db.user.create({
    data: {
      username,
      passwordHash: hashPassword(password),
      role: "EMPLOYEE",
    },
  });

  await createSession(user.id);
  redirect("/calendar");
}

export async function login(formData: FormData) {
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");
  const user = await db.user.findUnique({ where: { username } });

  if (!user || !verifyPassword(password, user.passwordHash)) {
    redirect(`/login?error=${encodeMessageParam("用户名或密码不正确")}`);
  }

  await createSession(user.id);
  redirect("/calendar");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
