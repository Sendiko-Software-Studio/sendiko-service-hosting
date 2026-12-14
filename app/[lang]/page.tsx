import { notFound } from "next/navigation";
import { getAllPackages } from "../../lib/customer-service";
import { getDictionary, hasLocale } from "../../lib/i18n";
import { HomeClient } from "./home-client";

export const dynamic = "force-dynamic";

export default async function LocalizedHomePage({
  params,
}: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  const packages = await getAllPackages();
  return <HomeClient lang={lang} dict={dict} initialPackages={packages} />;
}
