"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dictionary, Locale } from "../../../lib/i18n";
import { LanguageSwitcher } from "../_components/language-switcher";

type CustomerData = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
};

type ProjectData = {
  id: string;
  name: string;
  project: string;
  status: string;
  contact: string;
  package?: {
    name: string;
    resource: string;
    monthlyPrice: number;
  } | null;
  billings?: Array<{
    id: string;
    amount: number;
    date: string;
    paymentMethod: string;
  }>;
};

type OrderData = {
  id: string;
  project: string;
  durationMonths: number;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  package?: {
    name: string;
    resource: string;
  } | null;
  invoice?: {
    id: string;
    invoiceNumber: string;
    shareToken: string;
    status: string;
  } | null;
};

type InvoiceSummary = {
  id: string;
  invoiceNumber: string;
  shareToken: string;
  status: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  projectName: string;
};

function formatIDR(amount: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

export function AccountClient({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { account, common } = dict;
  const router = useRouter();

  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    async function loadAccount() {
      try {
        const response = await fetch("/api/account");
        if (response.status === 401) {
          router.push(`/${lang}/account/login`);
          return;
        }
        if (!response.ok) {
          throw new Error("Unable to load account information.");
        }
        const data = await response.json();
        setCustomer(data.customer);
        setName(data.customer.name);
        setEmail(data.customer.email);
        setProjects(data.projects || []);
        setOrders(data.orders || []);
        setInvoices(data.invoices || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadAccount();
  }, [lang, router]);

  async function handleUpdateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setProfileLoading(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setProfileError(data.error || account.profileFailed);
        return;
      }

      setCustomer((prev) =>
        prev ? { ...prev, name: data.customer.name, email: data.customer.email } : null,
      );
      setProfileSuccess(account.profileUpdated);
      setTimeout(() => setProfileSuccess(""), 4000);
    } catch (error) {
      console.error(error);
      setProfileError(account.networkError);
    } finally {
      setProfileLoading(false);
    }
  }

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword.length < 6) {
      setPasswordError(account.passwordTooShort);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(account.passwordMismatch);
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setPasswordError(data.error || account.passwordFailed);
        return;
      }

      setPasswordSuccess(account.passwordUpdated);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(""), 4000);
    } catch (error) {
      console.error(error);
      setPasswordError(account.networkError);
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/account/logout", { method: "POST" });
    } catch (error) {
      console.error(error);
    } finally {
      router.push(`/${lang}/account/login`);
      router.refresh();
    }
  }

  if (loading) {
    return (
      <div className="app-shell" style={{ justifyContent: "center", alignItems: "center" }}>
        <p style={{ color: "var(--muted)" }}>{account.loading}</p>
      </div>
    );
  }

  const initials = customer?.name
    ? customer.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "CU";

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
              {common.home}
            </Link>
            <span className="topbar-avatar" aria-hidden="true">
              {initials}
            </span>
            <button onClick={handleLogout} className="topbar-signout" type="button">
              {common.signOut}
            </button>
          </div>
        </div>
      </header>

      <main className="account-main">
        <section className="account-header">
          <div>
            <h1>{customer?.name || account.fallbackTitle}</h1>
            <div className="account-meta tabular">
              <span>{customer?.email}</span>
              {customer?.createdAt && (
                <span>
                  {account.memberSince}
                  {new Date(customer.createdAt).toLocaleDateString(
                    lang === "id" ? "id-ID" : "en-US",
                    { year: "numeric", month: "short", day: "numeric" },
                  )}
                </span>
              )}
            </div>
          </div>

          <Link href={`/${lang}/order`} className="btn-primary btn-sm">
            {account.orderNewProject} <span aria-hidden="true">↗</span>
          </Link>
        </section>

        {/* Hosted Projects */}
        <section className="panel-sheet">
          <div className="panel-head">
            <div>
              <h2>{account.projectsTitle}</h2>
              <p>{account.projectsDesc}</p>
            </div>
          </div>

          {projects.length > 0 ? (
            <div className="ledger-list">
              {projects.map((proj) => (
                <div key={proj.id} className="ledger-row">
                  <div className="ledger-row-top">
                    <h3>{proj.project}</h3>
                    <span className={`status-cell ${proj.status.toLowerCase()}`}>
                      {proj.status}
                    </span>
                  </div>
                  <div className="ledger-row-meta tabular">
                    <span>
                      {account.clientLabel}
                      {proj.name}
                    </span>
                    {proj.package && (
                      <>
                        <span>
                          {account.packageLabel}
                          {proj.package.name}
                        </span>
                        <span>{proj.package.resource}</span>
                        <strong>
                          Rp {proj.package.monthlyPrice}K{account.perMonth}
                        </strong>
                      </>
                    )}
                  </div>
                  {proj.billings && proj.billings.length > 0 && (
                    <div className="ledger-row-meta tabular">
                      <span>
                        {account.latestPayment}
                        {formatIDR(proj.billings[0].amount)} ({proj.billings[0].paymentMethod}){" "}
                        {account.onDate}
                        {proj.billings[0].date.slice(0, 10)}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-block">
              <h3>{account.noProjectsTitle}</h3>
              <p>{account.noProjectsDesc}</p>
              <a
                className="btn-secondary btn-sm"
                href="https://wa.me/6285171119432?text=Halo%20Kak%20Sendiko%2C%20saya%20sudah%20buat%20akun%20customer%20dan%20ingin%20hosting%20project."
                target="_blank"
                rel="noopener noreferrer"
              >
                {account.askWhatsApp} <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </section>

        {/* Orders History */}
        <section className="panel-sheet">
          <div className="panel-head">
            <div>
              <h2>{account.ordersTitle}</h2>
              <p>{account.ordersDesc}</p>
            </div>
            <Link href={`/${lang}/order`} className="btn-secondary btn-sm">
              {account.placeNewOrder} ↗
            </Link>
          </div>

          {orders.length > 0 ? (
            <div className="ledger-list">
              {orders.map((ord) => (
                <div key={ord.id} className="ledger-row">
                  <div className="ledger-row-top">
                    <div>
                      <h3>{ord.project}</h3>
                      <span
                        className="tabular"
                        style={{ color: "var(--muted)", fontSize: "var(--text-sm)" }}
                      >
                        {account.orderIdLabel}
                        {ord.id}
                      </span>
                    </div>
                    <span className={`status-cell ${ord.status.toLowerCase()}`}>
                      {ord.status}
                    </span>
                  </div>
                  <div className="ledger-row-meta tabular">
                    {ord.package && (
                      <span>
                        {ord.package.name} ({ord.package.resource})
                      </span>
                    )}
                    <span>
                      {ord.durationMonths}{" "}
                      {ord.durationMonths === 1 ? common.monthSingular : common.monthPlural}
                    </span>
                    <span>{ord.paymentMethod}</span>
                    <strong>{formatIDR(ord.totalAmount)}</strong>
                  </div>
                  {ord.invoice && (
                    <div className="ledger-row-top" style={{ paddingTop: "6px" }}>
                      <span
                        className="tabular"
                        style={{ color: "var(--muted)", fontSize: "var(--text-sm)" }}
                      >
                        {ord.invoice.invoiceNumber} ({ord.invoice.status})
                      </span>
                      <Link
                        href={`/${lang}/invoice/${ord.invoice.id}?token=${ord.invoice.shareToken}`}
                        className="table-action-link"
                      >
                        {account.openInvoice}
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-block">
              <h3>{account.noOrdersTitle}</h3>
              <p>{account.noOrdersDesc}</p>
              <Link href={`/${lang}/order`} className="btn-secondary btn-sm">
                {account.orderNow} ↗
              </Link>
            </div>
          )}
        </section>

        {/* Invoices List */}
        <section className="panel-sheet">
          <div className="panel-head">
            <div>
              <h2>{account.invoicesTitle}</h2>
              <p>{account.invoicesDesc}</p>
            </div>
          </div>

          {invoices.length > 0 ? (
            <div className="ledger-list">
              {invoices.map((inv) => (
                <div key={inv.id} className="ledger-row">
                  <div className="ledger-row-top">
                    <div>
                      <h3 className="tabular">{inv.invoiceNumber}</h3>
                      <span style={{ color: "var(--muted)", fontSize: "var(--text-sm)" }}>
                        {inv.projectName}
                      </span>
                    </div>
                    <span className={`status-cell ${inv.status.toLowerCase()}`}>
                      {inv.status}
                    </span>
                  </div>
                  <div className="ledger-row-top">
                    <div className="ledger-row-meta tabular">
                      <span>
                        {account.issuedLabel}
                        {inv.issueDate.slice(0, 10)}
                      </span>
                      <span>
                        {account.dueLabel}
                        {inv.dueDate.slice(0, 10)}
                      </span>
                      <strong>{formatIDR(inv.totalAmount)}</strong>
                    </div>
                    <Link
                      href={`/${lang}/invoice/${inv.id}?token=${inv.shareToken}`}
                      className="table-action-link"
                    >
                      {account.openOrPrint}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-block">
              <h3>{account.noInvoicesTitle}</h3>
              <p>{account.noInvoicesDesc}</p>
            </div>
          )}
        </section>

        {/* Profile & Security Forms */}
        <section className="account-two-col">
          <div className="panel-sheet">
            <div className="panel-head">
              <div>
                <h2>{account.personalInfoTitle}</h2>
                <p>{account.personalInfoDesc}</p>
              </div>
            </div>

            {profileSuccess && (
              <p className="alert-ok" role="alert">
                {profileSuccess}
              </p>
            )}
            {profileError && (
              <p className="alert-error" role="alert">
                {profileError}
              </p>
            )}

            <form className="field-grid" onSubmit={handleUpdateProfile}>
              <label className="field-label">
                {account.fullNameLabel}
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={account.fullNamePlaceholder}
                />
              </label>

              <label className="field-label">
                {account.emailLabel}
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={account.emailPlaceholder}
                />
              </label>

              <div>
                <button className="btn-cobalt btn-sm" disabled={profileLoading} type="submit">
                  {profileLoading ? account.savingProfile : account.saveChanges}
                </button>
              </div>
            </form>
          </div>

          <div className="panel-sheet">
            <div className="panel-head">
              <div>
                <h2>{account.passwordTitle}</h2>
                <p>{account.passwordDesc}</p>
              </div>
            </div>

            {passwordSuccess && (
              <p className="alert-ok" role="alert">
                {passwordSuccess}
              </p>
            )}
            {passwordError && (
              <p className="alert-error" role="alert">
                {passwordError}
              </p>
            )}

            <form className="field-grid" onSubmit={handleUpdatePassword}>
              <label className="field-label">
                {account.currentPasswordLabel}
                <input
                  required
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={account.currentPasswordPlaceholder}
                />
              </label>

              <label className="field-label">
                {account.newPasswordLabel}
                <input
                  required
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={account.newPasswordPlaceholder}
                />
              </label>

              <label className="field-label">
                {account.confirmPasswordLabel}
                <input
                  required
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={account.confirmPasswordPlaceholder}
                />
              </label>

              <div>
                <button className="btn-cobalt btn-sm" disabled={passwordLoading} type="submit">
                  {passwordLoading ? account.updatingPassword : account.updatePassword}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
