import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderTree,
  Box,
  FileText,
  Users,
  TicketPercent,
  CreditCard,
  Bell,
  BarChart3,
  Settings,
  Shield,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { apiRequest, getAdminToken, setAdminToken } from "./lib/api";
import { LoginPage } from "./pages/LoginPage";
import { OverviewAnalyticsPage } from "./pages/OverviewAnalyticsPage";
import { OrdersPage } from "./pages/OrdersPage";
import { CategoriesPage, ProductsPage } from "./pages/CatalogPages";
import { CustomRequestsPage, QuotationsPage } from "./pages/CustomQuotationsPages";
import {
  AdminUsersPage,
  CustomersPage,
  NotificationsPage,
  PaymentsPage,
  PromoCodesPage,
  StoreSettingsPage,
} from "./pages/ManagementPages";

const queryClient = new QueryClient();

const NAV_ITEMS = [
  { id: "overview", label: "Umumiy ko‘rinish", icon: LayoutDashboard },
  { id: "orders", label: "Buyurtmalar", icon: ShoppingBag },
  { id: "products", label: "Mahsulotlar", icon: Package },
  { id: "categories", label: "Kategoriyalar", icon: FolderTree },
  { id: "custom-requests", label: "Maxsus so‘rovlar", icon: Box },
  { id: "quotations", label: "Narx takliflari", icon: FileText },
  { id: "customers", label: "Mijozlar", icon: Users },
  { id: "promo-codes", label: "Promokodlar", icon: TicketPercent },
  { id: "payments", label: "To‘lovlar", icon: CreditCard },
  { id: "notifications", label: "Bildirishnomalar", icon: Bell },
  { id: "analytics", label: "Analitika", icon: BarChart3 },
  { id: "settings", label: "Sozlamalar", icon: Settings },
  { id: "admin-users", label: "Administratorlar", icon: Shield },
] as const;

type PageId = (typeof NAV_ITEMS)[number]["id"];

function DashboardShell() {
  const [admin, setAdmin] = useState<{ email: string; fullName: string; role: string } | null>(null);
  const [checking, setChecking] = useState(true);
  const [page, setPage] = useState<PageId>("overview");
  const [dark, setDark] = useState(() => localStorage.getItem("admin_theme") === "dark");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("admin_theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    const onUnauthorized = () => setAdmin(null);
    window.addEventListener("admin-unauthorized", onUnauthorized);
    const token = getAdminToken();
    if (!token) {
      setChecking(false);
    } else {
      apiRequest<{ email: string; fullName: string; role: string }>("/admin/auth/me")
        .then(setAdmin)
        .catch(() => setAdminToken(null))
        .finally(() => setChecking(false));
    }
    return () => window.removeEventListener("admin-unauthorized", onUnauthorized);
  }, []);

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Yuklanmoqda...</div>;
  }

  if (!admin) {
    return <LoginPage onSuccess={(a) => setAdmin(a)} />;
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">3d_Usta</div>
              <div className="text-[11px] text-slate-500">Admin Panel</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setPage(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs">
            <div className="font-semibold truncate">{admin.fullName}</div>
            <div className="text-slate-500 truncate">{admin.role}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDark((d) => !d)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {dark ? "Yorug‘" : "Qorong‘i"}
            </button>
            <button
              onClick={() => {
                setAdminToken(null);
                setAdmin(null);
              }}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-rose-500"
              title="Chiqish"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-sm">3d_Usta Admin</span>
          <div className="w-8" />
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {page === "overview" && <OverviewAnalyticsPage mode="overview" />}
          {page === "analytics" && <OverviewAnalyticsPage mode="analytics" />}
          {page === "orders" && <OrdersPage />}
          {page === "products" && <ProductsPage />}
          {page === "categories" && <CategoriesPage />}
          {page === "custom-requests" && <CustomRequestsPage />}
          {page === "quotations" && <QuotationsPage />}
          {page === "customers" && <CustomersPage />}
          {page === "promo-codes" && <PromoCodesPage />}
          {page === "payments" && <PaymentsPage />}
          {page === "notifications" && <NotificationsPage />}
          {page === "settings" && <StoreSettingsPage />}
          {page === "admin-users" && <AdminUsersPage />}
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardShell />
    </QueryClientProvider>
  );
}

export default App;
