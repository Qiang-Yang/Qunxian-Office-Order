import { PrismaClient } from "@prisma/client";
import { pbkdf2Sync, randomBytes } from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, 120_000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

async function main() {
  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: { role: "ADMIN" },
    create: {
      username: "admin",
      passwordHash: hashPassword("admin"),
      role: "ADMIN",
    },
  });

  const rooms = [
    { name: "群贤楼1楼阅览室", address: "科技校区", capacity: 20, color: "#1b6bff", sortOrder: 1 },
    { name: "世青楼2楼茶室", address: "科技校区", capacity: 8, color: "#16815f", sortOrder: 2 },
    { name: "世青楼2楼开放接待室", address: "科技校区", capacity: 12, color: "#8b5cf6", sortOrder: 3 },
    { name: "世青楼2楼接待室-品宣部旁", address: "科技校区", capacity: 10, color: "#d97706", sortOrder: 4 },
    { name: "未来楼7楼接待室", address: "科技校区", capacity: 10, color: "#0f766e", sortOrder: 5 },
    { name: "未来楼7楼股东接待室", address: "科技校区", capacity: 12, color: "#be123c", sortOrder: 6 },
    { name: "Z202", address: "鼓浪屿校区", capacity: 12, color: "#2563eb", sortOrder: 7 },
    { name: "Z205", address: "鼓浪屿校区", capacity: 12, color: "#16a34a", sortOrder: 8 },
    { name: "Z106", address: "鼓浪屿校区", capacity: 10, color: "#7c3aed", sortOrder: 9 },
  ];

  const removedRoomIds = ["seed-南山 A101", "seed-远程会议室"];

  await prisma.booking.deleteMany({
    where: {
      roomId: {
        in: removedRoomIds,
      },
    },
  });

  await prisma.room.deleteMany({
    where: {
      id: {
        in: removedRoomIds,
      },
    },
  });

  await prisma.room.updateMany({
    where: {
      id: {
        in: ["seed-福田 B203"],
      },
    },
    data: { isActive: false },
  });

  for (const room of rooms) {
    await prisma.room.upsert({
      where: { id: `seed-${room.name}` },
      update: { ...room, isActive: true },
      create: { id: `seed-${room.name}`, ...room, isActive: true },
    });
  }

  for (const name of ["张伟", "李娜", "王芳", "陈晨", "刘洋", "赵敏"]) {
    await prisma.person.upsert({
      where: { name },
      update: {},
      create: { name, usageCount: 1, lastUsedAt: new Date() },
    });
  }

  const room = await prisma.room.findFirst({ where: { name: "群贤楼1楼阅览室" } });
  const people = await prisma.person.findMany({ where: { name: { in: ["张伟", "李娜"] } } });

  if (room) {
    const startAt = new Date();
    startAt.setHours(10, 0, 0, 0);
    const endAt = new Date();
    endAt.setHours(11, 0, 0, 0);

    const existing = await prisma.booking.findFirst({
      where: { title: "产品周会", roomId: room.id, startAt },
    });

    if (!existing) {
      const booking = await prisma.booking.create({
        data: {
          title: "产品周会",
          roomId: room.id,
          startAt,
          endAt,
          organizerName: "admin",
          creatorId: admin.id,
          people: {
            create: people.map((person) => ({ personId: person.id })),
          },
        },
      });

      await prisma.bookingAudit.create({
        data: {
          bookingId: booking.id,
          action: "CREATED",
          actorId: admin.id,
          snapshot: JSON.stringify(booking),
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
