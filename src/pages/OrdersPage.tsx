import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, Search, X } from "lucide-react";
import {
  apiRequest,
  formatUZS,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
} from "../lib/api";

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  telegram_username: string | null;
  status: string;
  payment_status: string;
  payment_method: string;
  delivery_method: string;
  total_amount: string;
  estimated_production_text: string;
  estimated_delivery_text: string;
  created_at: string;
}

interface OrderDetail extends OrderRow {
  region: string | null;
  district: string | null;
  delivery_address: string | null;
  internal_notes: string | null;
  items: Array<{
    id: string;
    product_name_snapshot: string;
    color_snapshot: string;
    size_snapshot: string;
    quantity: number;
    unit_price: string;
    line_total: string;
  }>;
  history: Array<{
    id: string;
    previous_status: string | null;
    new_status: string;
    changed_by_label: string | null;
    note: string | null;
    created_at: string;
  }>;
}

const NEXT_STATUSES = [
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export function OrdersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [paymentStatus, setPaymentStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", search, status, paymentStatus, page],
    queryFn: () =>
      apiRequest<{ total: number; items: OrderRow[] }>(
        `/admin/orders?search=${encodeURIComponent(search)}&status=${status}&paymentStatus=${paymentStatus}&page=${page}&limit=15`,
      ),
    refetchInterval: 15000,
  });

  const detailQuery = useQuery({
    queryKey: ["admin-order-detail", selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => apiRequest<OrderDetail>(`/admin/orders/${selectedId}`),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, nextStatus, noteText }: { id: string; nextStatus: string; noteText?: string }) =>
      apiRequest(`/admin/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus, note: noteText || undefined }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-order-detail", selectedId] });
      setNote("");
    },
  });

  const exportCsv = async () => {
    const csv = await apiRequest<string>("/admin/orders/export/csv");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Buyurtmalar</h2>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-sm font-medium hover:opacity-90"
        >
          <Download className="w-4 h-4" />
          CSV eksport
        </button>
      </div>

      <div className="flex flex-wrap gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buyurtma №, mijoz ismi yoki telefon..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="ALL">Barcha holatlar</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="ALL">Barcha to‘lovlar</option>
          <option value="PENDING">Kutilmoqda</option>
          <option value="PAID">To‘langan</option>
          <option value="FAILED">Xato</option>
        </select>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">Buyurtma №</th>
              <th className="p-4">Mijoz</th>
              <th className="p-4">Holat</th>
              <th className="p-4">To‘lov</th>
              <th className="p-4">Summa</th>
              <th className="p-4">Sana</th>
              <th className="p-4 text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  Yuklanmoqda...
                </td>
              </tr>
            ) : !data?.items.length ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-slate-500">
                  Buyurtmalar topilmadi
                </td>
              </tr>
            ) : (
              data.items.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="p-4 font-semibold">#{o.order_number}</td>
                  <td className="p-4">
                    <div>{o.customer_name}</div>
                    <div className="text-xs text-slate-500">{o.customer_phone}</div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${ORDER_STATUS_COLORS[o.status] || ""}`}>
                      {ORDER_STATUS_LABELS[o.status] || o.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-medium">
                      {o.payment_method} ({o.payment_status})
                    </span>
                  </td>
                  <td className="p-4 font-medium">{formatUZS(o.total_amount)}</td>
                  <td className="p-4 text-xs text-slate-500">
                    {new Date(o.created_at).toLocaleString("uz-UZ")}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedId(o.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 text-xs font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" /> Batafsil
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data && data.total > 15 && (
        <div className="flex items-center justify-end gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm disabled:opacity-50"
          >
            Oldingi
          </button>
          <span className="text-sm text-slate-500">Sahifa {page}</span>
          <button
            disabled={page * 15 >= data.total}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm disabled:opacity-50"
          >
            Keyingi
          </button>
        </div>
      )}

      {selectedId && detailQuery.data && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Buyurtma #{detailQuery.data.order_number}</h3>
              <button onClick={() => setSelectedId(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
              <div><span className="text-slate-500">Mijoz:</span> {detailQuery.data.customer_name}</div>
              <div><span className="text-slate-500">Telefon:</span> {detailQuery.data.customer_phone}</div>
              <div><span className="text-slate-500">Yetkazish:</span> {detailQuery.data.delivery_method}</div>
              <div><span className="text-slate-500">Jami:</span> {formatUZS(detailQuery.data.total_amount)}</div>
              <div><span className="text-slate-500">Tayyorlash:</span> {detailQuery.data.estimated_production_text}</div>
              <div><span className="text-slate-500">Yetkazish vaqti:</span> {detailQuery.data.estimated_delivery_text}</div>
            </div>

            <div>
              <h4 className="font-semibold mb-2 text-sm">Mahsulotlar</h4>
              <div className="space-y-2">
                {detailQuery.data.items.map((it) => (
                  <div key={it.id} className="flex justify-between text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span>
                      {it.product_name_snapshot} ({it.color_snapshot}, {it.size_snapshot}) × {it.quantity}
                    </span>
                    <span className="font-medium">{formatUZS(it.line_total)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Holatni o‘zgartirish</h4>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ixtiyoriy izoh..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
              />
              <div className="flex flex-wrap gap-2">
                {NEXT_STATUSES.map((st) => (
                  <button
                    key={st}
                    disabled={updateStatus.isPending || detailQuery.data.status === st}
                    onClick={() => updateStatus.mutate({ id: selectedId, nextStatus: st, noteText: note })}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
                  >
                    {ORDER_STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2 text-sm">Holat tarixi</h4>
              <div className="space-y-1.5 text-xs text-slate-500">
                {detailQuery.data.history.map((h) => (
                  <div key={h.id}>
                    {new Date(h.created_at).toLocaleString("uz-UZ")} —{" "}
                    <strong className="text-slate-700 dark:text-slate-200">{ORDER_STATUS_LABELS[h.new_status] || h.new_status}</strong>
                    {h.changed_by_label ? ` (${h.changed_by_label})` : ""}
                    {h.note ? ` — ${h.note}` : ""}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
