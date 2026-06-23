import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const ADMIN_PASSWORD_HASH = '$2b$10$UhyiO1Hct9BCvfsv7tvZJeLN.dLBlukkxD9OuMZvbGRiKw5lwMU0q';

const makeTime = (hour: number, minute: number) => new Date(1970, 0, 1, hour, minute, 0, 0);

async function upsertCoach(data: {
  name: string;
  phone: string;
  speciality: string;
  status: 'active' | 'inactive';
}) {
  const existing = await prisma.coach.findFirst({
    where: { phone: data.phone },
  });

  if (existing) {
    return prisma.coach.update({
      where: { id: existing.id },
      data,
    });
  }

  return prisma.coach.create({ data });
}

async function upsertCourt(data: {
  name: string;
  type: 'indoor' | 'outdoor';
  sortOrder: number;
}) {
  const existing = await prisma.court.findFirst({
    where: { name: data.name },
  });

  if (existing) {
    return prisma.court.update({
      where: { id: existing.id },
      data,
    });
  }

  return prisma.court.create({ data });
}

async function main() {
  console.log('Seeding database...');

  // 1. Tạo Admin User
  const admin = await prisma.adminUser.upsert({
    where: { email: 'admin@smartcheckin.vn' },
    update: {
      name: 'Admin Hệ Thống',
      passwordHash: ADMIN_PASSWORD_HASH,
      role: 'super_admin',
      status: 'active',
    },
    create: {
      name: 'Admin Hệ Thống',
      email: 'admin@smartcheckin.vn',
      passwordHash: ADMIN_PASSWORD_HASH,
      role: 'super_admin',
      status: 'active',
    },
  });
  console.log(`Created admin user: ${admin.email}`);

  // 2. Tạo Huấn luyện viên (Coaches)
  const coach1 = await upsertCoach({
    name: 'Trần Minh',
    phone: '0981112222',
    speciality: 'Pickleball Pro - Cựu VĐV tennis chuyên nghiệp',
    status: 'active',
  });
  const coach2 = await upsertCoach({
    name: 'Nguyễn Hùng',
    phone: '0983334444',
    speciality: 'Huấn luyện viên Pickleball Level 2 IPTPA',
    status: 'active',
  });
  await upsertCoach({
    name: 'Phạm Lan',
    phone: '0985556666',
    speciality: 'HLV chuyên dạy Pickleball cho trẻ em và người mới bắt đầu',
    status: 'active',
  });
  console.log('Created 3 coaches');

  // 3. Tạo Sân (Courts)
  const courtA1 = await upsertCourt({ name: 'Sân A1 (Trong nhà)', type: 'indoor', sortOrder: 1 });
  const courtA2 = await upsertCourt({ name: 'Sân A2 (Trong nhà)', type: 'indoor', sortOrder: 2 });
  const courtA3 = await upsertCourt({ name: 'Sân A3 (Trong nhà)', type: 'indoor', sortOrder: 3 });
  await upsertCourt({ name: 'Sân B1 (Ngoài trời)', type: 'outdoor', sortOrder: 4 });
  const courtB2 = await upsertCourt({ name: 'Sân B2 (Ngoài trời)', type: 'outdoor', sortOrder: 5 });
  await upsertCourt({ name: 'Sân B3 (Ngoài trời)', type: 'outdoor', sortOrder: 6 });
  console.log('Created 6 courts');

  // 4. Tạo Khách hàng (Customers)
  const customer1 = await prisma.customer.upsert({
    where: { phone: '0901234567' },
    update: {
      name: 'Nguyễn Văn An',
      email: 'vanan@gmail.com',
      status: 'active',
    },
    create: {
      name: 'Nguyễn Văn An',
      phone: '0901234567',
      email: 'vanan@gmail.com',
      status: 'active',
    },
  });
  
  const customer2 = await prisma.customer.upsert({
    where: { phone: '0912345678' },
    update: {
      name: 'Trần Thị Bích',
      email: 'tbich@gmail.com',
      status: 'active',
    },
    create: {
      name: 'Trần Thị Bích',
      phone: '0912345678',
      email: 'tbich@gmail.com',
      status: 'active',
    },
  });
  console.log('Created 2 customers');

  // 5. Tạo Gói tập cho khách hàng 1 (Nguyễn Văn An)
  // Gói Học: 20 buổi, đã học 8 buổi, còn 12 buổi
  const lessonPackage1Data = {
    customerId: customer1.id,
    coachId: coach1.id,
    totalSessions: 20,
    usedSessions: 8,
    level: 'Cơ bản',
    startDate: new Date('2026-05-01'),
    expiryDate: new Date('2026-08-01'),
    status: 'active' as const,
  };
  const existingLessonPkg1 = await prisma.lessonPackage.findFirst({
    where: {
      customerId: customer1.id,
      startDate: lessonPackage1Data.startDate,
      expiryDate: lessonPackage1Data.expiryDate,
      level: lessonPackage1Data.level,
    },
  });
  const lessonPkg1 = existingLessonPkg1
    ? await prisma.lessonPackage.update({
        where: { id: existingLessonPkg1.id },
        data: lessonPackage1Data,
      })
    : await prisma.lessonPackage.create({
        data: lessonPackage1Data,
      });

  // Gói Chơi: 50 giờ, đã chơi 15 giờ, còn 35 giờ
  const bookingPackage1Data = {
    customerId: customer1.id,
    totalHours: 50,
    usedHours: 15,
    startDate: new Date('2026-05-01'),
    expiryDate: new Date('2026-08-01'),
    status: 'active' as const,
  };
  const existingBookingPkg1 = await prisma.bookingPackage.findFirst({
    where: {
      customerId: customer1.id,
      startDate: bookingPackage1Data.startDate,
      expiryDate: bookingPackage1Data.expiryDate,
      totalHours: bookingPackage1Data.totalHours,
    },
  });
  const bookingPkg1 = existingBookingPkg1
    ? await prisma.bookingPackage.update({
        where: { id: existingBookingPkg1.id },
        data: bookingPackage1Data,
      })
    : await prisma.bookingPackage.create({
        data: bookingPackage1Data,
      });

  // 6. Tạo Gói tập cho khách hàng 2 (Trần Thị Bích)
  // Gói Học: 10 buổi, đã học 2 buổi, còn 8 buổi
  const lessonPackage2Data = {
    customerId: customer2.id,
    coachId: coach2.id,
    totalSessions: 10,
    usedSessions: 2,
    level: 'Nâng cao',
    startDate: new Date('2026-06-01'),
    expiryDate: new Date('2026-09-01'),
    status: 'active' as const,
  };
  const existingLessonPkg2 = await prisma.lessonPackage.findFirst({
    where: {
      customerId: customer2.id,
      startDate: lessonPackage2Data.startDate,
      expiryDate: lessonPackage2Data.expiryDate,
      level: lessonPackage2Data.level,
    },
  });
  const lessonPkg2 = existingLessonPkg2
    ? await prisma.lessonPackage.update({
        where: { id: existingLessonPkg2.id },
        data: lessonPackage2Data,
      })
    : await prisma.lessonPackage.create({
        data: lessonPackage2Data,
      });

  // Gói Chơi: 20 giờ, đã chơi 2 giờ, còn 18 giờ
  const bookingPackage2Data = {
    customerId: customer2.id,
    totalHours: 20,
    usedHours: 2,
    startDate: new Date('2026-06-01'),
    expiryDate: new Date('2026-09-01'),
    status: 'active' as const,
  };
  const existingBookingPkg2 = await prisma.bookingPackage.findFirst({
    where: {
      customerId: customer2.id,
      startDate: bookingPackage2Data.startDate,
      expiryDate: bookingPackage2Data.expiryDate,
      totalHours: bookingPackage2Data.totalHours,
    },
  });
  const bookingPkg2 = existingBookingPkg2
    ? await prisma.bookingPackage.update({
        where: { id: existingBookingPkg2.id },
        data: bookingPackage2Data,
      })
    : await prisma.bookingPackage.create({
        data: bookingPackage2Data,
      });
  console.log('Created packages for customers');

  // 7. Thiết lập Lịch Tuần (WeeklySlots)
  await prisma.weeklySlot.deleteMany({
    where: {
      OR: [
        { lessonPackageId: lessonPkg1.id },
        { bookingPackageId: bookingPkg1.id },
        { lessonPackageId: lessonPkg2.id },
        { bookingPackageId: bookingPkg2.id },
      ],
    },
  });

  // Nguyễn Văn An:
  // - Học: Thứ 2, Thứ 4, Thứ 6 lúc 17:00-18:30 tại Sân A2 (HLV Trần Minh)
  await prisma.weeklySlot.createMany({
    data: [
      {
        packageType: 'lesson',
        lessonPackageId: lessonPkg1.id,
        dayOfWeek: 1, // Thứ 2
        timeStart: makeTime(17, 0),
        timeEnd: makeTime(18, 30),
        courtId: courtA2.id,
      },
      {
        packageType: 'lesson',
        lessonPackageId: lessonPkg1.id,
        dayOfWeek: 3, // Thứ 4
        timeStart: makeTime(17, 0),
        timeEnd: makeTime(18, 30),
        courtId: courtA2.id,
      },
      {
        packageType: 'lesson',
        lessonPackageId: lessonPkg1.id,
        dayOfWeek: 5, // Thứ 6
        timeStart: makeTime(17, 0),
        timeEnd: makeTime(18, 30),
        courtId: courtA2.id,
      },
    ],
  });

  // - Chơi: Thứ 3, Thứ 5 lúc 19:30-21:00 tại Sân B2
  await prisma.weeklySlot.createMany({
    data: [
      {
        packageType: 'booking',
        bookingPackageId: bookingPkg1.id,
        dayOfWeek: 2, // Thứ 3
        timeStart: makeTime(19, 30),
        timeEnd: makeTime(21, 0),
        courtId: courtB2.id,
      },
      {
        packageType: 'booking',
        bookingPackageId: bookingPkg1.id,
        dayOfWeek: 4, // Thứ 5
        timeStart: makeTime(19, 30),
        timeEnd: makeTime(21, 0),
        courtId: courtB2.id,
      },
    ],
  });

  // Trần Thị Bích:
  // - Học: Thứ 3, Thứ 5 lúc 08:00-09:30 tại Sân A3 (HLV Nguyễn Hùng)
  await prisma.weeklySlot.createMany({
    data: [
      {
        packageType: 'lesson',
        lessonPackageId: lessonPkg2.id,
        dayOfWeek: 2,
        timeStart: makeTime(8, 0),
        timeEnd: makeTime(9, 30),
        courtId: courtA3.id,
      },
      {
        packageType: 'lesson',
        lessonPackageId: lessonPkg2.id,
        dayOfWeek: 4,
        timeStart: makeTime(8, 0),
        timeEnd: makeTime(9, 30),
        courtId: courtA3.id,
      },
    ],
  });

  // - Chơi: Thứ 7 lúc 15:00-17:00 tại Sân A1
  await prisma.weeklySlot.create({
    data: {
      packageType: 'booking',
      bookingPackageId: bookingPkg2.id,
      dayOfWeek: 6, // Thứ 7
      timeStart: makeTime(15, 0),
      timeEnd: makeTime(17, 0),
      courtId: courtA1.id,
    },
  });

  console.log('Seeded weekly slots');
  console.log('Seeding completed successfully! 🎉');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
