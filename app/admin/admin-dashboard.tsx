"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  adminSeed,
  clientSeed,
  packageSeed,
  paymentMethodSeed,
  type BillingRecord,
  type ClientRecord,
  type ExpenseCategory,
  type ExpenseRecord,
  type InvoiceRecord,
  type OrderRecord,
  type PackageRecord,
  type PaymentMethodRecord,
} from "../../lib/seed-data";

type Section =
  | "overview"
  | "packages"
  | "clients"
  | "billing"
  | "expenses"
  | "invoices"
  | "orders"
  | "payment-methods";
type OrderRow = OrderRecord & { package?: { name: string; resource: string } };
type PackageForm = Omit<PackageRecord, "id">;
type ClientForm = Omit<ClientRecord, "id">;
type BillingForm = Omit<BillingRecord, "id">;
type BillingRow = BillingRecord & { client?: { name: string } };
type ExpenseForm = {
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  recurring: boolean;
  notes: string;
};
type PaymentMethodForm = Omit<PaymentMethodRecord, "id">;
type InvoiceItemForm = { description: string; quantity: number; unitPrice: number };
type InvoiceForm = {
  clientId: string;
  customerName: string;
  customerEmail: string;
  projectName: string;
  paymentMethod: string;
  dueDate: string;
  discount: number;
  notes: string;
  items: InvoiceItemForm[];
};

const emptyPackage: PackageForm = {
  name: "",
  category: "API",
  stack: "",
  resource: "",
  setupPrice: 0,
  monthlyPrice: 0,
  active: true,
};
const emptyClient: ClientForm = {
  name: "",
  project: "",
  packageId: "",
  status: "Lead",
  contact: "",
};
const emptyBilling: BillingForm = {
  clientId: "",
  date: new Date().toISOString().slice(0, 10),
  amount: 0,
  paymentMethod: "Bank transfer",
};
const expenseCategories: ExpenseCategory[] = [
  "Electricity",
  "VPS",
  "Domain",
  "Internet",
  "Hardware",
  "Other",
];
const emptyExpense: ExpenseForm = {
  title: "",
  category: "Electricity",
  amount: 0,
  date: new Date().toISOString().slice(0, 10),
  recurring: false,
  notes: "",
};
const emptyPaymentMethod: PaymentMethodForm = {
  name: "",
  description: "",
  icon: "",
  accountInfo: "",
  active: true,
};
const emptyInvoice: InvoiceForm = {
  clientId: "",
  customerName: "",
  customerEmail: "",
  projectName: "",
  paymentMethod: "Bank Transfer - Bank Jago",
  dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  discount: 0,
  notes: "",
  items: [{ description: "Monthly Hosting Renewal", quantity: 1, unitPrice: 50000 }],
};

const sections: { id: Section; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "packages", label: "Packages" },
  { id: "clients", label: "Clients" },
  { id: "billing", label: "Billing" },
  { id: "expenses", label: "Expenses" },
  { id: "invoices", label: "Invoices" },
  { id: "orders", label: "Orders" },
  { id: "payment-methods", label: "Payment methods" },
];

function formatPrice(value: number) {
  return `Rp ${value}K`;
}
function formatAmount(value: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;
}
function makeId(prefix: string) {
  return `${prefix}-${Date.now()}`;
}

