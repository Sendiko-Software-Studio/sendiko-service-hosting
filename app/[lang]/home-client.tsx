"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { DemoKey, Dictionary, Locale, StackCategoryKey } from "../../lib/i18n";
import { packageSeed, type PackageRecord } from "../../lib/seed-data";
import { LanguageSwitcher } from "./_components/language-switcher";

type PlanItem = {
  id: string;
  resource: string;
  setupK: number;
  monthlyK: number;
};

type CatalogGroup = {
  key: string;
  label: string;
  description: string;
  plans: PlanItem[];
};

const preferredCategoryOrder: StackCategoryKey[] = [
  "javascript-api",
  "laravel-api",
  "javascript-website",
  "laravel-website",
];

function toCategoryKey(name: string) {
  return name.toLowerCase().trim().replace(/\s+/g, "-");
}

const deploymentDemoSpecs = {
  nextjs: {
    tab: "Next.js + Postgres",
    packageId: "javascript-website-1",
    domain: "siakad-demo.sendiko.dev",
    runtime: "Node 22 Alpine",
    database: "PostgreSQL 16",
    proxy: "TLS + Reverse Proxy",
    ram: "214MB / 512MB",
    ramPct: "42%",
    disk: "340MB / 1GB",
    diskPct: "34%",
  },
  laravel: {
    tab: "Laravel + MySQL",
    packageId: "laravel-website-1",
    domain: "perpustakaan-ta.sendiko.dev",
    runtime: "PHP 8.3 FPM + Nginx",
    database: "MySQL 8.0",
    proxy: "TLS + Reverse Proxy",
    ram: "286MB / 512MB",
    ramPct: "56%",
    disk: "410MB / 1GB",
    diskPct: "41%",
  },
  express: {
    tab: "Express API",
    packageId: "javascript-api-1",
    domain: "api-kasir.sendiko.dev",
    runtime: "Node 22 + Docker Compose",
    database: "PostgreSQL 16",
    proxy: "TLS + Reverse Proxy",
    ram: "164MB / 512MB",
    ramPct: "32%",
    disk: "260MB / 1GB",
    diskPct: "26%",
  },
} as const;

