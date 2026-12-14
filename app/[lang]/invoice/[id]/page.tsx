import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../lib/i18n";
import { InvoiceClient } from "./invoice-client";

export default async function LocalizedInvoicePage({
  params,
}: PageProps<"/[lang]/invoice/[id]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <InvoiceClient lang={lang} dict={dict} />;
}