export default function AdminPage({ section }: { section: Section }) {
  const [packages, setPackages] = useState<PackageRecord[]>(packageSeed);
  const [clients, setClients] = useState<ClientRecord[]>(clientSeed);
  const [billings, setBillings] = useState<BillingRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodRecord[]>(paymentMethodSeed);
  const [packageForm, setPackageForm] = useState<PackageForm>(emptyPackage);
  const [clientForm, setClientForm] = useState<ClientForm>(emptyClient);
  const [billingForm, setBillingForm] = useState<BillingForm>(emptyBilling);
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(emptyExpense);
  const [invoiceForm, setInvoiceForm] = useState<InvoiceForm>(emptyInvoice);
  const [paymentMethodForm, setPaymentMethodForm] = useState<PaymentMethodForm>(emptyPaymentMethod);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [editingBillingId, setEditingBillingId] = useState<string | null>(null);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editingPaymentMethodId, setEditingPaymentMethodId] = useState<string | null>(null);
  const [packageSearch, setPackageSearch] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [expenseSearch, setExpenseSearch] = useState("");
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>("All");
  const [currentMonth, setCurrentMonth] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<string>("All");
  const [paymentMethodSearch, setPaymentMethodSearch] = useState("");
  const [notice, setNotice] = useState("");
  const router = useRouter();

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  }

  const loadData = useCallback(async () => {
    const [
      packageResponse,
      clientResponse,
      billingResponse,
      expenseResponse,
      orderResponse,
      invoiceResponse,
      paymentMethodResponse,
    ] = await Promise.all([
      fetch("/api/admin/packages"),
      fetch("/api/admin/clients"),
      fetch("/api/admin/billing"),
      fetch("/api/admin/expenses"),
      fetch("/api/admin/orders"),
      fetch("/api/admin/invoices"),
      fetch("/api/admin/payment-methods"),
    ]);
    if (
      [
        packageResponse,
        clientResponse,
        billingResponse,
        expenseResponse,
        orderResponse,
        invoiceResponse,
        paymentMethodResponse,
      ].some((response) => response.status === 401)
    ) {
      router.push("/admin/login");
      return;
    }
    if (
      !packageResponse.ok ||
      !clientResponse.ok ||
      !billingResponse.ok ||
      !expenseResponse.ok ||
      !orderResponse.ok ||
      !invoiceResponse.ok ||
      !paymentMethodResponse.ok
    ) {
      throw new Error("Unable to load admin data.");
    }
    setPackages((await packageResponse.json()) as PackageRecord[]);
    setClients((await clientResponse.json()) as ClientRecord[]);
    const billingData = (await billingResponse.json()) as BillingRow[];
    setBillings(billingData.map((item) => ({ ...item, date: item.date.slice(0, 10) })));
    const expenseData = (await expenseResponse.json()) as ExpenseRecord[];
    setExpenses(expenseData.map((item) => ({ ...item, date: item.date.slice(0, 10) })));
    setOrders((await orderResponse.json()) as OrderRow[]);
    setInvoices((await invoiceResponse.json()) as InvoiceRecord[]);
    setPaymentMethods((await paymentMethodResponse.json()) as PaymentMethodRecord[]);
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrentMonth(new Date().toISOString().slice(0, 7));
      void loadData().catch((error: unknown) => {
        console.error(error);
        showNotice("Database unavailable, showing local seed data.");
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const visiblePackages = useMemo(
    () =>
      packages.filter((item) =>
        `${item.name} ${item.resource} ${item.stack}`
          .toLowerCase()
          .includes(packageSearch.toLowerCase()),
      ),
    [packages, packageSearch],
  );

  const visibleClients = useMemo(
    () =>
      clients.filter((item) =>
        `${item.name} ${item.project} ${item.contact}`
          .toLowerCase()
          .includes(clientSearch.toLowerCase()),
      ),
    [clients, clientSearch],
  );

  const visibleBillings = useMemo(
    () =>
      billings.filter((item) =>
        `${item.client?.name ?? ""} ${item.paymentMethod} ${item.date}`
          .toLowerCase()
          .includes(clientSearch.toLowerCase()),
      ),
    [billings, clientSearch],
  );

  const visibleExpenses = useMemo(
    () =>
      expenses.filter((item) => {
        const matchesSearch = `${item.title} ${item.category} ${item.date} ${item.notes ?? ""}`
          .toLowerCase()
          .includes(expenseSearch.toLowerCase());
        const matchesCategory =
          expenseCategoryFilter === "All" || item.category === expenseCategoryFilter;
        return matchesSearch && matchesCategory;
      }),
    [expenses, expenseSearch, expenseCategoryFilter],
  );

  const expenseStats = useMemo(() => {
    let total = 0;
    let thisMonth = 0;
    let recurringTotal = 0;
    for (const item of expenses) {
      total += item.amount;
      if (currentMonth && item.date.startsWith(currentMonth)) {
        thisMonth += item.amount;
      }
      if (item.recurring) {
        recurringTotal += item.amount;
      }
    }
    return { total, thisMonth, recurringTotal };
  }, [expenses, currentMonth]);

  const visibleOrders = useMemo(
    () =>
      orders.filter((item) =>
        `${item.name} ${item.email} ${item.project} ${item.status}`
          .toLowerCase()
          .includes(orderSearch.toLowerCase()),
      ),
    [orders, orderSearch],
  );

  const visibleInvoices = useMemo(
    () =>
      invoices.filter((item) => {
        const matchesSearch =
          `${item.invoiceNumber} ${item.customerName} ${item.customerEmail} ${item.projectName}`
            .toLowerCase()
            .includes(invoiceSearch.toLowerCase());
        const matchesStatus =
          invoiceStatusFilter === "All" || item.status === invoiceStatusFilter;
        return matchesSearch && matchesStatus;
      }),
    [invoices, invoiceSearch, invoiceStatusFilter],
  );

  const visiblePaymentMethods = useMemo(
    () =>
      paymentMethods.filter((item) =>
        `${item.name} ${item.description}`
          .toLowerCase()
          .includes(paymentMethodSearch.toLowerCase()),
      ),
    [paymentMethods, paymentMethodSearch],
  );

  async function savePackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!packageForm.name || !packageForm.resource || !packageForm.stack) return;
    try {
      const id = editingPackageId ?? makeId("package");
      const response = await fetch(
        editingPackageId ? `/api/admin/packages/${id}` : "/api/admin/packages",
        {
          method: editingPackageId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...packageForm, id }),
        },
      );
      if (!response.ok) throw new Error("Unable to save package.");
      const saved = (await response.json()) as PackageRecord;
      setPackages((current) =>
        editingPackageId
          ? current.map((item) => (item.id === id ? saved : item))
          : [...current, saved],
      );
      showNotice(editingPackageId ? "Package updated" : "Package added");
    } catch (error) {
      console.error(error);
      showNotice("Unable to save package");
    }
    setPackageForm(emptyPackage);
    setEditingPackageId(null);
  }

  async function saveClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clientForm.name || !clientForm.project || !clientForm.contact) return;
    try {
      const id = editingClientId ?? makeId("client");
      const response = await fetch(
        editingClientId ? `/api/admin/clients/${id}` : "/api/admin/clients",
        {
          method: editingClientId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...clientForm, id }),
        },
      );
      if (!response.ok) throw new Error("Unable to save client.");
      const saved = (await response.json()) as ClientRecord;
      setClients((current) =>
        editingClientId
          ? current.map((item) => (item.id === id ? saved : item))
          : [...current, saved],
      );
      showNotice(editingClientId ? "Client updated" : "Client added");
    } catch (error) {
      console.error(error);
      showNotice("Unable to save client");
    }
    setClientForm(emptyClient);
    setEditingClientId(null);
  }

  function editPackage(item: PackageRecord) {
    setEditingPackageId(item.id);
    setPackageForm(item);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editClient(item: ClientRecord) {
    setEditingClientId(item.id);
    setClientForm(item);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removePackage(id: string) {
    if (!window.confirm("Remove this package?")) return;
    const response = await fetch(`/api/admin/packages/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showNotice("Unable to remove package");
      return;
    }
    setPackages((current) => current.filter((item) => item.id !== id));
    showNotice("Package removed");
  }

  async function removeClient(id: string) {
    if (!window.confirm("Remove this client?")) return;
    const response = await fetch(`/api/admin/clients/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showNotice("Unable to remove client");
      return;
    }
    setClients((current) => current.filter((item) => item.id !== id));
    showNotice("Client removed");
  }

  async function saveBilling(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!billingForm.clientId || !billingForm.date || billingForm.amount < 0) return;
    try {
      const id = editingBillingId ?? makeId("billing");
      const response = await fetch(
        editingBillingId ? `/api/admin/billing/${id}` : "/api/admin/billing",
        {
          method: editingBillingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...billingForm, id }),
        },
      );
      if (!response.ok) throw new Error("Unable to save billing record.");
      const saved = (await response.json()) as BillingRecord;
      const row = {
        ...saved,
        date: saved.date.slice(0, 10),
        client: {
          name:
            clients.find((item) => item.id === saved.clientId)?.name ?? "Unknown client",
        },
      };
      setBillings((current) =>
        editingBillingId
          ? current.map((item) => (item.id === id ? row : item))
          : [row, ...current],
      );
      showNotice(editingBillingId ? "Billing record updated" : "Billing record added");
    } catch (error) {
      console.error(error);
      showNotice("Unable to save billing record");
    }
    setBillingForm(emptyBilling);
    setEditingBillingId(null);
  }

  function editBilling(item: BillingRow) {
    setEditingBillingId(item.id);
    setBillingForm({
      clientId: item.clientId,
      date: item.date,
      amount: item.amount,
      paymentMethod: item.paymentMethod,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeBilling(id: string) {
    if (!window.confirm("Remove this billing record?")) return;
    const response = await fetch(`/api/admin/billing/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showNotice("Unable to remove billing record");
      return;
    }
    setBillings((current) => current.filter((item) => item.id !== id));
    showNotice("Billing record removed");
  }

  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!expenseForm.title.trim() || !expenseForm.date || expenseForm.amount < 0) return;
    try {
      const id = editingExpenseId ?? makeId("exp");
      const response = await fetch(
        editingExpenseId ? `/api/admin/expenses/${id}` : "/api/admin/expenses",
        {
          method: editingExpenseId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...expenseForm, id }),
        },
      );
      if (!response.ok) throw new Error("Unable to save expense.");
      const saved = (await response.json()) as ExpenseRecord;
      const row: ExpenseRecord = { ...saved, date: saved.date.slice(0, 10) };
      setExpenses((current) =>
        editingExpenseId
          ? current.map((item) => (item.id === id ? row : item))
          : [row, ...current],
      );
      showNotice(editingExpenseId ? "Expense updated" : "Expense added");
    } catch (error) {
      console.error(error);
      showNotice("Unable to save expense");
    }
    setExpenseForm(emptyExpense);
    setEditingExpenseId(null);
  }

  function editExpense(item: ExpenseRecord) {
    setEditingExpenseId(item.id);
    setExpenseForm({
      title: item.title,
      category: item.category,
      amount: item.amount,
      date: item.date,
      recurring: item.recurring,
      notes: item.notes ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeExpense(id: string) {
    if (!window.confirm("Remove this expense?")) return;
    const response = await fetch(`/api/admin/expenses/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showNotice("Unable to remove expense");
      return;
    }
    setExpenses((current) => current.filter((item) => item.id !== id));
    showNotice("Expense removed");
  }

  async function updateOrderStatus(id: string, status: OrderRecord["status"]) {
    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error("Unable to update order status.");
      setOrders((current) =>
        current.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      showNotice(`Order marked as ${status}`);
    } catch (error) {
      console.error(error);
      showNotice("Unable to update order status");
    }
  }

  async function removeOrder(id: string) {
    if (!window.confirm("Remove this order?")) return;
    const response = await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showNotice("Unable to remove order");
      return;
    }
    setOrders((current) => current.filter((item) => item.id !== id));
    showNotice("Order removed");
  }

  function handleSelectInvoiceClient(clientId: string) {
    const found = clients.find((c) => c.id === clientId);
    if (!found) {
      setInvoiceForm((prev) => ({ ...prev, clientId }));
      return;
    }
    const pkg = packages.find((p) => p.id === found.packageId);
    setInvoiceForm((prev) => ({
      ...prev,
      clientId,
      customerName: found.name,
      customerEmail: found.contact.includes("@") ? found.contact : prev.customerEmail,
      projectName: found.project,
      items: pkg
        ? [
            {
              description: `Monthly Hosting: ${pkg.name} (${pkg.resource})`,
              quantity: 1,
              unitPrice: pkg.monthlyPrice * 1000,
            },
          ]
        : prev.items,
    }));
  }

  async function saveInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invoiceForm.customerName || !invoiceForm.customerEmail || !invoiceForm.projectName)
      return;
    try {
      const response = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invoiceForm),
      });
      if (!response.ok) throw new Error("Unable to create invoice.");
      const created = (await response.json()) as InvoiceRecord;
      setInvoices((current) => [created, ...current]);
      setInvoiceForm(emptyInvoice);
      showNotice(`Invoice ${created.invoiceNumber} created`);
    } catch (error) {
      console.error(error);
      showNotice("Unable to create invoice");
    }
  }

  async function updateInvoiceStatus(id: string, status: InvoiceRecord["status"]) {
    try {
      const response = await fetch(`/api/admin/invoices/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error("Unable to update invoice.");
      const updated = (await response.json()) as InvoiceRecord;
      setInvoices((current) => current.map((item) => (item.id === id ? updated : item)));
      if (status === "Paid") void loadData();
      showNotice(`Invoice marked as ${status}`);
    } catch (error) {
      console.error(error);
      showNotice("Unable to update invoice");
    }
  }

  async function removeInvoice(id: string) {
    if (!window.confirm("Remove this invoice?")) return;
    const response = await fetch(`/api/admin/invoices/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showNotice("Unable to remove invoice");
      return;
    }
    setInvoices((current) => current.filter((item) => item.id !== id));
    showNotice("Invoice removed");
  }

  function copyInvoiceLink(inv: InvoiceRecord) {
    const url = `${window.location.origin}/invoice/${inv.id}?token=${inv.shareToken}`;
    void navigator.clipboard.writeText(url);
    showNotice(`Copied link for ${inv.invoiceNumber}`);
  }

  async function savePaymentMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paymentMethodForm.name.trim() || !paymentMethodForm.description.trim()) return;
    try {
      const id = editingPaymentMethodId ?? makeId("pm");
      const response = await fetch(
        editingPaymentMethodId
          ? `/api/admin/payment-methods/${id}`
          : "/api/admin/payment-methods",
        {
          method: editingPaymentMethodId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...paymentMethodForm, id }),
        },
      );
      if (!response.ok) throw new Error("Unable to save payment method.");
      const saved = (await response.json()) as PaymentMethodRecord;
      setPaymentMethods((current) =>
        editingPaymentMethodId
          ? current.map((item) => (item.id === id ? saved : item))
          : [...current, saved],
      );
      showNotice(
        editingPaymentMethodId ? "Payment method updated" : "Payment method added",
      );
    } catch (error) {
      console.error(error);
      showNotice("Unable to save payment method");
    }
    setPaymentMethodForm(emptyPaymentMethod);
    setEditingPaymentMethodId(null);
  }

  function editPaymentMethod(item: PaymentMethodRecord) {
    setEditingPaymentMethodId(item.id);
    setPaymentMethodForm({
      name: item.name,
      description: item.description,
      icon: item.icon ?? "",
      accountInfo: item.accountInfo ?? "",
      active: item.active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function togglePaymentMethod(item: PaymentMethodRecord) {
    try {
      const response = await fetch(`/api/admin/payment-methods/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...item, active: !item.active }),
      });
      if (!response.ok) throw new Error("Unable to update payment method.");
      setPaymentMethods((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, active: !entry.active } : entry,
        ),
      );
      showNotice(`${item.name} ${item.active ? "deactivated" : "activated"}`);
    } catch (error) {
      console.error(error);
      showNotice("Unable to update payment method");
    }
  }

  async function removePaymentMethod(id: string) {
    if (!window.confirm("Remove this payment method?")) return;
    const response = await fetch(`/api/admin/payment-methods/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      showNotice("Unable to remove payment method");
      return;
    }
    setPaymentMethods((current) => current.filter((item) => item.id !== id));
    showNotice("Payment method removed");
  }

  const pageTitle =
    section === "overview"
      ? "Workspace overview"
      : section === "payment-methods"
        ? "Payment methods"
        : section.charAt(0).toUpperCase() + section.slice(1);

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand brand-on-cobalt" href="/" aria-label="Back to Sendiko home">
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-mark-dot" />
          </span>
          <span>Sendiko Admin</span>
        </Link>

        <div className="admin-user">
          <span className="topbar-avatar" aria-hidden="true">
            S
          </span>
          <div>
            <strong>{adminSeed.name}</strong>
            <small>{adminSeed.email}</small>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {sections.map((item) => (
            <Link
              key={item.id}
              className={section === item.id ? "active" : ""}
              href={`/admin/${item.id}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button type="button" onClick={() => void loadData()}>
            Refresh data
          </button>
          <button
            type="button"
            onClick={() => {
              void fetch("/api/admin/logout", { method: "POST" }).then(() =>
                router.push("/admin/login"),
              );
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <section className="admin-content paper-grid">
        <header className="admin-header">
          <h1>{pageTitle}</h1>
          <Link className="inline-link" href="/">
            View public site ↗
          </Link>
        </header>

        {notice && (
          <div className="alert-ok" role="status" style={{ marginTop: "20px", marginBottom: 0 }}>
            {notice}
          </div>
        )}

        {section === "overview" && (
          <div className="admin-overview">
            <div className="admin-stat-grid tabular">
              <div className="admin-stat">
                <span>Active packages</span>
                <strong>{packages.filter((item) => item.active).length}</strong>
                <small>Across {new Set(packages.map((item) => item.name)).size} services</small>
              </div>
              <div className="admin-stat">
                <span>Entry monthly rate</span>
                <strong>Rp 50K</strong>
                <small>Base student tier</small>
              </div>
              <div className="admin-stat">
                <span>Clients</span>
                <strong>{clients.length}</strong>
                <small>{clients.length ? "Managed records" : "Ready for first client"}</small>
              </div>
              <div className="admin-stat">
                <span>Pending orders</span>
                <strong>{orders.filter((item) => item.status === "Pending").length}</strong>
                <small>{orders.length ? `${orders.length} total orders` : "No orders yet"}</small>
              </div>
              <div className="admin-stat">
                <span>Unpaid invoices</span>
                <strong>
                  {invoices.filter((item) => item.status === "Unpaid" || item.status === "Overdue").length}
                </strong>
                <small>
                  {formatAmount(
                    invoices
                      .filter((item) => item.status === "Unpaid" || item.status === "Overdue")
                      .reduce((sum, i) => sum + i.totalAmount, 0),
                  )}{" "}
                  due
                </small>
              </div>
              <div className="admin-stat">
                <span>Expenses (this month)</span>
                <strong>{formatAmount(expenseStats.thisMonth)}</strong>
                <small>{formatAmount(expenseStats.total)} total recorded</small>
              </div>
            </div>

            <div className="admin-quick-panel">
              <div>
                <h2>Keep the catalog current</h2>
                <p>
                  Packages here drive the public checkout catalog. Add client records once an order is confirmed to track deployments and renewals in one place.
                </p>
              </div>
              <div className="admin-quick-actions">
                <Link className="btn-primary btn-sm" href="/admin/packages">
                  Manage packages ↗
                </Link>
                <Link className="btn-secondary btn-sm" href="/admin/clients">
                  Add a client
                </Link>
              </div>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Catalog mix</h2>
                  <p>Active tiers available per hosting stack.</p>
                </div>
                <Link className="inline-link" href="/admin/packages">
                  See all packages
                </Link>
              </div>
              <div className="snapshot-list tabular">
                {["JavaScript API", "Laravel API", "JavaScript Website", "Laravel Website"].map(
                  (name) => {
                    const count = packages.filter(
                      (item) => item.name === name && item.active,
                    ).length;
                    return (
                      <div key={name}>
                        <span>{name}</span>
                        <b>{count} tiers</b>
                        <span className="snapshot-bar">
                          <b style={{ width: `${Math.min(100, count * 33)}%` }} />
                        </span>
                      </div>
                    );
                  },
                )}
              </div>
            </div>
          </div>
        )}

        {section === "packages" && (
          <div className="admin-management">
            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>{editingPackageId ? "Update pricing tier" : "Add pricing tier"}</h2>
                </div>
              </div>
              <form className="field-grid" onSubmit={savePackage}>
                <label className="field-label">
                  Service name
                  <input
                    value={packageForm.name}
                    onChange={(event) =>
                      setPackageForm({ ...packageForm, name: event.target.value })
                    }
                    placeholder="JavaScript API"
                  />
                </label>
                <label className="field-label">
                  Category
                  <select
                    value={packageForm.category}
                    onChange={(event) =>
                      setPackageForm({
                        ...packageForm,
                        category: event.target.value as PackageForm["category"],
                      })
                    }
                  >
                    <option>API</option>
                    <option>Website</option>
                  </select>
                </label>
                <label className="field-label">
                  Stack
                  <input
                    value={packageForm.stack}
                    onChange={(event) =>
                      setPackageForm({ ...packageForm, stack: event.target.value })
                    }
                    placeholder="Node.js / Next.js"
                  />
                </label>
                <label className="field-label">
                  Resource tier
                  <input
                    value={packageForm.resource}
                    onChange={(event) =>
                      setPackageForm({ ...packageForm, resource: event.target.value })
                    }
                    placeholder="512MB RAM / 1GB storage"
                  />
                </label>
                <label className="field-label">
                  Setup price (K)
                  <input
                    type="number"
                    min="0"
                    value={packageForm.setupPrice}
                    onChange={(event) =>
                      setPackageForm({ ...packageForm, setupPrice: Number(event.target.value) })
                    }
                  />
                </label>
                <label className="field-label">
                  Monthly price (K)
                  <input
                    type="number"
                    min="0"
                    value={packageForm.monthlyPrice}
                    onChange={(event) =>
                      setPackageForm({
                        ...packageForm,
                        monthlyPrice: Number(event.target.value),
                      })
                    }
                  />
                </label>
                <label className="field-checkbox">
                  <input
                    type="checkbox"
                    checked={packageForm.active}
                    onChange={(event) =>
                      setPackageForm({ ...packageForm, active: event.target.checked })
                    }
                  />
                  Visible on public site
                </label>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button className="btn-primary btn-sm" type="submit">
                    {editingPackageId ? "Save changes" : "Add package"}
                  </button>
                  {editingPackageId && (
                    <button
                      className="btn-secondary btn-sm"
                      type="button"
                      onClick={() => {
                        setEditingPackageId(null);
                        setPackageForm(emptyPackage);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>All packages ({packages.length})</h2>
                </div>
                <input
                  className="search-input"
                  value={packageSearch}
                  onChange={(event) => setPackageSearch(event.target.value)}
                  placeholder="Search packages..."
                />
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table tabular">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Resource</th>
                      <th>Setup</th>
                      <th>Monthly</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePackages.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.stack}</small>
                        </td>
                        <td>{item.resource}</td>
                        <td>{formatPrice(item.setupPrice)}</td>
                        <td className="admin-price">{formatPrice(item.monthlyPrice)}</td>
                        <td>
                          <span className={`status-cell ${item.active ? "active" : "paused"}`}>
                            {item.active ? "Active" : "Hidden"}
                          </span>
                        </td>
                        <td className="admin-row-actions">
                          <button type="button" onClick={() => editPackage(item)}>
                            Edit
                          </button>
                          <button type="button" onClick={() => removePackage(item.id)}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {section === "clients" && (
          <div className="admin-management">
            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>{editingClientId ? "Update client" : "Add client"}</h2>
                </div>
              </div>
              <form className="field-grid" onSubmit={saveClient}>
                <label className="field-label">
                  Client name
                  <input
                    value={clientForm.name}
                    onChange={(event) =>
                      setClientForm({ ...clientForm, name: event.target.value })
                    }
                    placeholder="Student or team name"
                  />
                </label>
                <label className="field-label">
                  Project
                  <input
                    value={clientForm.project}
                    onChange={(event) =>
                      setClientForm({ ...clientForm, project: event.target.value })
                    }
                    placeholder="Project name"
                  />
                </label>
                <label className="field-label">
                  Package
                  <select
                    value={clientForm.packageId}
                    onChange={(event) =>
                      setClientForm({ ...clientForm, packageId: event.target.value })
                    }
                  >
                    <option value="">Select a package</option>
                    {packages.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.resource})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  Contact
                  <input
                    value={clientForm.contact}
                    onChange={(event) =>
                      setClientForm({ ...clientForm, contact: event.target.value })
                    }
                    placeholder="WhatsApp or email"
                  />
                </label>
                <label className="field-label">
                  Status
                  <select
                    value={clientForm.status}
                    onChange={(event) =>
                      setClientForm({
                        ...clientForm,
                        status: event.target.value as ClientForm["status"],
                      })
                    }
                  >
                    <option>Lead</option>
                    <option>Active</option>
                    <option>Paused</option>
                  </select>
                </label>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button className="btn-primary btn-sm" type="submit">
                    {editingClientId ? "Save changes" : "Add client"}
                  </button>
                  {editingClientId && (
                    <button
                      className="btn-secondary btn-sm"
                      type="button"
                      onClick={() => {
                        setEditingClientId(null);
                        setClientForm(emptyClient);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Project clients ({clients.length})</h2>
                </div>
                <input
                  className="search-input"
                  value={clientSearch}
                  onChange={(event) => setClientSearch(event.target.value)}
                  placeholder="Search clients..."
                />
              </div>
              {visibleClients.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table tabular">
                    <thead>
                      <tr>
                        <th>Client</th>
                        <th>Project</th>
                        <th>Package</th>
                        <th>Contact</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {visibleClients.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.name}</strong>
                          </td>
                          <td>{item.project}</td>
                          <td>
                            {packages.find((pkg) => pkg.id === item.packageId)?.name ??
                              "Unassigned"}
                          </td>
                          <td>{item.contact}</td>
                          <td>
                            <span className={`status-cell ${item.status.toLowerCase()}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => editClient(item)}>
                              Edit
                            </button>
                            <button type="button" onClick={() => removeClient(item.id)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-block">
                  <h3>No client records yet</h3>
                  <p>Add a client once a student confirms their hosting order.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {section === "billing" && (
          <div className="admin-management">
            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>{editingBillingId ? "Update payment" : "Record payment"}</h2>
                </div>
              </div>
              <form className="field-grid" onSubmit={saveBilling}>
                <label className="field-label">
                  Client
                  <select
                    value={billingForm.clientId}
                    onChange={(event) =>
                      setBillingForm({ ...billingForm, clientId: event.target.value })
                    }
                  >
                    <option value="">Select a client</option>
                    {clients.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  Date
                  <input
                    type="date"
                    value={billingForm.date}
                    onChange={(event) =>
                      setBillingForm({ ...billingForm, date: event.target.value })
                    }
                  />
                </label>
                <label className="field-label">
                  Amount (Rp)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={billingForm.amount}
                    onChange={(event) =>
                      setBillingForm({ ...billingForm, amount: Number(event.target.value) })
                    }
                  />
                </label>
                <label className="field-label">
                  Payment method
                  <select
                    value={billingForm.paymentMethod}
                    onChange={(event) =>
                      setBillingForm({ ...billingForm, paymentMethod: event.target.value })
                    }
                  >
                    {paymentMethods
                      .filter((method) => method.active)
                      .map((method) => (
                        <option key={method.id} value={method.name}>
                          {method.name}
                        </option>
                      ))}
                    {!paymentMethods.some(
                      (method) => method.active && method.name === billingForm.paymentMethod,
                    ) && (
                      <option value={billingForm.paymentMethod}>
                        {billingForm.paymentMethod}
                      </option>
                    )}
                  </select>
                </label>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button className="btn-primary btn-sm" type="submit">
                    {editingBillingId ? "Save changes" : "Add payment"}
                  </button>
                  {editingBillingId && (
                    <button
                      className="btn-secondary btn-sm"
                      type="button"
                      onClick={() => {
                        setEditingBillingId(null);
                        setBillingForm(emptyBilling);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Payment history ({billings.length})</h2>
                </div>
                <input
                  className="search-input"
                  value={clientSearch}
                  onChange={(event) => setClientSearch(event.target.value)}
                  placeholder="Search billing..."
                />
              </div>
              {visibleBillings.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table tabular">
                    <thead>
                      <tr>
                        <th>Client</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Payment method</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {visibleBillings.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.client?.name ?? "Unknown client"}</strong>
                          </td>
                          <td>{item.date}</td>
                          <td className="admin-price">{formatAmount(item.amount)}</td>
                          <td>{item.paymentMethod}</td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => editBilling(item)}>
                              Edit
                            </button>
                            <button type="button" onClick={() => removeBilling(item.id)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-block">
                  <h3>No billing records yet</h3>
                  <p>Record a payment after adding a client.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {section === "invoices" && (
          <div className="admin-management">
            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Create invoice</h2>
                </div>
              </div>
              <form className="field-grid" onSubmit={saveInvoice}>
                <label className="field-label">
                  Client (optional auto-fill)
                  <select
                    value={invoiceForm.clientId}
                    onChange={(event) => handleSelectInvoiceClient(event.target.value)}
                  >
                    <option value="">Custom recipient</option>
                    {clients.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.project})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  Customer name
                  <input
                    required
                    value={invoiceForm.customerName}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, customerName: event.target.value })
                    }
                    placeholder="Ahmad Fauzi"
                  />
                </label>
                <label className="field-label">
                  Customer email
                  <input
                    required
                    type="email"
                    value={invoiceForm.customerEmail}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, customerEmail: event.target.value })
                    }
                    placeholder="ahmad@student.ac.id"
                  />
                </label>
                <label className="field-label">
                  Project name
                  <input
                    required
                    value={invoiceForm.projectName}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, projectName: event.target.value })
                    }
                    placeholder="Library System"
                  />
                </label>
                <label className="field-label">
                  Due date
                  <input
                    required
                    type="date"
                    value={invoiceForm.dueDate}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, dueDate: event.target.value })
                    }
                  />
                </label>
                <label className="field-label">
                  Payment method
                  <select
                    value={invoiceForm.paymentMethod}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, paymentMethod: event.target.value })
                    }
                  >
                    {paymentMethods
                      .filter((method) => method.active)
                      .map((method) => (
                        <option key={method.id} value={method.name}>
                          {method.name}
                        </option>
                      ))}
                  </select>
                </label>

                <div className="field-grid" style={{ gap: "10px" }}>
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 600 }}>Line items</span>
                  {invoiceForm.items.map((item, idx) => (
                    <div key={idx} className="invoice-line-item">
                      <input
                        className="status-select"
                        required
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) =>
                          setInvoiceForm((prev) => ({
                            ...prev,
                            items: prev.items.map((entry, i) =>
                              i === idx ? { ...entry, description: e.target.value } : entry,
                            ),
                          }))
                        }
                      />
                      <div className="invoice-line-item-nums">
                        <input
                          className="status-select"
                          required
                          type="number"
                          min="1"
                          placeholder="Qty"
                          aria-label="Quantity"
                          value={item.quantity}
                          onChange={(e) =>
                            setInvoiceForm((prev) => ({
                              ...prev,
                              items: prev.items.map((entry, i) =>
                                i === idx ? { ...entry, quantity: Number(e.target.value) } : entry,
                              ),
                            }))
                          }
                        />
                        <input
                          className="status-select"
                          required
                          type="number"
                          min="0"
                          placeholder="Unit price (Rp)"
                          aria-label="Unit price"
                          value={item.unitPrice}
                          onChange={(e) =>
                            setInvoiceForm((prev) => ({
                              ...prev,
                              items: prev.items.map((entry, i) =>
                                i === idx ? { ...entry, unitPrice: Number(e.target.value) } : entry,
                              ),
                            }))
                          }
                        />
                        {invoiceForm.items.length > 1 && (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            aria-label="Remove item"
                            onClick={() =>
                              setInvoiceForm((prev) => ({
                                ...prev,
                                items: prev.items.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  <div>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() =>
                        setInvoiceForm((prev) => ({
                          ...prev,
                          items: [...prev.items, { description: "", quantity: 1, unitPrice: 0 }],
                        }))
                      }
                    >
                      Add item
                    </button>
                  </div>
                </div>

                <label className="field-label">
                  Discount (Rp)
                  <input
                    type="number"
                    min="0"
                    value={invoiceForm.discount}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, discount: Number(event.target.value) })
                    }
                  />
                </label>
                <label className="field-label">
                  Notes
                  <input
                    value={invoiceForm.notes}
                    onChange={(event) =>
                      setInvoiceForm({ ...invoiceForm, notes: event.target.value })
                    }
                    placeholder="Optional notes"
                  />
                </label>
                <div>
                  <button className="btn-primary btn-sm" type="submit">
                    Create invoice
                  </button>
                </div>
              </form>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Invoice queue ({invoices.length})</h2>
                </div>
                <div className="panel-head-controls">
                  <select
                    className="status-select"
                    value={invoiceStatusFilter}
                    onChange={(e) => setInvoiceStatusFilter(e.target.value)}
                  >
                    <option value="All">All statuses</option>
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  <input
                    className="search-input"
                    value={invoiceSearch}
                    onChange={(event) => setInvoiceSearch(event.target.value)}
                    placeholder="Search invoices..."
                  />
                </div>
              </div>
              {visibleInvoices.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table tabular">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Customer</th>
                        <th>Due</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {visibleInvoices.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.invoiceNumber}</strong>
                            <small>{item.projectName}</small>
                          </td>
                          <td>
                            <strong>{item.customerName}</strong>
                            <small>{item.customerEmail}</small>
                          </td>
                          <td>{item.dueDate.slice(0, 10)}</td>
                          <td className="admin-price">{formatAmount(item.totalAmount)}</td>
                          <td>
                            <select
                              className="status-select"
                              value={item.status}
                              onChange={(event) =>
                                void updateInvoiceStatus(
                                  item.id,
                                  event.target.value as InvoiceRecord["status"],
                                )
                              }
                            >
                              <option>Unpaid</option>
                              <option>Paid</option>
                              <option>Overdue</option>
                              <option>Cancelled</option>
                            </select>
                          </td>
                          <td className="admin-row-actions">
                            <Link
                              href={`/invoice/${item.id}?token=${item.shareToken}`}
                              target="_blank"
                            >
                              Open
                            </Link>
                            <button type="button" onClick={() => copyInvoiceLink(item)}>
                              Copy link
                            </button>
                            <button type="button" onClick={() => removeInvoice(item.id)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-block">
                  <h3>No invoices yet</h3>
                  <p>Create a manual invoice or wait for a customer checkout order.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {section === "orders" && (
          <div className="admin-management">
            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Order workflow</h2>
                  <p>Status breakdown across incoming orders.</p>
                </div>
              </div>
              <p style={{ color: "var(--muted)", fontSize: "var(--text-sm)", marginBottom: "20px" }}>
                Orders arrive as Pending. Confirm the transfer, mark Completed after container deployment, or cancel when abandoned.
              </p>
              <div className="snapshot-list tabular">
                {(
                  [
                    ["Pending", orders.filter((item) => item.status === "Pending").length],
                    ["Confirmed", orders.filter((item) => item.status === "Confirmed").length],
                    ["Completed", orders.filter((item) => item.status === "Completed").length],
                    ["Cancelled", orders.filter((item) => item.status === "Cancelled").length],
                  ] as const
                ).map(([label, count]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <b>{count} orders</b>
                    <span className="snapshot-bar">
                      <b
                        style={{
                          width: orders.length
                            ? `${Math.round((count / orders.length) * 100)}%`
                            : "0%",
                        }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Order queue ({orders.length})</h2>
                </div>
                <input
                  className="search-input"
                  value={orderSearch}
                  onChange={(event) => setOrderSearch(event.target.value)}
                  placeholder="Search orders..."
                />
              </div>
              {visibleOrders.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table tabular">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Package</th>
                        <th>Duration</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {visibleOrders.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.name}</strong>
                            <small>{item.email}</small>
                          </td>
                          <td>
                            <strong>{item.package ? item.package.name : item.packageId}</strong>
                            <small>{item.project}</small>
                          </td>
                          <td>{item.durationMonths} mo</td>
                          <td className="admin-price">{formatAmount(item.totalAmount)}</td>
                          <td>{item.paymentMethod}</td>
                          <td>
                            <select
                              className="status-select"
                              value={item.status}
                              onChange={(event) =>
                                void updateOrderStatus(
                                  item.id,
                                  event.target.value as OrderRecord["status"],
                                )
                              }
                            >
                              <option>Pending</option>
                              <option>Confirmed</option>
                              <option>Completed</option>
                              <option>Cancelled</option>
                            </select>
                          </td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => removeOrder(item.id)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-block">
                  <h3>No orders yet</h3>
                  <p>Orders submitted on the public checkout page will appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {section === "expenses" && (
          <div className="admin-management">
            <div className="admin-stat-grid tabular">
              <div className="admin-stat">
                <span>This month</span>
                <strong>{formatAmount(expenseStats.thisMonth)}</strong>
                <small>Current month server costs</small>
              </div>
              <div className="admin-stat">
                <span>Total expenses</span>
                <strong>{formatAmount(expenseStats.total)}</strong>
                <small>{expenses.length} recorded entries</small>
              </div>
              <div className="admin-stat">
                <span>Recurring expenses</span>
                <strong>{formatAmount(expenseStats.recurringTotal)}</strong>
                <small>
                  {expenses.filter((item) => item.recurring).length} recurring items
                </small>
              </div>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>{editingExpenseId ? "Update expense" : "Record server expense"}</h2>
                </div>
              </div>
              <form className="field-grid" onSubmit={saveExpense}>
                <label className="field-label">
                  Description / Title
                  <input
                    value={expenseForm.title}
                    onChange={(event) =>
                      setExpenseForm({ ...expenseForm, title: event.target.value })
                    }
                    placeholder="e.g. PLN Token, Contabo VPS, sendiko.dev renewal"
                    required
                  />
                </label>
                <label className="field-label">
                  Category
                  <select
                    value={expenseForm.category}
                    onChange={(event) =>
                      setExpenseForm({
                        ...expenseForm,
                        category: event.target.value as ExpenseCategory,
                      })
                    }
                  >
                    {expenseCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  Amount (Rp)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={expenseForm.amount}
                    onChange={(event) =>
                      setExpenseForm({ ...expenseForm, amount: Number(event.target.value) })
                    }
                    required
                  />
                </label>
                <label className="field-label">
                  Date
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(event) =>
                      setExpenseForm({ ...expenseForm, date: event.target.value })
                    }
                    required
                  />
                </label>
                <label className="field-label">
                  Notes (optional)
                  <input
                    value={expenseForm.notes}
                    onChange={(event) =>
                      setExpenseForm({ ...expenseForm, notes: event.target.value })
                    }
                    placeholder="Provider, billing cycle, or invoice ref"
                  />
                </label>
                <label className="field-check">
                  <input
                    type="checkbox"
                    checked={expenseForm.recurring}
                    onChange={(event) =>
                      setExpenseForm({ ...expenseForm, recurring: event.target.checked })
                    }
                  />
                  Recurring monthly expense
                </label>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button className="btn-primary btn-sm" type="submit">
                    {editingExpenseId ? "Save changes" : "Add expense"}
                  </button>
                  {editingExpenseId && (
                    <button
                      className="btn-secondary btn-sm"
                      type="button"
                      onClick={() => {
                        setEditingExpenseId(null);
                        setExpenseForm(emptyExpense);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Expense history ({expenses.length})</h2>
                </div>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <select
                    className="search-input"
                    style={{ width: "auto" }}
                    value={expenseCategoryFilter}
                    onChange={(event) => setExpenseCategoryFilter(event.target.value)}
                  >
                    <option value="All">All categories</option>
                    {expenseCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    className="search-input"
                    value={expenseSearch}
                    onChange={(event) => setExpenseSearch(event.target.value)}
                    placeholder="Search expenses..."
                  />
                </div>
              </div>
              {visibleExpenses.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table tabular">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Notes</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {visibleExpenses.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.title}</strong>
                            {item.recurring && (
                              <span
                                className="status-badge status-confirmed"
                                style={{ marginLeft: "8px" }}
                              >
                                Recurring
                              </span>
                            )}
                          </td>
                          <td>{item.category}</td>
                          <td>{item.date}</td>
                          <td className="admin-price">{formatAmount(item.amount)}</td>
                          <td>{item.notes || "—"}</td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => editExpense(item)}>
                              Edit
                            </button>
                            <button type="button" onClick={() => removeExpense(item.id)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-block">
                  <h3>No server expenses yet</h3>
                  <p>Track electricity, VPS, domains, internet, or hardware costs here.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {section === "payment-methods" && (
          <div className="admin-management">
            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>
                    {editingPaymentMethodId ? "Update payment method" : "Add payment method"}
                  </h2>
                </div>
              </div>
              <form className="field-grid" onSubmit={savePaymentMethod}>
                <label className="field-label">
                  Name
                  <input
                    value={paymentMethodForm.name}
                    onChange={(event) =>
                      setPaymentMethodForm({ ...paymentMethodForm, name: event.target.value })
                    }
                    placeholder="Bank Transfer - Bank Jago"
                  />
                </label>
                <label className="field-label">
                  Description
                  <input
                    value={paymentMethodForm.description}
                    onChange={(event) =>
                      setPaymentMethodForm({
                        ...paymentMethodForm,
                        description: event.target.value,
                      })
                    }
                    placeholder="Direct bank transfer"
                  />
                </label>
                <label className="field-label">
                  Symbol (optional)
                  <input
                    value={paymentMethodForm.icon ?? ""}
                    onChange={(event) =>
                      setPaymentMethodForm({ ...paymentMethodForm, icon: event.target.value })
                    }
                    placeholder="Optional label"
                  />
                </label>
                <label className="field-label">
                  Account info
                  <input
                    value={paymentMethodForm.accountInfo ?? ""}
                    onChange={(event) =>
                      setPaymentMethodForm({
                        ...paymentMethodForm,
                        accountInfo: event.target.value,
                      })
                    }
                    placeholder="1029-3849-5821 a.n. Muhammad Sendiko"
                  />
                </label>
                <label className="field-checkbox">
                  <input
                    type="checkbox"
                    checked={paymentMethodForm.active}
                    onChange={(event) =>
                      setPaymentMethodForm({
                        ...paymentMethodForm,
                        active: event.target.checked,
                      })
                    }
                  />
                  Available at checkout
                </label>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button className="btn-primary btn-sm" type="submit">
                    {editingPaymentMethodId ? "Save changes" : "Add method"}
                  </button>
                  {editingPaymentMethodId && (
                    <button
                      className="btn-secondary btn-sm"
                      type="button"
                      onClick={() => {
                        setEditingPaymentMethodId(null);
                        setPaymentMethodForm(emptyPaymentMethod);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="panel-sheet">
              <div className="panel-head">
                <div>
                  <h2>Payment channels ({paymentMethods.length})</h2>
                </div>
                <input
                  className="search-input"
                  value={paymentMethodSearch}
                  onChange={(event) => setPaymentMethodSearch(event.target.value)}
                  placeholder="Search methods..."
                />
              </div>
              {visiblePaymentMethods.length ? (
                <div className="admin-table-wrap">
                  <table className="admin-table tabular">
                    <thead>
                      <tr>
                        <th>Method</th>
                        <th>Account info</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {visiblePaymentMethods.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.name}</strong>
                            <small>{item.description}</small>
                          </td>
                          <td>{item.accountInfo ?? "-"}</td>
                          <td>
                            <span className={`status-cell ${item.active ? "active" : "paused"}`}>
                              {item.active ? "Active" : "Disabled"}
                            </span>
                          </td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => editPaymentMethod(item)}>
                              Edit
                            </button>
                            <button type="button" onClick={() => togglePaymentMethod(item)}>
                              {item.active ? "Disable" : "Enable"}
                            </button>
                            <button type="button" onClick={() => removePaymentMethod(item.id)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-block">
                  <h3>No payment methods yet</h3>
                  <p>Add a channel customers can pay through.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
