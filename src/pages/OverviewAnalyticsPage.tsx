import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ShoppingBag, Clock, CheckCircle2, XCircle, Wallet, TrendingUp, AlertCircle } from "lucide-react";
import { apiRequest, formatUZS } from "../lib/api";

interface AnalyticsData {
  summary: {
    totalOrders: number;
    newOrders: number;
    inProductionOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    paidRevenue: number;
    unpaidTotal: number;
    monthlyPaidRevenue: number;
    weeklyPaidRevenue: number;
    averageOrderValue: number;
  };
  revenueSeries: Array<{ day: string; paidRevenue: number; unpaidTotal: number; ordersCount: number }>;
  popularProducts: Array<{ name: string; quantity: number; sales: number }>;
  customerGrowth: Array<{ day: string; newCustomers: number }>;
}

export function OverviewAnalyticsPage({ mode }: { mode: "overview" | "analytics" }) {
  const [from, setFrom] = useState(() =>
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-analytics", from, to],
    queryFn: () => apiRequest<AnalyticsData>(`/admin/analytics?from=${from}&to=${to}`),
    refetchInterval: 30000,
  });

  if (isLoading) return <div className="p-6 text-slate-500">Yuklanmoqda...</div>;
  if (error || !data) {
    return (
      <div className="p-6 text-rose-500">
        Statistikani yuklashda xatolik: {error instanceof Error ? error.message : "Noma’lum xato"}
      </div>
    );
  }

  const s = data.summary;

  const kpis = [
    { label: "Jami buyurtmalar", value: s.totalOrders, icon: ShoppingBag, color: "text-indigo-600" },
    { label: "Yangi buyurtmalar", value: s.newOrders, icon: AlertCircle, color: "text-blue-600" },
    { label: "Tayyorlanmoqda", value: s.inProductionOrders, icon: Clock, color: "text-amber-600" },
    { label: "Yakunlangan", value: s.completedOrders, icon: CheckCircle2, color: "text-emerald-600" },
    { label: "Bekor qilingan", value: s.cancelledOrders, icon: XCircle, color: "text-rose-600" },
    { label: "To‘langan tushum", value: formatUZS(s.paidRevenue), icon: Wallet, color: "text-emerald-600" },
    { label: "To‘lanmagan summa", value: formatUZS(s.unpaidTotal), icon: Wallet, color: "text-slate-500" },
    { label: "O‘rtacha chek (AOV)", value: formatUZS(s.averageOrderValue), icon: TrendingUp, color: "text-violet-600" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{mode === "overview" ? "Umumiy ko‘rinish" : "Analitika"}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            To‘langan tushum va to‘lanmagan buyurtmalar alohida hisoblanadi
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="text-sm bg-transparent px-2 py-1 rounded border border-slate-200 dark:border-slate-700"
          />
          <span className="text-slate-400">—</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="text-sm bg-transparent px-2 py-1 rounded border border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{k.label}</span>
                <Icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div className="text-xl font-bold">{k.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 mb-1">Haftalik to‘langan tushum (7 kun)</div>
          <div className="text-2xl font-bold text-emerald-600">{formatUZS(s.weeklyPaidRevenue)}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 mb-1">Oylik to‘langan tushum (30 kun)</div>
          <div className="text-2xl font-bold text-indigo-600">{formatUZS(s.monthlyPaidRevenue)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold mb-4">Tushum dinamikasi (To‘langan vs To‘lanmagan)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => formatUZS(v)} />
                <Area type="monotone" dataKey="paidRevenue" name="To‘langan" stroke="#10b981" fill="#10b981" fillOpacity={0.25} />
                <Area type="monotone" dataKey="unpaidTotal" name="To‘lanmagan" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold mb-4">Ommabop mahsulotlar</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.popularProducts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="quantity" name="Soni" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {mode === "analytics" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
          <h3 className="font-semibold mb-4">Mijozlar o‘sishi</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.customerGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="newCustomers" name="Yangi mijozlar" stroke="#0ea5e9" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
