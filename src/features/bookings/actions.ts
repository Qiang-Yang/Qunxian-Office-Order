"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { encodeMessageParam } from "@/lib/message-param";
import { mergePersonNames, parsePersonNames } from "@/lib/people";
import { assertValidBookingRange } from "@/features/bookings/rules";

async function upsertPeople(names: string[]) {
  const now = new Date();
  const people = [];

  for (const name of names) {
    const person = await db.person.upsert({
      where: { name },
      create: { name, usageCount: 1, lastUsedAt: now },
      update: { usageCount: { increment: 1 }, lastUsedAt: now },
    });
    people.push(person);
  }

  return people;
}

async function recordRosterNames(names: string[]) {
  const now = new Date();

  for (const name of mergePersonNames(names)) {
    await db.person.upsert({
      where: { name },
      create: { name, usageCount: 1, lastUsedAt: now },
      update: { usageCount: { increment: 1 }, lastUsedAt: now },
    });
  }
}

function formNames(formData: FormData) {
  const freeText = String(formData.get("participantText") || "");
  const checked = formData.getAll("personName").map(String);
  return mergePersonNames(parsePersonNames(freeText), checked);
}

export async function createBooking(formData: FormData) {
  const user = await requireUser();
  const title = String(formData.get("title") || "").trim();
  const roomId = String(formData.get("roomId") || "");
  const startAt = new Date(String(formData.get("startAt") || ""));
  const endAt = new Date(String(formData.get("endAt") || ""));
  const organizerName = String(formData.get("organizerName") || "").trim();
  const names = formNames(formData);

  try {
    if (!title || !roomId || !organizerName) throw new Error("请填写标题、会议室和预约人");
    assertValidBookingRange(startAt, endAt);

    const conflict = await db.booking.findFirst({
      where: {
        roomId,
        status: "ACTIVE",
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      include: { room: true },
    });

    if (conflict) {
      throw new Error(
        `${conflict.room.name} 在 ${conflict.startAt.toLocaleString("zh-CN")} - ${conflict.endAt.toLocaleString("zh-CN")} 已被「${conflict.title}」占用`,
      );
    }

    await recordRosterNames([organizerName]);
    const people = await upsertPeople(names);
    const booking = await db.booking.create({
      data: {
        title,
        roomId,
        startAt,
        endAt,
        organizerName,
        creatorId: user.id,
        people: {
          create: people.map((person) => ({ personId: person.id })),
        },
      },
      include: { people: { include: { person: true } }, room: true },
    });

    await db.bookingAudit.create({
      data: {
        bookingId: booking.id,
        action: "CREATED",
        actorId: user.id,
        snapshot: JSON.stringify(booking),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "预约创建失败";
    redirect(`/calendar?error=${encodeMessageParam(message)}`);
  }

  revalidatePath("/calendar");
  revalidatePath("/history");
  redirect(`/calendar?success=${encodeMessageParam("预约已创建")}`);
}

export async function updateBooking(formData: FormData) {
  const user = await requireUser();
  const bookingId = String(formData.get("bookingId") || "");
  const title = String(formData.get("title") || "").trim();
  const roomId = String(formData.get("roomId") || "");
  const startAt = new Date(String(formData.get("startAt") || ""));
  const endAt = new Date(String(formData.get("endAt") || ""));
  const organizerName = String(formData.get("organizerName") || "").trim();
  const names = formNames(formData);

  try {
    if (!title || !roomId || !organizerName) throw new Error("请填写标题、会议室和预约人");
    assertValidBookingRange(startAt, endAt);
    const existing = await db.booking.findUnique({ where: { id: bookingId } });
    if (!existing) throw new Error("预约不存在");
    if (user.role !== "ADMIN" && existing.creatorId !== user.id) throw new Error("无权修改该预约");
    if (existing.status !== "ACTIVE") throw new Error("已取消预约不能修改");

    const conflict = await db.booking.findFirst({
      where: {
        id: { not: bookingId },
        roomId,
        status: "ACTIVE",
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      include: { room: true },
    });

    if (conflict) {
      throw new Error(`与「${conflict.title}」时间冲突`);
    }

    await recordRosterNames([organizerName]);
    const people = await upsertPeople(names);
    await db.bookingPerson.deleteMany({ where: { bookingId } });
    const booking = await db.booking.update({
      where: { id: bookingId },
      data: {
        title,
        roomId,
        startAt,
        endAt,
        organizerName,
        people: {
          create: people.map((person) => ({ personId: person.id })),
        },
      },
      include: { people: { include: { person: true } }, room: true },
    });

    await db.bookingAudit.create({
      data: {
        bookingId,
        action: "UPDATED",
        actorId: user.id,
        snapshot: JSON.stringify(booking),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "预约更新失败";
    redirect(`/calendar?error=${encodeMessageParam(message)}`);
  }

  revalidatePath("/calendar");
  revalidatePath("/history");
  redirect(`/calendar?success=${encodeMessageParam("预约已更新")}`);
}

export async function cancelBooking(formData: FormData) {
  const user = await requireUser();
  const bookingId = String(formData.get("bookingId") || "");
  const cancelReason = String(formData.get("cancelReason") || "").trim() || "未填写原因";

  try {
    const existing = await db.booking.findUnique({ where: { id: bookingId } });
    if (!existing) throw new Error("预约不存在");
    if (user.role !== "ADMIN" && existing.creatorId !== user.id) throw new Error("无权取消该预约");

    const booking = await db.booking.update({
      where: { id: bookingId },
      data: {
        status: "CANCELLED",
        cancelReason,
        cancelledById: user.id,
        cancelledAt: new Date(),
      },
      include: { room: true, people: { include: { person: true } } },
    });

    await db.bookingAudit.create({
      data: {
        bookingId,
        action: "CANCELLED",
        actorId: user.id,
        snapshot: JSON.stringify(booking),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "取消预约失败";
    redirect(`/calendar?error=${encodeMessageParam(message)}`);
  }

  revalidatePath("/calendar");
  revalidatePath("/history");
  redirect(`/calendar?success=${encodeMessageParam("预约已取消")}`);
}
