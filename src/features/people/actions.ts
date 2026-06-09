"use server";

import { db } from "@/lib/db";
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
