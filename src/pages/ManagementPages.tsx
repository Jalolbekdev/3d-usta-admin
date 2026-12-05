import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { apiRequest, formatUZS } from "../lib/api";

export function CustomersPage() {
  const { data: customers = [] } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          telegram_id: string;
          telegram_username: string | null;
          full_name: string;
          phone: string | null;
          total_orders: number;
          total_paid_spending: string;
          created_at: string;
        }>
      >("/admin/customers"),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Mijozlar</h2>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">Ism</th>
              <th className="p-4">Telefon</th>
              <th className="p-4">Telegram</th>
              <th className="p-4">Buyurtmalar</th>
              <th className="p-4">To‘langan xarid</th>
              <th className="p-4">Ro‘yxatdan o‘tgan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-medium">{c.full_name}</td>
                <td className="p-4">{c.phone || "—"}</td>
                <td className="p-4 text-xs text-slate-500">
                  {c.telegram_username ? `@${c.telegram_username}` : c.telegram_id}
                </td>
                <td className="p-4">{c.total_orders}</td>
                <td className="p-4 font-semibold">{formatUZS(c.total_paid_spending)}</td>
                <td className="p-4 text-xs text-slate-500">{new Date(c.created_at).toLocaleDateString("uz-UZ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PromoCodesPage() {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [discountValue, setDiscountValue] = useState(10);
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");

  const { data: promos = [] } = useQuery({
    queryKey: ["admin-promos"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          code: string;
          discount_type: string;
          discount_value: string;
          current_usage_count: number;
          total_usage_limit: number | null;
          is_active: boolean;
        }>
      >("/admin/promo-codes"),
  });

  const createPromo = useMutation({
    mutationFn: () =>
      apiRequest("/admin/promo-codes", {
        method: "POST",
        body: JSON.stringify({ code, discountType, discountValue: Number(discountValue) }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-promos"] });
      setCode("");
    },
  });

  const deletePromo = useMutation({
    mutationFn: (id: string) => apiRequest(`/admin/promo-codes/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-promos"] }),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Promokodlar</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) createPromo.mutate();
        }}
        className="flex flex-wrap gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800"
      >
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Kod (masalan: YANGI20)"
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="percentage">Foiz (%)</option>
          <option value="fixed">Aniq summa (UZS)</option>
        </select>
        <input
          type="number"
          required
          value={discountValue}
          onChange={(e) => setDiscountValue(Number(e.target.value))}
          className="w-32 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
        />
        <button className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Yaratish</button>
      </form>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">Kod</th>
              <th className="p-4">Chegirma</th>
              <th className="p-4">Foydalanilgan</th>
              <th className="p-4">Holat</th>
              <th className="p-4 text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {promos.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-mono font-bold">{p.code}</td>
                <td className="p-4">
                  {p.discount_type === "percentage" ? `${p.discount_value}%` : formatUZS(p.discount_value)}
                </td>
                <td className="p-4">{p.current_usage_count} / {p.total_usage_limit ?? "∞"}</td>
                <td className="p-4">{p.is_active ? "Faol" : "Nofaol"}</td>
                <td className="p-4 text-right">
                  <button onClick={() => deletePromo.mutate(p.id)} className="text-rose-500 p-1.5">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaymentsPage() {
  const { data: payments = [] } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          order_number: string;
          customer_name: string;
          provider: string;
          amount: string;
          status: string;
          created_at: string;
        }>
      >("/admin/payments"),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">To‘lovlar</h2>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">Buyurtma №</th>
              <th className="p-4">Mijoz</th>
              <th className="p-4">Tizim</th>
              <th className="p-4">Summa</th>
              <th className="p-4">Holat</th>
              <th className="p-4">Sana</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-semibold">#{p.order_number}</td>
                <td className="p-4">{p.customer_name}</td>
                <td className="p-4">{p.provider}</td>
                <td className="p-4 font-medium">{formatUZS(p.amount)}</td>
                <td className="p-4">{p.status}</td>
                <td className="p-4 text-xs text-slate-500">{new Date(p.created_at).toLocaleString("uz-UZ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const { data: logs = [] } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          title: string;
          message: string;
          event_type: string;
          delivery_status: string | null;
          created_at: string;
        }>
      >("/admin/notifications"),
  });

  const broadcast = useMutation({
    mutationFn: () =>
      apiRequest("/admin/notifications/broadcast", {
        method: "POST",
        body: JSON.stringify({ title, message }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
      setTitle("");
      setMessage("");
    },
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Bildirishnomalar</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          broadcast.mutate();
        }}
        className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 max-w-xl"
      >
        <h3 className="font-semibold text-sm">Barcha mijozlarga e’lon yuborish</h3>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sarlavha"
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
        />
        <textarea
          required
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Xabar matni..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
        />
        <button className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
          Yuborish
        </button>
      </form>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {logs.map((n) => (
          <div key={n.id} className="p-4">
            <div className="flex justify-between text-sm font-medium">
              <span>{n.title}</span>
              <span className="text-xs text-slate-500">{n.delivery_status || "IN_APP"}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{n.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StoreSettingsPage() {
  const qc = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ["admin-store-settings"],
    queryFn: () => apiRequest<Record<string, unknown>>("/admin/store-settings"),
  });

  const [form, setForm] = useState<Record<string, unknown>>({});
  const merged = { ...(settings || {}), ...form };

  const save = useMutation({
    mutationFn: () =>
      apiRequest("/admin/store-settings", {
        method: "PATCH",
        body: JSON.stringify(form),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-store-settings"] }),
  });

  return (
    <div className="space-y-5 max-w-2xl">
      <h2 className="text-2xl font-bold">Do‘kon sozlamalari</h2>
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        {[
          { key: "store_name", label: "Do‘kon nomi" },
          { key: "contact_phone", label: "Telefon" },
          { key: "telegram_username", label: "Telegram username" },
          { key: "working_hours", label: "Ish vaqti" },
          { key: "pickup_address", label: "Olib ketish manzili" },
          { key: "store_announcement", label: "E’lon matni" },
        ].map((f) => (
          <div key={f.key}>
            <label className="text-xs text-slate-500">{f.label}</label>
            <input
              value={String(merged[f.key] ?? "")}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
        ))}
        <button
          onClick={() => save.mutate()}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          Saqlash
        </button>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          email: string;
          full_name: string;
          role: string;
          telegram_id: string | null;
          is_active: boolean;
        }>
      >("/admin/users"),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Administratorlar</h2>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">Ism</th>
              <th className="p-4">Email</th>
              <th className="p-4">Rol</th>
              <th className="p-4">Telegram ID</th>
              <th className="p-4">Holat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-4 font-medium">{u.full_name}</td>
                <td className="p-4">{u.email}</td>
                <td className="p-4 font-mono text-xs">{u.role}</td>
                <td className="p-4">{u.telegram_id || "—"}</td>
                <td className="p-4">{u.is_active ? "Faol" : "Nofaol"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
