"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { packageSeed, type PackageRecord } from "../../../lib/seed-data";
import type { Dictionary, Locale } from "../../../lib/i18n";
import { LanguageSwitcher } from "../_components/language-switcher";

type CustomerInfo = {
  id: string;
  name: string;
  email: string;
};

type OrderResult = {
  order: {
    id: string;
    name: string;
    email: string;
    project: string;
    durationMonths: number;
    totalAmount: number;
    paymentMethod: string;
    createdAt: string;
  };
  package: {
    name: string;
    resource: string;
    stack: string;
  };
  invoice?: {
    id: string;
    invoiceNumber: string;
    shareToken: string;
    status: string;
    dueDate: string;
  };
  paymentDetails: {
    method: string;
    bankName: string;
    bankCode: string;
    accountNumber: string;
    accountHolder: string;
    totalAmount: number;
  };
};

const allowedDurations = [1, 3, 6, 12] as const;

function formatIDR(amount: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

function OrderFormContent({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { order, common } = dict;
  const searchParams = useSearchParams();
  const initialPackageParam = searchParams.get("package");
  const initialMonthsParam = Number(searchParams.get("months"));

  const [packages, setPackages] = useState<PackageRecord[]>(packageSeed);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    initialPackageParam || packageSeed[0].id,
  );
  const [durationMonths, setDurationMonths] = useState<number>(
    allowedDurations.includes(initialMonthsParam as (typeof allowedDurations)[number])
      ? initialMonthsParam
      : 1,
  );

  const [customer, setCustomer] = useState<CustomerInfo | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [project, setProject] = useState("");
  const [notes, setNotes] = useState("");

  const [loadingAuth, setLoadingAuth] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completedOrder, setCompletedOrder] = useState<OrderResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch("/api/account");
        if (response.ok) {
          const data = await response.json();
          if (data.customer) {
            setCustomer(data.customer);
            setName(data.customer.name);
            setEmail(data.customer.email);
          }
        }
      } catch (err) {
        console.error("Auth check failed:", err);
      } finally {
        setLoadingAuth(false);
      }
    }

    async function loadPackages() {
      try {
        const response = await fetch("/api/packages");
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            setPackages(data);
          }
        }
      } catch (err) {
        console.error("Failed to load packages:", err);
      }
    }

    checkAuth();
    loadPackages();
  }, []);

  const selectedPackage = useMemo(() => {
    return packages.find((p) => p.id === selectedPackageId) || packages[0];
  }, [packages, selectedPackageId]);

  const setupFee = selectedPackage.setupPrice * 1000;
  const monthlyFee = selectedPackage.monthlyPrice * 1000 * durationMonths;
  const devopsFee = 25000;
  const totalAmount = setupFee + monthlyFee + devopsFee;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim()) {
      setError(order.validationName);
      return;
    }

    if (!email.trim()) {
      setError(order.validationEmail);
      return;
    }

    if (!project.trim()) {
      setError(order.validationProject);
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          project: project.trim(),
          packageId: selectedPackage.id,
          durationMonths,
          notes: notes.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || order.submitError);
        return;
      }

      setCompletedOrder(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      setError(order.networkError);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyAccount() {
    navigator.clipboard.writeText("102938495821");
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function getOrderWhatsAppUrl(orderResult: OrderResult) {
    const durationLabel =
      orderResult.order.durationMonths === 1
        ? order.monthCapitalized
        : order.monthsCapitalized;

    const text =
      lang === "id"
        ? `Halo Kak Sendiko, saya telah melakukan pemesanan hosting baru:
- Order ID: ${orderResult.order.id}
- Project: ${orderResult.order.project}
- Paket: ${orderResult.package.name} (${orderResult.package.resource})
- Durasi: ${orderResult.order.durationMonths} ${durationLabel}
- Total Transfer: ${formatIDR(orderResult.order.totalAmount)} (ke Bank Jago)

Mohon konfirmasi dan proses setup deploymentnya kak. Terima kasih!`
        : `Hi Sendiko, I just placed a new hosting order:
- Order ID: ${orderResult.order.id}
- Project: ${orderResult.order.project}
- Package: ${orderResult.package.name} (${orderResult.package.resource})
- Duration: ${orderResult.order.durationMonths} ${durationLabel}
- Total Transfer: ${formatIDR(orderResult.order.totalAmount)} (to Bank Jago)

Please confirm and proceed with deployment setup. Thank you!`;

    return `https://wa.me/6285171119432?text=${encodeURIComponent(text)}`;
  }

  return (
    <div className="app-shell paper-grid">
      <header className="app-topbar">
        <div className="app-topbar-inner">
          <Link className="brand brand-on-cobalt" href={`/${lang}`}>
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-mark-dot" />
            </span>
            <span>Sendiko Service Hosting</span>
          </Link>

          <div className="app-topbar-actions">
            <LanguageSwitcher lang={lang} ariaLabel={common.chooseLanguage} onCobalt />

            <Link href={`/${lang}`} className="topbar-link">
              {common.backToHome}
            </Link>

            {customer ? (
              <Link href={`/${lang}/account`} className="topbar-link">
                {customer.name} ↗
              </Link>
            ) : (
              <Link href={`/${lang}/account/login`} className="topbar-link">
                {common.signIn}
              </Link>
            )}
          </div>
        </div>
      </header>

      {completedOrder ? (
        <main className="order-container">
          <section className="order-success-sheet">
            <h1>{order.successTitle}</h1>
            <p className="section-lead">{order.successLead}</p>

            <div className="order-ref-line tabular">
              {order.orderIdLabel}
              {completedOrder.order.id}
            </div>

            <div className="bank-details-list tabular">
              <div className="bank-row">
                <span>{order.bankNameLabel}</span>
                <strong>
                  {completedOrder.paymentDetails.bankName} ({common.bankCodeLabel}:{" "}
                  {completedOrder.paymentDetails.bankCode})
                </strong>
              </div>
              <div className="bank-row">
                <span>{order.accountNumberLabel}</span>
                <strong>{completedOrder.paymentDetails.accountNumber}</strong>
              </div>
              <div className="bank-row">
                <span>{order.accountHolderLabel}</span>
                <strong>{completedOrder.paymentDetails.accountHolder}</strong>
              </div>
              <div className="bank-row" style={{ borderTop: "1px solid var(--line)", paddingTop: "10px" }}>
                <span>{order.totalTransferLabel}</span>
                <strong style={{ color: "var(--cobalt)" }}>
                  {formatIDR(completedOrder.order.totalAmount)}
                </strong>
              </div>
            </div>

            <div className="success-actions">
              <button type="button" className="btn-secondary" onClick={handleCopyAccount}>
                {copied ? order.copiedAccount : order.copyAccount}
              </button>

              {completedOrder.invoice && (
                <Link
                  href={`/${lang}/invoice/${completedOrder.invoice.id}?token=${completedOrder.invoice.shareToken}`}
                  className="btn-primary"
                >
                  {order.viewInvoicePrefix} ({completedOrder.invoice.invoiceNumber}){" "}
                  <span aria-hidden="true">↗</span>
                </Link>
              )}

              <a
                href={getOrderWhatsAppUrl(completedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-cobalt"
              >
                {order.confirmWhatsApp} <span aria-hidden="true">↗</span>
              </a>

              <Link
                href={customer ? `/${lang}/account` : `/${lang}`}
                className="inline-link"
                style={{ justifySelf: "center", marginTop: "6px" }}
              >
                {customer ? order.openDashboard : order.returnHome}
              </Link>
            </div>
          </section>
        </main>
      ) : (
        <main className="order-container">
          <div className="page-intro">
            <h1>{order.title}</h1>
            <p>{order.lead}</p>
          </div>

          <form onSubmit={handleSubmit} className="order-layout">
            <div className="order-sheet">
              {/* 1. Contact Info */}
              <div className="order-section">
                <h2 className="order-section-title">{order.step1Title}</h2>
                <p className="order-section-desc">
                  {customer ? order.step1DescSignedIn : order.step1DescGuest}
                </p>

                {customer && (
                  <div className="signed-in-banner">
                    <span>
                      {order.signedInAs}
                      <strong>{customer.name}</strong> ({customer.email})
                    </span>
                    <Link href={`/${lang}/account`} className="inline-link">
                      {order.manageProfile}
                    </Link>
                  </div>
                )}

                <div className="field-grid">
                  <label className="field-label">
                    {order.fullNameLabel}
                    <input
                      required
                      placeholder={order.fullNamePlaceholder}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={!!customer}
                    />
                  </label>

                  <label className="field-label">
                    {order.emailLabel}
                    <input
                      required
                      type="email"
                      placeholder="ahmad.fauzi@student.ac.id"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={!!customer}
                    />
                  </label>

                  {!customer && !loadingAuth && (
                    <p style={{ color: "var(--muted)", fontSize: "var(--text-sm)", margin: 0 }}>
                      {order.alreadyHaveAccount}
                      <Link href={`/${lang}/account/login`} className="inline-link">
                        {common.signIn}
                      </Link>
                      {order.connectOrderSuffix}
                    </p>
                  )}
                </div>
              </div>

              {/* 2. Project Details */}
              <div className="order-section">
                <h2 className="order-section-title">{order.step2Title}</h2>
                <p className="order-section-desc">{order.step2Desc}</p>

                <div className="field-grid">
                  <label className="field-label">
                    {order.projectNameLabel}
                    <input
                      required
                      placeholder={order.projectNamePlaceholder}
                      value={project}
                      onChange={(e) => setProject(e.target.value)}
                    />
                  </label>

                  <label className="field-label">
                    {order.notesLabel}
                    <input
                      placeholder="https://github.com/username/project-repo"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </label>
                </div>
              </div>

              {/* 3. Package Selection */}
              <div className="order-section">
                <h2 className="order-section-title">{order.step3Title}</h2>
                <p className="order-section-desc">{order.step3Desc}</p>

                <label className="field-label">
                  {order.packageLabel}
                  <select
                    value={selectedPackageId}
                    onChange={(e) => setSelectedPackageId(e.target.value)}
                  >
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} ({pkg.resource}) - Rp {pkg.monthlyPrice}K{order.perMonthShort}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="spec-summary-strip tabular">
                  <div>
                    <span>Stack</span>
                    <strong>{selectedPackage.stack}</strong>
                  </div>
                  <div>
                    <span>{order.capacityLabel}</span>
                    <strong>{selectedPackage.resource}</strong>
                  </div>
                  <div>
                    <span>{order.monthlyRateLabel}</span>
                    <strong>
                      Rp {selectedPackage.monthlyPrice}K {order.perMonthLong}
                    </strong>
                  </div>
                </div>
              </div>

              {/* 4. Duration Selection */}
              <div className="order-section">
                <h2 className="order-section-title">{order.step4Title}</h2>
                <p className="order-section-desc">{order.step4Desc}</p>

                <div
                  className="segmented duration-segmented tabular"
                  role="group"
                  aria-label={order.durationAriaLabel}
                >
                  {allowedDurations.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={durationMonths === m}
                      onClick={() => setDurationMonths(m)}
                    >
                      <span>
                        {m} {m === 1 ? order.monthCapitalized : order.monthsCapitalized}
                      </span>
                      <small>Rp {selectedPackage.monthlyPrice * m}K</small>
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Payment Method */}
              <div className="order-section">
                <h2 className="order-section-title">{order.step5Title}</h2>
                <p className="order-section-desc">{order.step5Desc}</p>

                <div className="bank-details-list tabular">
                  <div className="bank-row">
                    <span>{order.destinationBankLabel}</span>
                    <strong>Bank Jago ({common.bankCodeLabel}: 542)</strong>
                  </div>
                  <div className="bank-row">
                    <span>{order.accountNumberLabel}</span>
                    <strong>1029-3849-5821</strong>
                  </div>
                  <div className="bank-row">
                    <span>{order.accountHolderLabel}</span>
                    <strong>Muhammad Sendiko</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Cobalt Cost Breakdown */}
            <aside className="order-summary">
              <h2>{order.summaryTitle}</h2>
              <p className="order-summary-sub">{order.summarySub}</p>

              <div className="summary-rows tabular">
                <div className="summary-row">
                  <span>{order.summaryPackage}</span>
                  <strong>{selectedPackage.name}</strong>
                </div>
                <div className="summary-row">
                  <span>{order.summaryAllocation}</span>
                  <strong>{selectedPackage.resource}</strong>
                </div>
                <div className="summary-row">
                  <span>{order.summaryDuration}</span>
                  <strong>
                    {durationMonths}{" "}
                    {durationMonths === 1 ? common.monthSingular : common.monthPlural}
                  </strong>
                </div>
                <div className="summary-row">
                  <span>{order.summaryDockerSetup}</span>
                  <strong>{formatIDR(setupFee)}</strong>
                </div>
                <div className="summary-row">
                  <span>
                    {order.summaryHostingPrefix} ({durationMonths}{" "}
                    {durationMonths === 1 ? common.monthShort : common.monthShort})
                  </span>
                  <strong>{formatIDR(monthlyFee)}</strong>
                </div>
                <div className="summary-row">
                  <span>{order.summaryDevops}</span>
                  <strong>{formatIDR(devopsFee)}</strong>
                </div>
                <div className="summary-row total">
                  <span>{order.summaryTotalDue}</span>
                  <span>{formatIDR(totalAmount)}</span>
                </div>
              </div>

              {error && (
                <p className="alert-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary"
                style={{ width: "100%" }}
              >
                {submitting ? order.submittingButton : order.submitButton}{" "}
                <span aria-hidden="true">↗</span>
              </button>

              <p className="summary-note">{order.summaryNote}</p>
            </aside>
          </form>
        </main>
      )}
    </div>
  );
}

function OrderPageFallback({ message }: { message: string }) {
  return (
    <div className="app-shell" style={{ justifyContent: "center", alignItems: "center" }}>
      <p style={{ color: "var(--muted)" }}>{message}</p>
    </div>
  );
}

export function OrderClient({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <Suspense fallback={<OrderPageFallback message={dict.order.loadingFallback} />}>
      <OrderFormContent lang={lang} dict={dict} />
    </Suspense>
  );
}
