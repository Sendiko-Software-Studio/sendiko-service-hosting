import crypto from "node:crypto";
import { prisma } from "./prisma";
import type { InvoiceItemRecord, InvoiceRecord } from "./seed-data";

// In-memory fallback store when PostgreSQL is unavailable in local dev
export const memoryInvoices = new Map<string, InvoiceRecord>();

export function generateInvoiceId() {
  return `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateInvoiceNumber(date = new Date()) {
  const ym = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `INV-${ym}-${suffix}`;
}

export function generateShareToken() {
  return crypto.randomBytes(16).toString("hex");
}

export function buildOrderInvoiceItems(
  pkg: { name: string; resource: string; setupPrice: number; monthlyPrice: number },
  durationMonths: number,
): Array<{ id: string; description: string; quantity: number; unitPrice: number; total: number }> {
  const setupFee = pkg.setupPrice * 1000;
  const monthlyUnit = pkg.monthlyPrice * 1000;

  return [
    {
      id: `item-${Date.now()}-1-${Math.random().toString(36).slice(2, 5)}`,
      description: `Setup Fee (Docker) — ${pkg.name}`,
      quantity: 1,
      unitPrice: setupFee,
      total: setupFee,
    },
    {
      id: `item-${Date.now()}-2-${Math.random().toString(36).slice(2, 5)}`,
      description: `Monthly Hosting — ${pkg.name} (${pkg.resource})`,
      quantity: durationMonths,
      unitPrice: monthlyUnit,
      total: monthlyUnit * durationMonths,
    },
  ];
}

export type CreateManualInvoiceInput = {
  customerName: string;
  customerEmail: string;
  projectName: string;
  paymentMethod: string;
  dueDate: Date;
  discount?: number;
  notes?: string | null;
  clientId?: string | null;
  customerId?: string | null;
  items: Array<{ description: string; quantity: number; unitPrice: number }>;
};

export async function createManualInvoice(input: CreateManualInvoiceInput) {
  const id = generateInvoiceId();
  const invoiceNumber = generateInvoiceNumber();
  const shareToken = generateShareToken();
  const discount = Math.max(0, Math.round(input.discount ?? 0));

  const normalizedItems = input.items.map((item, idx) => {
    const qty = Math.max(1, Math.round(item.quantity));
    const unit = Math.max(0, Math.round(item.unitPrice));
    return {
      id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      description: item.description.trim(),
      quantity: qty,
      unitPrice: unit,
      total: qty * unit,
    };
  });

  const subtotal = normalizedItems.reduce((sum, item) => sum + item.total, 0);
  const totalAmount = Math.max(0, subtotal - discount);

  try {
    const created = await prisma.invoice.create({
      data: {
        id,
        invoiceNumber,
        shareToken,
        status: "Unpaid",
        issueDate: new Date(),
        dueDate: input.dueDate,
        subtotal,
        discount,
        totalAmount,
        paymentMethod: input.paymentMethod.trim(),
        notes: input.notes?.trim() || null,
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail.trim().toLowerCase(),
        projectName: input.projectName.trim(),
        clientId: input.clientId || null,
        customerId: input.customerId || null,
        items: {
          create: normalizedItems,
        },
      },
      include: { items: true },
    });
    return created;
  } catch (error) {
    console.warn("Prisma invoice creation failed, saving to memory:", error);
    const now = new Date().toISOString();
    const record: InvoiceRecord = {
      id,
      invoiceNumber,
      shareToken,
      status: "Unpaid",
      issueDate: now,
      dueDate: input.dueDate.toISOString(),
      paidAt: null,
      subtotal,
      discount,
      totalAmount,
      paymentMethod: input.paymentMethod.trim(),
      notes: input.notes?.trim() || null,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      projectName: input.projectName.trim(),
      clientId: input.clientId || null,
      customerId: input.customerId || null,
      items: normalizedItems.map((item) => ({ ...item, invoiceId: id })) as InvoiceItemRecord[],
      createdAt: now,
      updatedAt: now,
    };
    memoryInvoices.set(id, record);
    return record;
  }
}

export async function getInvoiceById(id: string) {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        items: true,
        order: { include: { package: true } },
        client: true,
      },
    });
    if (invoice) return invoice;
  } catch (error) {
    console.warn("Prisma getInvoiceById failed, checking memory:", error);
  }
  return memoryInvoices.get(id) ?? null;
}

export async function getCustomerInvoices(customerId: string, email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    return await prisma.invoice.findMany({
      where: {
        OR: [{ customerId }, { customerEmail: normalizedEmail }],
      },
      include: { items: true },
      orderBy: { issueDate: "desc" },
    });
  } catch (error) {
    console.warn("Prisma getCustomerInvoices failed, using memory:", error);
    const results: InvoiceRecord[] = [];
    for (const inv of memoryInvoices.values()) {
      if (inv.customerId === customerId || inv.customerEmail.toLowerCase() === normalizedEmail) {
        results.push(inv);
      }
    }
    return results.sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime());
  }
}

export async function updateInvoiceAndSync(
  id: string,
  updates: {
    status?: "Unpaid" | "Paid" | "Overdue" | "Cancelled";
    dueDate?: Date;
    notes?: string | null;
    paymentMethod?: string;
  },
) {
  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) return null;

  return prisma.$transaction(async (tx) => {
    let billingId = existing.billingId;
    let paidAt = existing.paidAt;

    if (updates.status === "Paid" && existing.status !== "Paid") {
      paidAt = new Date();

      // Auto-record Billing if client is linked and no billing exists yet
      if (existing.clientId && !billingId) {
        const newBillingId = `billing-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        await tx.billing.create({
          data: {
            id: newBillingId,
            clientId: existing.clientId,
            date: paidAt,
            amount: existing.totalAmount,
            paymentMethod: updates.paymentMethod ?? existing.paymentMethod,
          },
        });
        billingId = newBillingId;
      }

      // Sync linked Order if still Pending
      if (existing.orderId) {
        const linkedOrder = await tx.order.findUnique({ where: { id: existing.orderId } });
        if (linkedOrder && linkedOrder.status === "Pending") {
          await tx.order.update({
            where: { id: existing.orderId },
            data: { status: "Confirmed" },
          });
        }
      }
    } else if (updates.status && updates.status !== "Paid" && existing.status === "Paid") {
      paidAt = null;
    }

    return tx.invoice.update({
      where: { id },
      data: {
        ...(updates.status !== undefined ? { status: updates.status } : {}),
        ...(updates.dueDate !== undefined ? { dueDate: updates.dueDate } : {}),
        ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
        ...(updates.paymentMethod !== undefined ? { paymentMethod: updates.paymentMethod } : {}),
        paidAt,
        billingId,
      },
      include: { items: true },
    });
  });
}

export async function syncInvoiceOnOrderStatusChange(orderId: string, orderStatus: string) {
  if (orderStatus !== "Confirmed" && orderStatus !== "Completed") return;
  try {
    const invoice = await prisma.invoice.findUnique({ where: { orderId } });
    if (invoice && invoice.status === "Unpaid") {
      await updateInvoiceAndSync(invoice.id, { status: "Paid" });
    }
  } catch (error) {
    console.warn("Failed to sync invoice on order status change:", error);
  }
}
