import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../lib/i18n";
import { AccountClient } from "./account-client";

export default async function LocalizedAccountPage({
  params,
}: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <AccountClient lang={lang} dict={dict} />;
}
