import { Link, NavLink } from "react-router-dom";
import { PrefToggles, usePrefs } from "../prefs";

const defaultItems = [{ label: "Dashboard", to: "/admin" }];

export default function Navbar({ items = defaultItems, onLogout }) {
  const { t } = usePrefs();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-primary">
      <div className="mx-auto flex min-h-16 max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-4 py-2">
        <Link to="/admin" className="shrink-0 text-lg font-bold text-text-primary">
          Grocery Store
        </Link>

        <nav aria-label="Main navigation" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto md:justify-center">
          {items.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
                  isActive
                    ? "bg-secondary font-semibold text-text-primary"
                    : "text-text-secondary hover:bg-secondary"
                }`
              }
            >
              {t(label)}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
          <PrefToggles />
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            {t("Logout")}
          </button>
        </div>
      </div>
    </header>
  );
}
