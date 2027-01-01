// prisma/seed.js
// Fills the database with sample data for development and testing.
// Run it with:  npx prisma db seed
//
// WARNING: it deletes ALL existing data first, so only use it on your
// development database.

import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma.js";

// ---------- Helpers ----------

// Turns a month/year into a due date: the 10th of that month.
function dueDateFor(month, year) {
  return new Date(year, month - 1, 10);
}

// Builds a receipt number like RCPT-2026-00001
function receiptNo(year, n) {
  return `RCPT-${year}-${String(n).padStart(5, "0")}`;
}

async function main() {
  console.log("Clearing old data...");
  // Delete in "child first" order so foreign keys are never broken.
  await prisma.session.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.maintenanceRequest.deleteMany();
  await prisma.notice.deleteMany();
  await prisma.flat.deleteMany();
  await prisma.user.deleteMany();

  // ---------- 1. Users ----------
  console.log("Creating users...");

  // bcrypt.hash() turns a password into a one-way hash. 10 = "salt rounds"
  // (how much work it takes; higher is slower and harder to crack).
  const adminPassword = await bcrypt.hash("Admin@123", 10);
  const residentPassword = await bcrypt.hash("Resident@123", 10);

  const admin = await prisma.user.create({
    data: {
      fullName: "Building Admin",
      email: "admin@apartment.com",
      phone: "01700000000",
      passwordHash: adminPassword,
      role: "ADMIN",
      status: "APPROVED",
    },
  });

  // Approved residents (they can log in)
  const rahim = await prisma.user.create({
    data: {
      fullName: "Rahim Uddin",
      email: "rahim@example.com",
      phone: "01711111111",
      passwordHash: residentPassword,
      role: "RESIDENT",
      residentType: "OWNER",
      status: "APPROVED",
      requestedFlatNo: "A-1",
    },
  });

  const karim = await prisma.user.create({
    data: {
      fullName: "Karim Hasan",
      email: "karim@example.com",
      phone: "01722222222",
      passwordHash: residentPassword,
      role: "RESIDENT",
      residentType: "TENANT",
      status: "APPROVED",
      requestedFlatNo: "A-2",
    },
  });

  const nusrat = await prisma.user.create({
    data: {
      fullName: "Nusrat Jahan",
      email: "nusrat@example.com",
      phone: "01733333333",
      passwordHash: residentPassword,
      role: "RESIDENT",
      residentType: "OWNER",
      status: "APPROVED",
      requestedFlatNo: "A-2",
    },
  });

  // Pending resident (cannot log in yet; shows up in admin approvals)
  await prisma.user.create({
    data: {
      fullName: "Sadia Islam",
      email: "sadia@example.com",
      phone: "01744444444",
      passwordHash: residentPassword,
      role: "RESIDENT",
      residentType: "TENANT",
      status: "PENDING",
      requestedFlatNo: "B-1",
    },
  });

  // Rejected resident (login shows a "rejected" message)
  await prisma.user.create({
    data: {
      fullName: "Tanim Ahmed",
      email: "tanim@example.com",
      phone: "01755555555",
      passwordHash: residentPassword,
      role: "RESIDENT",
      residentType: "TENANT",
      status: "REJECTED",
      requestedFlatNo: "C-9",
    },
  });

  // ---------- 2. Flats ----------
  console.log("Creating flats...");

  const flatA1 = await prisma.flat.create({
    data: { flatNumber: "A-1", floor: 1, sizeSqft: 1200, monthlyRent: 18000, ownerId: rahim.id },
  });
  const flatA2 = await prisma.flat.create({
    data: { flatNumber: "A-2", floor: 1, sizeSqft: 1350, monthlyRent: 20000, ownerId: nusrat.id, tenantId: karim.id },
  });
  await prisma.flat.create({ data: { flatNumber: "B-1", floor: 2, sizeSqft: 1100, monthlyRent: 16000 } });
  await prisma.flat.create({ data: { flatNumber: "B-2", floor: 2, sizeSqft: 1250, monthlyRent: 18500 } });
  await prisma.flat.create({ data: { flatNumber: "C-1", floor: 3, sizeSqft: 1500, monthlyRent: 24000 } });
  await prisma.flat.create({ data: { flatNumber: "C-2", floor: 3, sizeSqft: 1400, monthlyRent: 22000 } });

  // ---------- 3. Bills and simulated payments ----------
  console.log("Creating bills and payments...");

  let receiptCounter = 1;

  // Creates the usual bills for one flat and one month.
  // If paid = true, it also records a simulated payment for each bill.
  async function createMonthlyBills(flat, month, year, paid) {
    const bills = [
      { type: "RENT", title: "Monthly Rent", amount: flat.monthlyRent },
      { type: "SERVICE_CHARGE", title: "Service Charge", amount: 2500 },
      { type: "UTILITY", title: "Electricity", amount: 1350 },
      { type: "UTILITY", title: "Water", amount: 450 },
    ];

    for (const b of bills) {
      const bill = await prisma.bill.create({
        data: {
          flatId: flat.id,
          type: b.type,
          title: b.title,
          amount: b.amount,
          month,
          year,
          dueDate: dueDateFor(month, year),
          status: paid ? "PAID" : "UNPAID",
        },
      });

      if (paid) {
        await prisma.payment.create({
          data: {
            billId: bill.id,
            amount: bill.amount,
            method: "MOBILE_BANKING",
            receiptNo: receiptNo(year, receiptCounter++),
            isSimulated: true,
            paidAt: new Date(year, month - 1, 5),
            recordedById: admin.id,
          },
        });
      }
    }
  }

  // Last month: everything paid. This month: unpaid (shows in the due report).
  const now = new Date();
  const thisMonth = now.getMonth() + 1;
  const thisYear = now.getFullYear();
  const lastMonthDate = new Date(thisYear, now.getMonth() - 1, 1);
  const lastMonth = lastMonthDate.getMonth() + 1;
  const lastYear = lastMonthDate.getFullYear();

  await createMonthlyBills(flatA1, lastMonth, lastYear, true);
  await createMonthlyBills(flatA2, lastMonth, lastYear, true);
  await createMonthlyBills(flatA1, thisMonth, thisYear, false);
  await createMonthlyBills(flatA2, thisMonth, thisYear, false);

  // ---------- 4. Maintenance requests ----------
  console.log("Creating maintenance requests...");

  await prisma.maintenanceRequest.createMany({
    data: [
      {
        residentId: rahim.id,
        flatId: flatA1.id,
        category: "WATER",
        title: "Kitchen tap leaking",
        description: "The kitchen tap has been leaking for two days and the floor stays wet.",
        status: "PENDING",
      },
      {
        residentId: karim.id,
        flatId: flatA2.id,
        category: "ELECTRICITY",
        title: "Bedroom light not working",
        description: "The main light in the bedroom does not turn on even after changing the bulb.",
        status: "IN_PROGRESS",
        adminNote: "Electrician will visit on Saturday.",
      },
      {
        residentId: karim.id,
        flatId: flatA2.id,
        category: "LIFT",
        title: "Lift makes noise",
        description: "The lift makes a loud noise between the 1st and 2nd floor.",
        status: "SOLVED",
        adminNote: "Lift serviced by the maintenance company.",
      },
    ],
  });

  // ---------- 5. Notices ----------
  console.log("Creating notices...");

  await prisma.notice.createMany({
    data: [
      {
        title: "Monthly residents' meeting",
        content: "The monthly meeting will be held on 28 December at 7 PM in the community hall. All residents are requested to attend.",
        category: "MEETING",
        authorId: admin.id,
      },
      {
        title: "Water supply off on Friday",
        content: "Water supply will be off from 10 AM to 2 PM on Friday for tank cleaning. Please store water in advance.",
        category: "GENERAL",
        authorId: admin.id,
      },
      {
        title: "Parking rules",
        content: "Each flat may park one car in its marked space. Visitors must park outside the gate.",
        category: "RULES",
        authorId: admin.id,
      },
    ],
  });

  console.log("Seeding finished.");
  console.log("Admin login:    admin@apartment.com / Admin@123");
  console.log("Resident login: karim@example.com / Resident@123");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
