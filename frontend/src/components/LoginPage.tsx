import React, { useState } from "react";
import { LoginCredentials } from "../models/user";

interface LoginPageProps {
  onLogin: (credentials: LoginCredentials) => Promise<void>;
}

/**
 * Sign-in screen displayed before accessing MyTrade.
 */
export function LoginPage({ onLogin }: LoginPageProps) {
  const [emailAddress, setEmailAddress] = useState("trader1@mytrade.com");
  const [password, setPassword] = useState("MyTradeDemo!2026");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await onLogin({ emailAddress: emailAddress.trim(), password });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-wrapper">
      <div className="card login-card">
        <div className="login-header">
          <div className="brand-badge">MT</div>
          <h1>MyTrade</h1>
          <p className="muted">Sign in to view and manage real-time trades</p>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="field">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={emailAddress}
              onChange={(e) => setEmailAddress(e.target.value)}
              required
              autoComplete="username"
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="login-footer muted">
          <div>Seeded demo account:</div>
          <code>trader1@mytrade.com / MyTradeDemo!2026</code>
        </div>
      </div>
    </div>
  );
}
