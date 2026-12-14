"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { Locale } from "../../../lib/i18n";

function buildLocalizedHref(pathname: string, search: string, targetLocale: Locale): string {
  const segments = pathname.split("/");
  if (segments[1] === "id" || segments[1] === "en") {
    segments[1] = targetLocale;
  } else {
    segments.splice(1, 0, targetLocale);
  }
  const nextPath = segments.join("/") || `/${targetLocale}`;
  return search ? `${nextPath}?${search}` : nextPath;
}

function LanguageSwitcherInner({
  lang,
  ariaLabel,
  onCobalt = false,
}: {
  lang: Locale;
  ariaLabel: string;
  onCobalt?: boolean;
}) {
  const pathname = usePathname() || `/${lang}`;
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const className = onCobalt
    ? "segmented segmented-on-cobalt segmented-compact"
    : "segmented segmented-compact";

  return (
    <div className={className} role="group" aria-label={ariaLabel}>
      <Link
        href={buildLocalizedHref(pathname, search, "id")}
        aria-current={lang === "id" ? "page" : undefined}
      >
        ID
      </Link>
      <Link
        href={buildLocalizedHref(pathname, search, "en")}
        aria-current={lang === "en" ? "page" : undefined}
      >
        EN
      </Link>
    </div>
  );
}

export function LanguageSwitcher(props: {
  lang: Locale;
  ariaLabel: string;
  onCobalt?: boolean;
}) {
  const className = props.onCobalt
    ? "segmented segmented-on-cobalt segmented-compact"
    : "segmented segmented-compact";

  return (
    <Suspense
      fallback={
        <div className={className} role="group" aria-label={props.ariaLabel}>
          <Link href="/id" aria-current={props.lang === "id" ? "page" : undefined}>
            ID
          </Link>
          <Link href="/en" aria-current={props.lang === "en" ? "page" : undefined}>
            EN
          </Link>
        </div>
      }
    >
      <LanguageSwitcherInner {...props} />
    </Suspense>
  );
}
