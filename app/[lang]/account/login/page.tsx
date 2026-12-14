import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../lib/i18n";
import { LoginClient } from "./login-client";

export default async function LocalizedLoginPage({
  params,
}: PageProps<"/[lang]/account/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <LoginClient lang={lang} dict={dict} />;
}
