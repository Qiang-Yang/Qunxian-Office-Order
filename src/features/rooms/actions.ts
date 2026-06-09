"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { encodeMessageParam } from "@/lib/message-param";

export async function upsertRoom(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const capacity = Number(formData.get("capacity") || 8);
  const color = String(formData.get("color") || "#2563eb");
  const sortOrder = Number(formData.get("sortOrder") || 0);
  const isActive = formData.get("isActive") === "on";

  if (!name || !address) {
    redirect(`/admin/rooms?error=${encodeMessageParam("请填写会议室名称和地址")}`);
  }

  if (id) {
    await db.room.update({
      where: { id },
      data: { name, address, capacity, color, sortOrder, isActive },
    });
  } else {
    await db.room.create({
      data: { name, address, capacity, color, sortOrder, isActive: true },
    });
  }

  revalidatePath("/admin/rooms");
  revalidatePath("/calendar");
  redirect(`/admin/rooms?success=${encodeMessageParam("会议室已保存")}`);
}

export async function deactivateRoom(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");

  await db.room.update({
    where: { id },
    data: { isActive: false },
  });

  revalidatePath("/admin/rooms");
  revalidatePath("/calendar");
}
