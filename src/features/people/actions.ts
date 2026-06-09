"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { encodeMessageParam } from "@/lib/message-param";
import { parsePersonNames } from "@/lib/people";

export async function upsertPeopleFromNames(namesInput: string) {
  const names = parsePersonNames(namesInput);
  const now = new Date();

  for (const name of names) {
    await db.person.upsert({
      where: { name },
      create: { name, usageCount: 1, lastUsedAt: now },
      update: { usageCount: { increment: 1 }, lastUsedAt: now },
    });
  }

  return names;
}

export async function searchPeople(query: string) {
  return db.person.findMany({
    where: query
      ? {
          name: {
            contains: query,
          },
        }
      : undefined,
    orderBy: [{ usageCount: "desc" }, { lastUsedAt: "desc" }, { name: "asc" }],
    take: 32,
  });
}

function redirectPeopleError(message: string): never {
  redirect(`/people?error=${encodeMessageParam(message)}`);
}

function redirectPeopleSuccess(message: string): never {
  redirect(`/people?success=${encodeMessageParam(message)}`);
}

export async function createPerson(formData: FormData) {
  await requireUser();
  const name = String(formData.get("name") || "").trim();

  try {
    if (!name) throw new Error("请填写姓名");
    await db.person.upsert({
      where: { name },
      create: { name, usageCount: 0 },
      update: {},
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "人员保存失败";
    redirectPeopleError(message);
  }

  revalidatePath("/people");
  revalidatePath("/calendar");
  redirectPeopleSuccess("人员已保存");
}

export async function updatePerson(formData: FormData) {
  await requireUser();
  const id = String(formData.get("personId") || "");
  const name = String(formData.get("name") || "").trim();

  try {
    if (!id || !name) throw new Error("请填写姓名");
    const existing = await db.person.findFirst({ where: { name, id: { not: id } } });
    if (existing) throw new Error("该姓名已存在");
    await db.person.update({ where: { id }, data: { name } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "人员更新失败";
    redirectPeopleError(message);
  }

  revalidatePath("/people");
  revalidatePath("/calendar");
  revalidatePath("/history");
  redirectPeopleSuccess("人员已更新");
}

export async function deletePerson(formData: FormData) {
  await requireUser();
  const id = String(formData.get("personId") || "");

  try {
    if (!id) throw new Error("人员不存在");
    await db.bookingPerson.deleteMany({ where: { personId: id } });
    await db.person.delete({ where: { id } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "人员删除失败";
    redirectPeopleError(message);
  }

  revalidatePath("/people");
  revalidatePath("/calendar");
  revalidatePath("/history");
  redirectPeopleSuccess("人员已删除");
}
