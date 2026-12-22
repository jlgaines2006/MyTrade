import { useEffect, useState } from "react";
import { LoginPage } from "./components/LoginPage";
import { LoginCredentials, UserProfile } from "./models/user";
import { BlotterPage } from "./pages/BlotterPage";
import { authService } from "./services/authService";
import { tradeService } from "./services/tradeService";

const TOKEN_STORAGE_KEY = "mytrade_auth_token";

/**
 * Root component: gates access behind LoginPage until the user has a valid token.
 */
export function App() {
  const [token, setToken] = useState<string | null>(() =>
    sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    let cancelled = false;
    authService
      .getProfile(token)
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch(() => {
        if (!cancelled) handleLogout();
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleLogin(credentials: LoginCredentials) {
    const newToken = await authService.login(credentials);
    sessionStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
  }

  function handleLogout() {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <BlotterPage
      token={token}
      user={user}
      tradeService={tradeService}
      onLogout={handleLogout}
    />
  );
}
