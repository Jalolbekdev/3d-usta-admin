import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { apiRequest, formatUZS } from "../lib/api";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
}

interface ProductRow {
  id: string;
  name: string;
  category_id: string;
  category_name: string;
  price: string;
  material: string;
  production_duration: number;
  production_unit: "hours" | "days";
  delivery_duration: number;
  delivery_unit: "hours" | "days";
  is_available: boolean;
  is_published: boolean;
  colors: string[];
  sizes: string[];
}

export function ProductsPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    price: 100000,
    material: "PLA",
    productionDuration: 2,
    productionUnit: "days" as "hours" | "days",
    deliveryDuration: 1,
    deliveryUnit: "days" as "hours" | "days",
    description: "",
    colors: "Oq, Qora, Ko‘k",
    sizes: "Kichik, Standart, Katta",
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: () => apiRequest<ProductRow[]>("/admin/products"),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => apiRequest<CategoryRow[]>("/admin/categories"),
  });

  const createProd = useMutation({
    mutationFn: () =>
      apiRequest("/admin/products", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          categoryId: form.categoryId || categories[0]?.id,
          price: Number(form.price),
          colors: form.colors.split(",").map((s) => s.trim()).filter(Boolean),
          sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      setShowCreate(false);
      setForm({ ...form, name: "", description: "" });
    },
  });

  const togglePublish = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      apiRequest(`/admin/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-products"] }),
  });

  const deleteProd = useMutation({
    mutationFn: (id: string) => apiRequest(`/admin/products/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-products"] }),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Mahsulotlar</h2>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Yangi mahsulot
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createProd.mutate();
          }}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="Mahsulot nomi"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          />
          <select
            value={form.categoryId || categories[0]?.id || ""}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            placeholder="Narx (UZS)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          />
          <input
            placeholder="Material (PLA, PETG...)"
            value={form.material}
            onChange={(e) => setForm({ ...form, material: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={form.productionDuration}
              onChange={(e) => setForm({ ...form, productionDuration: Number(e.target.value) })}
              className="w-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
            />
            <select
              value={form.productionUnit}
              onChange={(e) => setForm({ ...form, productionUnit: e.target.value as "hours" | "days" })}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="days">kun (tayyorlash)</option>
              <option value="hours">soat (tayyorlash)</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={form.deliveryDuration}
              onChange={(e) => setForm({ ...form, deliveryDuration: Number(e.target.value) })}
              className="w-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
            />
            <select
              value={form.deliveryUnit}
              onChange={(e) => setForm({ ...form, deliveryUnit: e.target.value as "hours" | "days" })}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="days">kun (yetkazish)</option>
              <option value="hours">soat (yetkazish)</option>
            </select>
          </div>
          <input
            placeholder="Ranglar (vergul bilan)"
            value={form.colors}
            onChange={(e) => setForm({ ...form, colors: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          />
          <input
            placeholder="O‘lchamlar (vergul bilan)"
            value={form.sizes}
            onChange={(e) => setForm({ ...form, sizes: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-sm"
          />
          <button
            type="submit"
            disabled={createProd.isPending}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium"
          >
            Saqlash
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
            <tr>
              <th className="p-4">Nomi</th>
              <th className="p-4">Kategoriya</th>
              <th className="p-4">Narx</th>
              <th className="p-4">Tayyorlash / Yetkazish</th>
              <th className="p-4">Holat</th>
              <th className="p-4 text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">Yuklanmoqda...</td></tr>
            ) : (
              products.map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-medium">
                    <div>{p.name}</div>
                    <div className="text-xs text-slate-500">{p.material}</div>
                  </td>
                  <td className="p-4">{p.category_name}</td>
                  <td className="p-4 font-semibold">{formatUZS(p.price)}</td>
                  <td className="p-4 text-xs text-slate-500">
                    {p.production_duration} {p.production_unit} / {p.delivery_duration} {p.delivery_unit}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => togglePublish.mutate({ id: p.id, isPublished: !p.is_published })}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        p.is_published
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {p.is_published ? "Chop etilgan" : "Yashirin"}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => deleteProd.mutate(p.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CategoriesPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => apiRequest<CategoryRow[]>("/admin/categories"),
  });

  const createCat = useMutation({
    mutationFn: () =>
      apiRequest("/admin/categories", {
        method: "POST",
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setName("");
    },
  });

  const deleteCat = useMutation({
    mutationFn: (id: string) => apiRequest(`/admin/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-categories"] }),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">Kategoriyalar</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createCat.mutate();
        }}
        className="flex gap-3 max-w-md"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Yangi kategoriya nomi..."
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
        <button className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">Qo‘shish</button>
      </form>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {categories.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between">
            <div>
              <div className="font-medium">{c.name}</div>
              <div className="text-xs text-slate-500">/{c.slug}</div>
            </div>
            <button onClick={() => deleteCat.mutate(c.id)} className="text-rose-500 p-1.5">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
