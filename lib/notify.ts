type NewOrderNotification = {
  order: {
    id: string;
    name: string;
    email: string;
    project: string;
    durationMonths: number;
    totalAmount: number;
    notes?: string | null;
  };
  package: {
    name: string;
    resource: string;
  };
  invoice: {
    invoiceNumber: string;
  };
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function formatIDR(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

/**
 * Sends a Telegram notification when a new order is created.
 * No-ops when TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is unset, and swallows
 * network/API errors so order creation never fails due to notifications.
 */
export async function notifyNewOrder(payload: NewOrderNotification): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return;

  const { order, package: pkg, invoice } = payload;
  const durationLabel = `${order.durationMonths} ${order.durationMonths === 1 ? "month" : "months"}`;
  const lines = [
    "<b>New Hosting Order</b>",
    "",
    `<b>Order ID:</b> <code>${escapeHtml(order.id)}</code>`,
    `<b>Invoice:</b> <code>${escapeHtml(invoice.invoiceNumber)}</code>`,
    `<b>Customer:</b> ${escapeHtml(order.name)} (${escapeHtml(order.email)})`,
    `<b>Project:</b> ${escapeHtml(order.project)}`,
    `<b>Package:</b> ${escapeHtml(pkg.name)} (${escapeHtml(pkg.resource)})`,
    `<b>Duration:</b> ${escapeHtml(durationLabel)}`,
    `<b>Total:</b> ${escapeHtml(formatIDR(order.totalAmount))}`,
  ];

  if (order.notes?.trim()) {
    lines.push(`<b>Notes:</b> ${escapeHtml(order.notes.trim())}`);
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(`Telegram notification failed (${response.status}):`, errorText);
    }
  } catch (error) {
    console.error("Telegram notification error:", error);
  }
}
