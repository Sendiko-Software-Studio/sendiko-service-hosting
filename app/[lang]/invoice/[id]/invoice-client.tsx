"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import type { InvoiceRecord, PaymentMethodRecord } from "../../../../lib/seed-data";
import type { Dictionary, Locale } from "../../../../lib/i18n";
import { LanguageSwitcher } from "../../_components/language-switcher";

function formatIDR(amount: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

function formatDate(iso: string | null | undefined, lang: Locale) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function InvoiceContent({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { invoice: t, common } = dict;
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [paymentDetails, setPaymentDetails] = useState<PaymentMethodRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const url = token
          ? `/api/invoices/${params.id}?token=${encodeURIComponent(token)}`
          : `/api/invoices/${params.id}`;
        const res = await fetch(url);
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || "Unable to load invoice.");
        }
        const data = (await res.json()) as {
          invoice: InvoiceRecord;
          paymentMethodDetails: PaymentMethodRecord | null;
        };
        setInvoice(data.invoice);
        setPaymentDetails(data.paymentMethodDetails);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load invoice.");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) void load();
  }, [params.id, token]);

  if (loading) {
    return (
      <main className="invoice-page paper-grid">
        <div className="invoice-sheet">
          <p style={{ color: "var(--muted)", margin: 0 }}>{t.loading}</p>
        </div>
      </main>
    );
  }

  if (error || !invoice) {
    return (
      <main className="invoice-page paper-grid">
        <div className="invoice-sheet">
          <h1 style={{ fontSize: "var(--text-heading)", margin: "0 0 10px" }}>
            {t.unavailableTitle}
          </h1>
          <p style={{ color: "var(--muted)", marginBottom: "24px" }}>{error}</p>
          <Link href={`/${lang}`} className="btn-secondary btn-sm">
            {common.backToHome}
          </Link>
        </div>
      </main>
    );
  }

  const statusKey = invoice.status.toLowerCase();
  const waText = encodeURIComponent(
    lang === "id"
      ? `Halo Kak Sendiko, saya ingin konfirmasi pembayaran untuk Invoice ${invoice.invoiceNumber} (${invoice.projectName}) sebesar ${formatIDR(invoice.totalAmount)}.`
      : `Hi Sendiko, I would like to confirm payment for Invoice ${invoice.invoiceNumber} (${invoice.projectName}) of ${formatIDR(invoice.totalAmount)}.`,
  );

  return (
    <main className="invoice-page paper-grid">
      <div className="invoice-toolbar no-print">
        <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
          <Link href={`/${lang}/account`} className="btn-secondary btn-sm">
            {t.myAccountBack}
          </Link>
          <LanguageSwitcher lang={lang} ariaLabel={common.chooseLanguage} />
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {invoice.status !== "Paid" && invoice.status !== "Cancelled" && (
            <a
              href={`https://wa.me/6285171119432?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
            >
              {t.confirmWhatsApp}
            </a>
          )}
          <button type="button" className="btn-primary btn-sm" onClick={() => window.print()}>
            {t.printOrPdf}
          </button>
        </div>
      </div>

      <article className="invoice-sheet">
        <header className="invoice-header">
          <div>
            <div className="brand" style={{ marginBottom: "12px" }}>
              <span className="brand-mark" aria-hidden="true">
                <span className="brand-mark-dot" />
              </span>
              <span>Sendiko Service Hosting</span>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "var(--text-sm)", margin: 0 }}>
              {t.subtitle}
              <br />
              WhatsApp: +62 851-7111-9432
            </p>
          </div>

          <div style={{ textAlign: "right" }}>
            <span className={`status-cell ${statusKey}`}>{invoice.status}</span>
            <h1>{t.invoiceHeading}</h1>
            <div
              className="tabular"
              style={{ color: "var(--muted)", fontSize: "var(--text-sm)", fontWeight: 600 }}
            >
              {invoice.invoiceNumber}
            </div>
          </div>
        </header>

        <section className="invoice-meta tabular">
          <div className="invoice-meta-item">
            <span>{t.billedTo}</span>
            <strong>{invoice.customerName}</strong>
            <div style={{ fontSize: "var(--text-sm)", color: "var(--muted)" }}>
              {invoice.customerEmail}
            </div>
          </div>
          <div className="invoice-meta-item">
            <span>{t.projectLabel}</span>
            <strong>{invoice.projectName}</strong>
          </div>
          <div className="invoice-meta-item">
            <span>{t.issueDate}</span>
            <strong>{formatDate(invoice.issueDate, lang)}</strong>
          </div>
          <div className="invoice-meta-item">
            <span>{t.dueDate}</span>
            <strong>{formatDate(invoice.dueDate, lang)}</strong>
          </div>
        </section>

        <table className="invoice-table tabular">
          <thead>
            <tr>
              <th>{t.descriptionCol}</th>
              <th className="num">{t.qtyCol}</th>
              <th className="num">{t.unitPriceCol}</th>
              <th className="num">{t.totalCol}</th>
            </tr>
          </thead>
          <tbody>
            {(invoice.items ?? []).map((item) => (
              <tr key={item.id}>
                <td>{item.description}</td>
                <td className="num">{item.quantity}</td>
                <td className="num">{formatIDR(item.unitPrice)}</td>
                <td className="num">{formatIDR(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="invoice-totals tabular">
          <div className="invoice-totals-row">
            <span>{t.subtotal}</span>
            <span>{formatIDR(invoice.subtotal)}</span>
          </div>
          {invoice.discount > 0 && (
            <div className="invoice-totals-row">
              <span>{t.discount}</span>
              <span>-{formatIDR(invoice.discount)}</span>
            </div>
          )}
          <div className="invoice-totals-row grand">
            <span>{t.totalDue}</span>
            <span>{formatIDR(invoice.totalAmount)}</span>
          </div>
        </div>

        <section
          style={{
            marginTop: "32px",
            paddingTop: "24px",
            borderTop: "1px solid var(--line)",
            fontSize: "var(--text-sm)",
          }}
        >
          {invoice.status === "Paid" ? (
            <p className="alert-ok tabular" style={{ marginBottom: 0 }}>
              {t.paidOn}
              {formatDate(invoice.paidAt, lang)} ({invoice.paymentMethod})
            </p>
          ) : (
            <div>
              <h2 style={{ fontSize: "var(--text-body)", margin: "0 0 8px" }}>
                {t.paymentInstructions}
              </h2>
              <p style={{ color: "var(--muted)", margin: "0 0 6px" }}>
                {t.methodLabel}
                <strong style={{ color: "var(--ink)" }}>{invoice.paymentMethod}</strong>
              </p>
              {paymentDetails?.accountInfo ? (
                <p style={{ color: "var(--muted)", margin: 0 }}>{paymentDetails.accountInfo}</p>
              ) : (
                <p className="tabular" style={{ color: "var(--muted)", margin: 0 }}>
                  Bank Jago (Kode: 542), No. Rek 1029-3849-5821, a.n. Muhammad Sendiko
                </p>
              )}
            </div>
          )}

          {invoice.notes && (
            <div style={{ marginTop: "16px", color: "var(--muted)" }}>
              <strong style={{ color: "var(--ink)" }}>{t.notesLabel}</strong>
              {invoice.notes}
            </div>
          )}
        </section>
      </article>
    </main>
  );
}

export function InvoiceClient({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <Suspense fallback={null}>
      <InvoiceContent lang={lang} dict={dict} />
    </Suspense>
  );
}
