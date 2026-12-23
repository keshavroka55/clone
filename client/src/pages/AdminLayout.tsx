import { tr } from "../prefs";
import { Outlet, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  BarChart3,
  Receipt,
  Users,
  Truck,
  Menu,
  Tag,
  LogOut,
  Plus,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "../components/ui/sheet";
import { Separator } from "../components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { useState, useEffect, useRef } from "react";
import { useResponsiveTables } from "../hooks/useResponsiveTables";
import { useProductStore } from "../store/product.store";
import { toast } from "sonner";
import { storeProfileService } from "../services/storeProfile.service";
// @ts-expect-error JS module without declaration file
import { useAuth } from "../contexts/AuthContext";
// @ts-expect-error JS module without declaration file
import useLogout from "../hooks/useLogout";

// ── Nav items ─────────────────────────────
import { usePrefs, PrefToggles } from "../prefs";

const navItems = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { path: "/admin/products", label: "Products", icon: Package },
  { path: "/admin/bills", label: "Bills", icon: Receipt },
  { path: "/admin/customers", label: "Customers Khata", icon: Users },

];

// Five slots: the daily-use screens, with "New bill" as the centre action
const bottomNav = [
  { path: "/admin", label: "Home", icon: LayoutDashboard },
  { path: "/admin/bills", label: "Bills", icon: Receipt },
  { path: "/admin/bills/create", label: "New bill", icon: Plus, primary: true },
  { path: "/admin/products", label: "Products", icon: Package },
  { path: "/admin/customers", label: "Khata", icon: Users },
];

export default function AdminLayout() {
  const location = useLocation();
  const { t } = usePrefs();
  const { user } = useAuth();
  const handleLogoutAction = useLogout();
  const { products, fetchProducts } = useProductStore();

  const mainRef = useRef<HTMLElement>(null);
  useResponsiveTables(mainRef);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [storeName, setStoreName] = useState("FreshMart");
  const [sessionRemaining, setSessionRemaining] = useState<string | null>(null);

  const formatRemaining = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  // Fetch products for low stock notifications
  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    const loadStoreName = async () => {
      try {
        const profile = await storeProfileService.getMine();
        if (profile?.storeName?.trim()) {
          setStoreName(profile.storeName.trim());
        }
      } catch {
        // keep default label
      }
    };

    loadStoreName();
  }, []);

  useEffect(() => {
    const expiresAt = user?.tokenExpiresAt;
    if (!expiresAt) {
      setSessionRemaining(null);
      return;
    }

    const tick = () => {
      const remaining = new Date(expiresAt).getTime() - Date.now();
      if (remaining <= 0) {
        setSessionRemaining("Expired");
        return;
      }
      setSessionRemaining(formatRemaining(remaining));
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [user?.tokenExpiresAt]);

  // Close mobile sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Low stock products for notification badge
  const lowStockProducts = products.filter((p) => p.stock <= p.lowStockAlert);

  const handleLogout = async () => {
    try {
      await handleLogoutAction();
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error("Logout failed");
      console.error(error);
    }
  };

  // Get page title from current route
  const currentNav = navItems.find((n) =>
    n.path === "/admin"
      ? location.pathname === "/admin"
      : location.pathname.startsWith(n.path)
  );
  const pageTitle = currentNav?.label || "Admin Panel";

  // ── Sidebar content (shared between desktop & mobile) ──
  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link to="/admin" className="flex items-center gap-3">
          <div className="bg-accent p-2 rounded-xl shadow-card">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary leading-none">{storeName}</h2>
            <p className="text-xs text-text-secondary mt-0.5">Admin Panel</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.path === "/admin"
              ? location.pathname === "/admin"
              : location.pathname.startsWith(item.path);
          return (
            <Link key={item.path} to={item.path}>
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                    ? "bg-accent text-white shadow-card"
                    : "text-text-secondary hover:text-text-primary hover:bg-secondary-light"
                  }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-sm font-medium">{t(item.label)}</span>
                {/* Low stock badge on Products nav item */}
                {item.label === "Products" && lowStockProducts.length > 0 && (
                  <span className="ml-auto bg-accent/20 text-accent text-xs font-medium px-2 py-0.5 rounded-full">
                    {lowStockProducts.length}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Admin info at bottom of sidebar */}
      <div className="p-4 border-t border-border mt-auto">
        <Link
          to="/admin/profile"
          className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-secondary-light transition"
        >
          <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center shrink-0">
            <span className="text-sm font-medium text-accent">
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{user?.name || "Admin"}</p>
            <p className="text-xs text-text-secondary truncate">{user?.email || ""}</p>
          </div>
        </Link>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-primary">

      {/* ── Desktop Sidebar ──────────────────── */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-secondary border-r border-border shrink-0">
        <SidebarContent />
      </aside>

      {/* ── Mobile Sidebar Overlay ───────────── */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-64 p-0 bg-secondary border-r border-border lg:hidden">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* ── Main Content ─────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Top Bar */}
        <header className="bg-secondary-light border-b border-border px-4 lg:px-8 py-4 shrink-0">
          <div className="flex items-center justify-between gap-3">

            {/* Left — hamburger + page title */}
            <div className="flex items-center gap-4 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden text-text-primary hover:bg-secondary rounded-xl transition"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-text-primary leading-none truncate">{pageTitle}</h1>
                <p className="text-xs text-text-secondary mt-1 hidden sm:block">
                  {new Date().toLocaleDateString("en-NP", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </div>

            <Separator orientation="vertical" className="hidden sm:block h-8 bg-border" />

            {/* Right — direct logout */}
            <div className="flex items-center shrink-0">
              {/* {sessionRemaining && (
                <div className="hidden sm:flex items-center mr-3 px-3 py-1.5 rounded-xl border border-border text-xs text-text-secondary bg-secondary">
                  Session: {sessionRemaining}
                </div>
              )} */}
              <Button
                className="gap-2 bg-accent text-white hover:bg-accent-hover rounded-xl transition px-4 py-2"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{tr("Logout")}</span>
              </Button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main ref={mainRef} className="flex-1 overflow-auto pb-24 lg:pb-0">
          <Outlet />
        </main>
      </div>

      {/* ── Mobile bottom navigation (phones & small tablets) ── */}
      <nav
        aria-label="Quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-secondary/95 backdrop-blur border-t border-border safe-bottom"
      >
        <ul className="grid grid-cols-5 items-end max-w-xl mx-auto">
          {bottomNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.path === "/admin"
                ? location.pathname === "/admin"
                : location.pathname.startsWith(item.path);

            if (item.primary) {
              return (
                <li key={item.path} className="flex justify-center">
                  <Link
                    to={item.path}
                    aria-label={item.label}
                    className="-mt-5 mb-1 flex flex-col items-center gap-0.5"
                  >
                    <span className="w-14 h-14 rounded-full bg-accent text-white shadow-card flex items-center justify-center active:scale-95 transition">
                      <Plus className="w-7 h-7" />
                    </span>
                    <span className="text-[11px] font-medium text-text-secondary">{t(item.label)}</span>
                  </Link>
                </li>
              );
            }

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium transition ${
                    active ? "text-accent" : "text-text-secondary"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                  {item.path === "/admin/products" && lowStockProducts.length > 0 && (
                    <span className="absolute top-1.5 right-[calc(50%-18px)] min-w-4 h-4 px-1 rounded-full bg-amber-500 text-[10px] leading-4 text-black text-center">
                      {lowStockProducts.length}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    <PrefToggles />
    </div>
  );
}