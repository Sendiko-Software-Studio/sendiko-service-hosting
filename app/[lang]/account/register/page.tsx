import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../../../../lib/i18n";
import { RegisterClient } from "./register-client";

export default async function LocalizedRegisterPage({
  params,
}: PageProps<"/[lang]/account/register">) {
  const { lang } = await params;
  if (!hasLocale(lang)) {
    notFound();
  }

  const dict = getDictionary(lang);
  return <RegisterClient lang={lang} dict={dict} />;
}
