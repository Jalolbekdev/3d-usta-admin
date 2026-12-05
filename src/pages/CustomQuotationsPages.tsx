import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { apiRequest, formatUZS } from "../lib/api";

interface CustomRequestRow {
  id: string;
  request_number: string;
  product_name: string;
  description: string;
  material_preference: string;
  color_preference: string;
  dimensions: string;
  quantity: number;
  status: string;
  customer_name: string;
  customer_phone: string | null;
  files: Array<{ id: string; filename: string; role: string }> | null;
  latest_quotation: { quoted_price: string; status: string } | null;
}

export function CustomRequestsPage() {
  const qc = useQueryClient();
  const [quoteTarget, setQuoteTarget] = useState<string | null>(null);
  const [price, setPrice] = useState(150000);
  const [prodDays, setProdDays] = useState(3);
  const [note, setNote] = useState("");

  const { data: requests = [] } = useQuery({
    queryKey: ["admin-custom-requests"],
    queryFn: () => apiRequest<CustomRequestRow[]>("/admin/custom-requests"),
  });

  const sendQuote = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/custom-requests/${quoteTarget}/quotations`, {
        method: "POST",
        body: JSON.stringify({
          quotedPrice: Number(price),
          productionDuration: Number(prodDays),
          productionUnit: "days",
          deliveryDuration: 1,
          deliveryUnit: "days",
          adminNote: note || undefined,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-custom-requests"] });
      qc.invalidateQueries({ queryKey: ["admin-quotations"] });
      setQuoteTarget(null);
      setNote("");
    },
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Maxsus 3D so‘rovlar</h2>
      <div className="grid gap-4">
        {requests.map((r) => (
          <div key={r.id} className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-mono text-indigo-600">#{r.request_number}</span>
                <h3 className="font-bold text-lg">{r.product_name}</h3>
                <p className="text-xs text-slate-500">
                  Mijoz: {r.customer_name} ({r.customer_phone || "tel yo‘q"})
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800">
                {r.status}
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">{r.description}</p>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500">
              <span>Material: <strong>{r.material_preference}</strong></span>
              <span>Rang: <strong>{r.color_preference}</strong></span>
              <span>O‘lcham: <strong>{r.dimensions}</strong></span>
              <span>Soni: <strong>{r.quantity}</strong></span>
            </div>

            {r.files && r.files.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {r.files.map((f) => (
                  <button
                    key={f.id}
                    onClick={async () => {
                      const res = await apiRequest<{ url: string }>(`/admin/custom-requests/file/${f.id}/url`);
                      window.open(res.url, "_blank");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 text-xs"
                  >
                    📎 {f.filename}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {r.latest_quotation ? (
                <div className="text-sm font-semibold text-emerald-600">
                  Taklif: {formatUZS(r.latest_quotation.quoted_price)} ({r.latest_quotation.status})
                </div>
              ) : (
                <div />
              )}
              <button
                onClick={() => setQuoteTarget(r.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium"
              >
                <Send className="w-3.5 h-3.5" /> Narx taklifi yuborish
              </button>
            </div>
          </div>
        ))}
      </div>

      {quoteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuote.mutate();
            }}
            className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full space-y-4 border border-slate-200 dark:border-slate-800"
          >
            <h3 className="font-bold text-lg">Narx taklifi yuborish</h3>
            <div>
              <label className="text-xs text-slate-500">Narx (UZS)</label>
              <input
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Tayyorlash muddati (kun)</label>
              <input
                type="number"
                min={1}
                required
                value={prodDays}
                onChange={(e) => setProdDays(Number(e.target.value))}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500">Izoh</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setQuoteTarget(null)} className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700">
                Bekor
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                Yuborish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function QuotationsPage() {
  const { data: quotes = [] } = useQuery({
    queryKey: ["admin-quotations"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          request_number: string;
          product_name: string;
          customer_name: string;
          quoted_price: string;
          status: string;
          created_at: string;
        }>
      >("/admin/quotations"),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Narx takliflari (Quotations)</h2>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">So‘rov №</th>
              <th className="p-4">Mahsulot</th>
              <th className="p-4">Mijoz</th>
              <th className="p-4">Taklif narxi</th>
              <th className="p-4">Holat</th>
              <th className="p-4">Sana</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {quotes.map((q) => (
              <tr key={q.id}>
                <td className="p-4 font-mono">#{q.request_number}</td>
                <td className="p-4 font-medium">{q.product_name}</td>
                <td className="p-4">{q.customer_name}</td>
                <td className="p-4 font-semibold">{formatUZS(q.quoted_price)}</td>
                <td className="p-4">{q.status}</td>
                <td className="p-4 text-xs text-slate-500">{new Date(q.created_at).toLocaleString("uz-UZ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