function formatK(valueK: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(valueK * 1000)}`;
}

export function HomeClient({
  lang,
  dict,
  initialPackages,
}: {
  lang: Locale;
  dict: Dictionary;
  initialPackages?: PackageRecord[];
}) {
  const { home, common } = dict;
  const [packages, setPackages] = useState<PackageRecord[]>(
    initialPackages && initialPackages.length > 0 ? initialPackages : packageSeed,
  );
  const [demoStack, setDemoStack] = useState<DemoKey>("nextjs");
  const [selectedCategory, setSelectedCategory] = useState<string>("javascript-api");
  const [months, setMonths] = useState<number>(1);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadPackages() {
      try {
        const response = await fetch("/api/packages", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setPackages(data);
        }
      } catch (err) {
        console.error("Failed to load packages:", err);
      }
    }
    loadPackages();
    return () => {
      cancelled = true;
    };
  }, []);

  const catalogGroups = useMemo(() => {
    const grouped = new Map<string, CatalogGroup>();

    for (const pkg of packages) {
      if (!pkg.active) continue;
      const key = toCategoryKey(pkg.name);
      const existing = grouped.get(key);
      const plan: PlanItem = {
        id: pkg.id,
        resource: pkg.resource,
        setupK: pkg.setupPrice,
        monthlyK: pkg.monthlyPrice,
      };

      if (existing) {
        existing.plans.push(plan);
      } else {
        const knownDesc =
          key in home.categoryDescriptions
            ? home.categoryDescriptions[key as StackCategoryKey]
            : `${pkg.stack} · ${pkg.category}`;
        grouped.set(key, {
          key,
          label: pkg.name,
          description: knownDesc,
          plans: [plan],
        });
      }
    }

    const ordered: CatalogGroup[] = [];
    for (const key of preferredCategoryOrder) {
      const group = grouped.get(key);
      if (group) {
        ordered.push(group);
        grouped.delete(key);
      }
    }
    for (const group of grouped.values()) {
      ordered.push(group);
    }

    for (const group of ordered) {
      group.plans.sort((a, b) => a.monthlyK - b.monthlyK);
    }

    return ordered;
  }, [packages, home.categoryDescriptions]);

  const activeDemoSpec = deploymentDemoSpecs[demoStack];
  const activeDemoText = home.demos[demoStack];
  const activeCatalog =
    catalogGroups.find((group) => group.key === selectedCategory) ?? catalogGroups[0];
  const whatsAppUrl = `https://wa.me/6285171119432?text=${encodeURIComponent(common.whatsAppDefaultMessage)}`;

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div>
      <header className="site-header" data-scrolled={scrolled || mobileMenuOpen}>
        <nav className="shell site-nav" aria-label={home.navAriaLabel}>
          <a className="brand brand-on-cobalt" href="#top" aria-label="Sendiko Service Hosting">
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-mark-dot" />
            </span>
            <span>
              Sendiko<span className="brand-middle"> Service</span> Hosting
            </span>
          </a>

          <div className="site-nav-links">
            <a href="#how-it-works">{home.howItWorks}</a>
            <a href="#pricing">{home.pricing}</a>
            <a href="#boundaries">{home.boundaries}</a>
            <Link href={`/${lang}/order`}>{home.order}</Link>
            <Link href={`/${lang}/account`}>{home.account}</Link>
          </div>

          <div className="site-nav-actions">
            <LanguageSwitcher lang={lang} ariaLabel={common.chooseLanguage} onCobalt />
            <Link className="site-nav-signin" href={`/${lang}/account/login`}>
              {common.signIn}
            </Link>
            <button
              type="button"
              className="mobile-menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? home.closeMenu : home.openMenu}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div id="mobile-nav-drawer" className="mobile-drawer">
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              {home.howItWorks}
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>
              {home.pricing}
            </a>
            <a href="#boundaries" onClick={() => setMobileMenuOpen(false)}>
              {home.boundaries}
            </a>
            <Link href={`/${lang}/order`} onClick={() => setMobileMenuOpen(false)}>
              {home.orderHosting}
            </Link>
            <Link href={`/${lang}/account`} onClick={() => setMobileMenuOpen(false)}>
              {home.myAccount}
            </Link>
            <Link href={`/${lang}/account/login`} onClick={() => setMobileMenuOpen(false)}>
              {common.signIn}
            </Link>
          </div>
        )}
      </header>

      <main>
        {/* Monumental Blueprint Hero + Wide Interactive Deployment Workbench */}
        <section className="hero-stage blueprint-grid" id="top">
          <div className="shell">
            <div className="hero-header">
              <h1 className="hero-title">{home.heroTitle}</h1>
              <p className="hero-lede">{home.heroLede}</p>
              <div className="hero-cta-wrap">
                <Link className="btn-primary" href={`/${lang}/order`}>
                  {home.orderHosting} <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>

            <div className="workbench" aria-label={home.workbenchAriaLabel}>
              <div className="workbench-topbar">
                <div className="segmented" role="tablist" aria-label={home.chooseStackAriaLabel}>
                  {(Object.keys(deploymentDemoSpecs) as DemoKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={demoStack === key}
                      onClick={() => setDemoStack(key)}
                    >
                      {deploymentDemoSpecs[key].tab}
                    </button>
                  ))}
                </div>
                <span className="workbench-domain tabular">{activeDemoSpec.domain}</span>
              </div>

              <div className="workbench-grid">
                <div className="workbench-visual-pane">
                  <Image
                    src="/images/blueprint-topology.jpg"
                    alt={home.blueprintAlt}
                    width={1280}
                    height={720}
                    priority
                    className="workbench-blueprint-img"
                  />
                  <div className="workbench-route-strip">
                    <div className="workbench-route-step">
                      <span>{home.containerLabel}</span>
                      <strong>{activeDemoSpec.runtime}</strong>
                    </div>
                    <div className="workbench-route-step">
                      <span>{home.databaseLabel}</span>
                      <strong>{activeDemoSpec.database}</strong>
                    </div>
                    <div className="workbench-route-step">
                      <span>{home.routingLabel}</span>
                      <strong>{activeDemoSpec.proxy}</strong>
                    </div>
                  </div>
                </div>

                <div className="workbench-spec-pane">
                  <div>
                    <div className="workbench-metrics tabular">
                      <div>
                        <div className="metric-head">
                          <span>RAM</span>
                          <strong>{activeDemoSpec.ram}</strong>
                        </div>
                        <span className="metric-track">
                          <span className="metric-fill" style={{ width: activeDemoSpec.ramPct }} />
                        </span>
                      </div>
                      <div>
                        <div className="metric-head">
                          <span>Storage</span>
                          <strong>{activeDemoSpec.disk}</strong>
                        </div>
                        <span className="metric-track">
                          <span
                            className="metric-fill metric-fill-accent"
                            style={{ width: activeDemoSpec.diskPct }}
                          />
                        </span>
                      </div>
                    </div>

                    <ol className="workbench-log-list tabular">
                      {activeDemoText.logs.map((entry) => (
                        <li key={entry.step}>
                          <span className="log-step-label">{entry.step}</span>
                          <span className="log-step-text">{entry.text}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="workbench-foot tabular">
                    <span className="workbench-foot-meta">
                      {home.startingAt}
                      <strong>{activeDemoText.monthly}</strong>
                      {home.onBandungHomelab}
                    </span>
                    <Link
                      className="workbench-order-link"
                      href={`/${lang}/order?package=${activeDemoSpec.packageId}`}
                    >
                      {home.orderThisSetup}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — Asymmetric Studio Photograph + Hairline Steps */}
        <section className="band paper-grid" id="how-it-works">
          <div className="shell">
            <h2 className="section-title">{home.howTitle}</h2>
            <p className="section-lead">{home.howLead}</p>

            <div className="handoff-grid">
              <figure className="studio-figure">
                <div className="studio-photo-frame">
                  <Image
                    src="/images/bandung-homelab.jpg"
                    alt={home.homelabAlt}
                    width={1200}
                    height={800}
                    className="studio-photo"
                  />
                </div>
                <figcaption className="studio-caption">{home.homelabCaption}</figcaption>
              </figure>

              <ol className="step-list">
                {home.steps.map((step, index) => (
                  <li key={step.title} className="step-row">
                    <span className="step-index tabular">{index + 1}.</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="stack-line">
              <strong>{home.supportedStacksLabel}</strong>
              <span>Docker, Next.js, React, Node.js, Express, NestJS, Laravel, MySQL, PostgreSQL</span>
            </div>
          </div>
        </section>

        {/* Interactive Pricing Catalog */}
        <section className="band band-tinted" id="pricing">
          <div className="shell">
            <div className="pricing-header-row">
              <div>
                <h2 className="section-title">{home.pricingTitle}</h2>
                <p className="section-lead">{home.pricingLead}</p>
              </div>
            </div>

            <div className="pricing-controls">
              <div className="segmented" role="tablist" aria-label={home.chooseCategoryAriaLabel}>
                {catalogGroups.map((group) => (
                  <button
                    key={group.key}
                    type="button"
                    role="tab"
                    aria-selected={activeCatalog?.key === group.key}
                    onClick={() => setSelectedCategory(group.key)}
                  >
                    {group.label}
                  </button>
                ))}
              </div>

              <div
                className="segmented tabular"
                role="group"
                aria-label={home.chooseDurationAriaLabel}
              >
                {[1, 3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={months === m}
                    onClick={() => setMonths(m)}
                  >
                    {m} {m === 1 ? common.monthShort : common.monthShortPlural}
                  </button>
                ))}
              </div>
            </div>

            <div className="pricing-sheet">
              <div className="pricing-sheet-head">
                <h3>{activeCatalog?.label ?? ""}</h3>
                <p>{activeCatalog?.description ?? ""}</p>
              </div>

              <div className="spec-table-wrap">
                <table className="spec-table tabular">
                  <thead>
                    <tr>
                      <th>{home.tableCapacity}</th>
                      <th className="num">{home.tableSetup}</th>
                      <th className="num">{home.tableMonthly}</th>
                      <th className="num">
                        {home.tableTotalPrefix} ({months}{" "}
                        {months === 1 ? common.monthShort : common.monthShortPlural})*
                      </th>
                      <th className="num">{home.tableAction}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(activeCatalog?.plans ?? []).map((plan) => {
                      const totalK = plan.setupK + plan.monthlyK * months + 25;
                      return (
                        <tr key={plan.id}>
                          <td>{plan.resource}</td>
                          <td className="num">{formatK(plan.setupK)}</td>
                          <td className="num">{formatK(plan.monthlyK)}</td>
                          <td className="num price-total">{formatK(totalK)}</td>
                          <td className="num">
                            <Link
                              className="table-action-link"
                              href={`/${lang}/order?package=${plan.id}&months=${months}`}
                            >
                              {home.orderPlan}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td>{home.customSpecsTitle}</td>
                      <td className="num" colSpan={3}>
                        {home.customSpecsDesc}
                      </td>
                      <td className="num">
                        <a
                          className="table-action-link"
                          href={whatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {home.chatWhatsApp}
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <p className="pricing-footnote tabular">{home.pricingFootnote}</p>

            <div className="included-grid">
              {home.included.map((item) => (
                <div key={item.title} className="included-item">
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Honest Boundaries — Deep Cobalt Chromatic Band */}
        <section className="band band-cobalt blueprint-grid" id="boundaries">
          <div className="shell">
            <div className="boundaries-grid">
              <div>
                <h2 className="section-title">{home.boundariesTitle}</h2>
              </div>

              <div className="boundaries-prose">
                <p>{home.boundariesParagraph1}</p>
                <p>{home.boundariesParagraph2}</p>
                <p className="support-window tabular">
                  <strong>{home.supportHoursStrong}</strong> {home.supportHoursTail}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA + Footer */}
        <section className="band" id="contact">
          <div className="shell">
            <div className="closing-grid">
              <div>
                <h2 className="section-title">{home.closingTitle}</h2>
              </div>
              <div className="closing-action">
                <p>
                  {home.closingTextPrefix}
                  <a
                    className="inline-link"
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>
                  .
                </p>
                <Link className="btn-primary" href={`/${lang}/order`}>
                  {home.orderHosting} <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>

            <footer className="site-footer">
              <a className="brand" href="#top" aria-label="Sendiko Service Hosting">
                <span className="brand-mark" aria-hidden="true">
                  <span className="brand-mark-dot" />
                </span>
                <span>Sendiko Service Hosting</span>
              </a>
              <span>{home.footerTagline}</span>
              <div className="footer-links">
                <Link href={`/${lang}/order`}>{home.order}</Link>
                <Link href={`/${lang}/account`}>{home.account}</Link>
                <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
