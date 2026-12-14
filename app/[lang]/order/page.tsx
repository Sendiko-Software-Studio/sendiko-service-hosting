import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../lib/i18n";
import { OrderClient } from "./order-client";

export default async function LocalizedOrderPage({
  params,
}: PageProps<"/[lang]/order">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <OrderClient lang={lang} dict={dict} />;
}
