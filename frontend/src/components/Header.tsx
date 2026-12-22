import { UserProfile } from "../models/user";

interface HeaderProps {
  user: UserProfile | null;
  tradesConnected: boolean;
  pricesConnected: boolean;
  onLogout: () => void;
}

/**
 * Top bar showing the MyTrade title, live Socket.IO status, and Sign Out button.
 */
export function Header({
  user,
  tradesConnected,
  pricesConnected,
  onLogout,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <div className="brand-badge">MT</div>
        <div>
          <h1 className="header-title">MyTrade</h1>
          <div className="status-row muted">
            <span className="status-item">
              <span
                className={`dot ${tradesConnected ? "dot-live" : "dot-offline"}`}
              />
              Trades Socket: {tradesConnected ? "Live" : "Offline"}
            </span>
            <span>&middot;</span>
            <span className="status-item">
              <span
                className={`dot ${pricesConnected ? "dot-live" : "dot-offline"}`}
              />
              Prices Socket: {pricesConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>
      </div>

      <div className="header-right">
        {user && (
          <div className="user-info">
            <div className="user-name">
              {user.firstName} {user.lastName}
            </div>
            <div className="muted">{user.emailAddress}</div>
          </div>
        )}
        <button type="button" className="btn btn-secondary" onClick={onLogout}>
          Sign Out
        </button>
      </div>
    </header>
  );
}
