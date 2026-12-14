import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../lib/i18n";
import { InvoiceClient } from "./invoice-client";

async function InvoiceLoader({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <InvoiceClient lang={lang} dict={dict} />;
}

export default function LocalizedInvoicePage({
  params,
}: PageProps<"/[lang]/invoice/[id]">) {
  return (
    <Suspense fallback={null}>
      <InvoiceLoader params={params} />
    </Suspense>
  );
}
