"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dictionary, Locale } from "../../../../lib/i18n";
import { LanguageSwitcher } from "../../_components/language-switcher";

export function RegisterClient({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { register, common } = dict;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError(register.passwordTooShort);
      return;
    }

    if (password !== confirmPassword) {
      setError(register.passwordMismatch);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/account/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || register.createFailed);
        return;
      }

      router.push(`/${lang}/account`);
      router.refresh();
    } catch (requestError) {
      console.error(requestError);
      setError(register.networkError);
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

        <h1>{register.title}</h1>
        <p className="auth-copy">{register.copy}</p>

        <form className="field-grid" onSubmit={submit}>
          <label className="field-label">
            {register.fullNameLabel}
            <input
              autoComplete="name"
              placeholder="Ahmad Fauzi"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="field-label">
            {register.emailLabel}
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
            {register.passwordLabel}
            <input
              autoComplete="new-password"
              placeholder={register.passwordPlaceholder}
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="field-label">
            {register.confirmPasswordLabel}
            <input
              autoComplete="new-password"
              placeholder={register.confirmPasswordPlaceholder}
              required
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>

          {error && (
            <p className="alert-error" role="alert" style={{ marginBottom: 0 }}>
              {error}
            </p>
          )}

          <button className="btn-primary" disabled={isLoading} type="submit" style={{ width: "100%" }}>
            {isLoading ? register.creatingAccount : register.submitButton}{" "}
            <span aria-hidden="true">↗</span>
          </button>
        </form>

        <div className="auth-footer">
          <Link href={`/${lang}/account/login`} className="inline-link">
            {register.alreadyHaveAccount}
          </Link>
          <Link href={`/${lang}`} style={{ color: "var(--muted)" }}>
            {common.backToHome}
          </Link>
        </div>
      </section>
    </main>
  );
}
