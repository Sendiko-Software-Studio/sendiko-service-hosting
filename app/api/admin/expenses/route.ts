import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { requireAdmin } from "../../../../lib/auth";

const validCategories = new Set([
  "Electricity",
  "VPS",
  "Domain",
  "Internet",
  "Hardware",
  "Other",
]);

function parseExpenseBody(body: Record<string, unknown>, requireId: boolean) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const amount = Number(body.amount);
  const date =
    typeof body.date === "string" ? new Date(`${body.date}T00:00:00.000Z`) : new Date(NaN);
  const recurring = Boolean(body.recurring);
  const notes =
    typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null;

  if (
    (requireId && (!body.id || typeof body.id !== "string")) ||
    !title ||
    !validCategories.has(category) ||
    !Number.isInteger(amount) ||
    amount < 0 ||
    Number.isNaN(date.getTime())
  ) {
    return null;
  }

  return {
    ...(requireId ? { id: body.id as string } : {}),
    title,
    category,
    amount,
    date,
    recurring,
    notes,
  };
}

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const items = await prisma.expense.findMany({
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(items);
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const body = (await request.json()) as Record<string, unknown>;
  const data = parseExpenseBody(body, true);
  if (!data || !("id" in data)) {
    return NextResponse.json({ error: "Invalid expense details." }, { status: 400 });
  }
  const item = await prisma.expense.create({
    data: {
      id: data.id as string,
      title: data.title,
      category: data.category,
      amount: data.amount,
      date: data.date,
      recurring: data.recurring,
      notes: data.notes,
    },
  });
  return NextResponse.json(item, { status: 201 });
}
