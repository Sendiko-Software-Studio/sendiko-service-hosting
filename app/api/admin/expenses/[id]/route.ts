import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { requireAdmin } from "../../../../../lib/auth";

type Params = { params: Promise<{ id: string }> };

const validCategories = new Set([
  "Electricity",
  "VPS",
  "Domain",
  "Internet",
  "Hardware",
  "Other",
]);

function parseExpenseUpdate(body: Record<string, unknown>) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const amount = Number(body.amount);
  const date =
    typeof body.date === "string" ? new Date(`${body.date}T00:00:00.000Z`) : new Date(NaN);
  const recurring = Boolean(body.recurring);
  const notes =
    typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null;

  if (
    !title ||
    !validCategories.has(category) ||
    !Number.isInteger(amount) ||
    amount < 0 ||
    Number.isNaN(date.getTime())
  ) {
    return null;
  }

  return { title, category, amount, date, recurring, notes };
}

export async function PATCH(request: Request, { params }: Params) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  const data = parseExpenseUpdate((await request.json()) as Record<string, unknown>);
  if (!data) {
    return NextResponse.json({ error: "Invalid expense details." }, { status: 400 });
  }
  const item = await prisma.expense.update({ where: { id }, data });
  return NextResponse.json(item);
}

export async function DELETE(_request: Request, { params }: Params) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  await prisma.expense.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
