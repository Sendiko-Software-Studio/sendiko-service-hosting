import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../lib/i18n";
import { HomeClient } from "./home-client";

export default async function LocalizedHomePage({
  params,
}: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <HomeClient lang={lang} dict={dict} />;
}
