"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dictionary, Locale } from "../../../../lib/i18n";
import { LanguageSwitcher } from "../../_components/language-switcher";

export function LoginClient({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { login, common } = dict;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/account/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || login.invalidCredentials);
        return;
      }

      router.push(`/${lang}/account`);
      router.refresh();
    } catch (requestError) {
      console.error(requestError);
      setError(login.networkError);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-shell blueprint-grid">
      <section className="auth-card">
        <div className="auth-top">
          <Link className="brand" href={`/${lang}`}>
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-mark-dot" />
            </span>
            <span>Sendiko Hosting</span>
          </Link>
          <LanguageSwitcher lang={lang} ariaLabel={common.chooseLanguage} />
        </div>

        <h1>{login.title}</h1>
        <p className="auth-copy">{login.copy}</p>

        <form className="field-grid" onSubmit={submit}>
          <label className="field-label">
            {login.emailLabel}
            <input
              autoComplete="email"
              placeholder="you@student.ac.id"
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="field-label">
            {login.passwordLabel}
            <input
              autoComplete="current-password"
              placeholder="••••••••"
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error && (
            <p className="alert-error" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </p>
          )}

          <button className="btn-primary" disabled={isLoading} type="submit" style={{ width: "100%" }}>
            {isLoading ? login.signingIn : login.submitButton} <span aria-hidden="true">↗</span>
          </button>
        </form>

        <div className="auth-footer">
          <Link href={`/${lang}/account/register`} className="inline-link">
            {login.needAccount}
          </Link>
          <Link href={`/${lang}`} style={{ color: "var(--muted)" }}>
            {common.backToHome}
          </Link>
        </div>
      </section>
    </main>
  );
}
