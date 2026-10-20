"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Pencil,
  Plus,
  Trash2,
  Search,
  ExternalLink,
  Package,
  Layers,
  Sparkles,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Category = {
  id: string;
  name: string;
  image_url: string | null;
  product_ids: string[] | null;
  created_at?: string;
};

type Product = {
  id: string;
  name: string;
  images?: string[];
};

export default function CategoriesManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [productsMap, setProductsMap] = useState<Map<string, Product>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch categories via admin API
      const catRes = await fetch("/api/admin/categories");
      const catJson = await catRes.json();
      const categoriesList: Category[] = catJson.categories || [];
      setCategories(categoriesList);

      // 2. Fetch products to resolve names and fallback thumbnails
      const { data: productsData } = await supabase
        .from("products")
        .select("id, name, images");

      const pMap = new Map<string, Product>();
      (productsData || []).forEach((p) => pMap.set(p.id, p));
      setProductsMap(pMap);
    } catch (err: any) {
      console.error("Failed to load categories:", err);
      setMessage({ type: "error", text: "Failed to load categories: " + err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteCategory = async (category: Category) => {
    if (!confirm(`Are you sure you want to delete "${category.name}"? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(category.id);
    setMessage(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(category.id)}`, {
        method: "DELETE",
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete category.");
      }

      setCategories((prev) => prev.filter((c) => c.id !== category.id));
      setMessage({ type: "success", text: `Category "${category.name}" was successfully deleted.` });
    } catch (err: any) {
      console.error("Delete error:", err);
      setMessage({ type: "error", text: err.message || "Failed to delete category." });
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered categories
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.toLowerCase();
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, searchQuery]);

  // Stats
  const totalCategories = categories.length;
  const totalMappedProducts = useMemo(() => {
    const uniqueIds = new Set<string>();
    categories.forEach((c) => {
      (c.product_ids || []).forEach((pid) => uniqueIds.add(pid));
    });
    return uniqueIds.size;
  }, [categories]);

  const categoriesWithCustomCover = useMemo(() => {
    return categories.filter((c) => Boolean(c.image_url && String(c.image_url).trim())).length;
  }, [categories]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-amber-900 mb-3" />
        <p className="text-sm font-medium">Loading categories...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Category Management</h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage product collections, custom cover photos, and mapped products displayed on your storefront
          </p>
        </div>

        <Link
          href="/admin/categories/add"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-900 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-amber-800 transition shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </Link>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-900 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Categories</p>
            <p className="text-2xl font-black text-gray-900 mt-0.5">{totalCategories}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Unique Products Mapped</p>
            <p className="text-2xl font-black text-gray-900 mt-0.5">{totalMappedProducts}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-900 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Custom Cover Photos</p>
            <p className="text-2xl font-black text-gray-900 mt-0.5">
              {categoriesWithCustomCover} / {totalCategories}
            </p>
          </div>
        </div>
      </div>

      {/* Notification Banner */}
      {message && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          )}
          <span className="text-sm font-medium">{message.text}</span>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories by name..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
            />
          </div>

          <span className="text-xs font-semibold text-gray-400">
            Showing {filteredCategories.length} of {categories.length} categories
          </span>
        </div>

        {/* Categories Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Mapped Products</th>
                <th className="px-6 py-3.5">Cover Type</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-medium text-xs">No categories found matching your query.</p>
                  </td>
                </tr>
              ) : (
                filteredCategories.map((category) => {
                  const hasCustomCover = Boolean(category.image_url && String(category.image_url).trim());
                  
                  // Resolve fallback thumbnail from mapped product if no custom cover
                  let displayImage = category.image_url ? String(category.image_url).trim().replace(/\\/g, "/") : "";
                  if (!displayImage && category.product_ids && category.product_ids.length > 0) {
                    for (const pid of category.product_ids) {
                      const p = productsMap.get(pid);
                      if (p && p.images && p.images.length > 0 && p.images[0]) {
                        displayImage = String(p.images[0]).replace(/\\/g, "/");
                        break;
                      }
                    }
                  }

                  const mappedCount = category.product_ids?.length || 0;
                  const sampleNames = (category.product_ids || [])
                    .slice(0, 3)
                    .map((pid) => productsMap.get(pid)?.name)
                    .filter(Boolean);

                  return (
                    <tr key={category.id} className="hover:bg-amber-50/20 transition-colors">
                      {/* Name & Thumbnail */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                            {displayImage ? (
                              <Image
                                src={displayImage}
                                alt={category.name}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-300">
                                <Package className="w-6 h-6" />
                              </div>
                            )}
                          </div>

                          <div>
                            <p className="font-bold text-gray-900">{category.name}</p>
                            <Link
                              href={`/shop?category_id=${category.id}&category_name=${encodeURIComponent(category.name)}`}
                              target="_blank"
                              className="text-[11px] font-semibold text-amber-900 hover:underline inline-flex items-center gap-1 mt-0.5"
                            >
                              <span>View Products in Store</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </td>

                      {/* Mapped Products */}
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100/70 text-amber-950">
                            {mappedCount} Products
                          </span>
                          {sampleNames.length > 0 && (
                            <p className="text-[11px] text-gray-500 max-w-xs truncate">
                              {sampleNames.join(", ")}
                              {mappedCount > 3 ? ` +${mappedCount - 3} more` : ""}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Cover Type Badge */}
                      <td className="px-6 py-4">
                        {hasCustomCover ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Custom Cover
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                            Auto from Product
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/categories/${category.id}`}
                            className="p-2 text-gray-500 hover:text-amber-900 hover:bg-amber-50 rounded-lg transition"
                            title="Edit Category"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            disabled={deletingId === category.id}
                            onClick={() => handleDeleteCategory(category)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer disabled:opacity-50"
                            title="Delete Category"
                          >
                            {deletingId === category.id ? (
                              <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
