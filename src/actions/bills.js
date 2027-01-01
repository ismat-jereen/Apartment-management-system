// src/actions/bills.js
// Admin: generate bills, record (simulated) payments, mark bills unpaid, delete bills.
// Resident: pay own bill (simulated).

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireResident, getResidentFlat } from "@/lib/auth";
import { text, toInt, toMoney, oneOf } from "@/lib/validation";
import { makeReceiptNo, monthName } from "@/lib/format";

function refreshAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/resident", "layout");
}

export async function generateBills(prevState, formData) {
  await requireAdmin();

  const values = {
    type: text(formData, "type"),
    title: text(formData, "title"),
    amount: text(formData, "amount"),
    month: text(formData, "month"),
    year: text(formData, "year"),
    dueDay: text(formData, "dueDay"),
    target: text(formData, "target"), // "ALL" or a flat id
  };

  const errors = {};
  const type = oneOf(values.type, ["RENT", "SERVICE_CHARGE", "UTILITY"]);
  const month = toInt(values.month);
  const year = toInt(values.year);
  const dueDay = toInt(values.dueDay) ?? 10;
  const amount = toMoney(values.amount);

  if (!type) errors.type = "Choose a bill type.";
  if (!month || month < 1 || month > 12) errors.month = "Choose a month.";
  if (!year || year < 2000 || year > 2100) errors.year = "Enter a valid year.";
  if (dueDay < 1 || dueDay > 28) errors.dueDay = "Due day must be between 1 and 28.";
  if (type === "UTILITY" && values.title.length < 2) errors.title = "Enter the utility name, e.g. Electricity.";
  if (type !== "RENT" && (amount === null || amount <= 0)) errors.amount = "Enter an amount greater than 0.";
  if (!values.target) errors.target = "Choose which flats to bill.";
  if (Object.keys(errors).length > 0) return { errors, values };

  // Which flats get the bill?
  let flats;
  if (values.target === "ALL") {
    // All occupied flats (with an owner or a tenant).
    flats = await prisma.flat.findMany({
      where: { OR: [{ ownerId: { not: null } }, { tenantId: { not: null } }] },
    });
  } else {
    const flat = await prisma.flat.findUnique({ where: { id: toInt(values.target) } });
    flats = flat ? [flat] : [];
  }

  if (flats.length === 0) {
    return { error: "No flats to bill. Assign residents to flats first, or pick a specific flat.", values };
  }

  const title =
    type === "RENT" ? "Monthly Rent" : type === "SERVICE_CHARGE" ? (values.title || "Service Charge") : values.title;

  const result = await prisma.bill.createMany({
    data: flats.map((flat) => ({
      flatId: flat.id,
      type,
      title,
      amount: type === "RENT" ? flat.monthlyRent : amount,
      month,
      year,
      dueDate: new Date(year, month - 1, dueDay),
    })),
    skipDuplicates: true, // the unique rule stops the same bill being created twice
  });

  refreshAll();
  const skipped = flats.length - result.count;
  return {
    success:
      `${result.count} "${title}" bill(s) created for ${monthName(month)} ${year}.` +
      (skipped > 0 ? ` ${skipped} skipped because they already existed.` : ""),
    values,
  };
}

// Creates a Payment for a bill and marks the bill PAID, in one transaction.
async function payBill(bill, method, recordedById) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.create({
          data: {
            billId: bill.id,
            amount: bill.amount,
            method,
            receiptNo: makeReceiptNo(),
            isSimulated: true,
            recordedById,
          },
        });
        await tx.bill.update({ where: { id: bill.id }, data: { status: "PAID" } });
        return payment;
      });
    } catch (error) {
      // P2002 = unique value already used. Try again with a new receipt number.
      if (error.code !== "P2002" || attempt === 2) throw error;
      const existing = await prisma.payment.findUnique({ where: { billId: bill.id } });
      if (existing) return existing;
    }
  }
}

export async function recordPayment(formData) {
  const admin = await requireAdmin();
  const billId = toInt(text(formData, "billId"));
  const method = oneOf(text(formData, "method"), ["CASH", "BANK_TRANSFER", "MOBILE_BANKING"]) ?? "CASH";
  const returnTo = text(formData, "returnTo") || "/admin/bills";
  const sep = returnTo.includes("?") ? "&" : "?";

  const bill = await prisma.bill.findUnique({ where: { id: billId }, include: { flat: true } });
  if (!bill || bill.status === "PAID") {
    redirect(`${returnTo}${sep}error=` + encodeURIComponent("This bill is already paid or does not exist."));
  }

  await payBill(bill, method, admin.id);
  refreshAll();
  redirect(`${returnTo}${sep}success=` + encodeURIComponent(`Payment recorded for flat ${bill.flat.flatNumber} (${bill.title}).`));
}

export async function markBillUnpaid(formData) {
  await requireAdmin();
  const billId = toInt(text(formData, "billId"));
  const returnTo = text(formData, "returnTo") || "/admin/bills";
  const sep = returnTo.includes("?") ? "&" : "?";

  await prisma.$transaction([
    prisma.payment.deleteMany({ where: { billId } }),
    prisma.bill.update({ where: { id: billId }, data: { status: "UNPAID" } }),
  ]);
  refreshAll();
  redirect(`${returnTo}${sep}success=` + encodeURIComponent("Bill marked as unpaid and its payment removed."));
}

export async function deleteBill(formData) {
  await requireAdmin();
  const billId = toInt(text(formData, "billId"));
  const returnTo = text(formData, "returnTo") || "/admin/bills";
  const sep = returnTo.includes("?") ? "&" : "?";

  const bill = await prisma.bill.findUnique({ where: { id: billId } });
  if (!bill || bill.status === "PAID") {
    redirect(`${returnTo}${sep}error=` + encodeURIComponent("Paid bills cannot be deleted. Mark it unpaid first."));
  }
  await prisma.bill.delete({ where: { id: billId } });
  refreshAll();
  redirect(`${returnTo}${sep}success=` + encodeURIComponent("Bill deleted."));
}

export async function residentPayBill(formData) {
  const user = await requireResident();
  const billId = toInt(text(formData, "billId"));
  const method = oneOf(text(formData, "method"), ["CASH", "BANK_TRANSFER", "MOBILE_BANKING"]) ?? "MOBILE_BANKING";

  const flat = await getResidentFlat(user.id);
  const bill = await prisma.bill.findUnique({ where: { id: billId } });

  // Residents can only pay bills of their own flat.
  if (!flat || !bill || bill.flatId !== flat.id) {
    redirect("/resident/bills?error=" + encodeURIComponent("Bill not found."));
  }
  if (bill.status === "PAID") {
    redirect("/resident/bills?error=" + encodeURIComponent("This bill is already paid."));
  }

  const payment = await payBill(bill, method, user.id);
  refreshAll();
  redirect(`/resident/receipts/${payment.id}?paid=1`);
}
