"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  X,
  Image as ImageIcon,
  Link2,
  MousePointerClick,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type BannerObjectFit = "cover" | "contain" | "fill";

type Banner = {
  id: string;
  image_url: string;
  title: string;
  subtitle: string;
  target_url: string;
  show_button: boolean;
  button_text: string;
  object_fit: BannerObjectFit;
  duration_ms: number;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
};

type ProductOption = {
  id: string;
  name: string;
  slug: string;
};

type BannerFormState = {
  id?: string;
  image_url: string;
  title: string;
  subtitle: string;
  target_url: string;
  show_button: boolean;
  button_text: string;
  object_fit: BannerObjectFit;
  duration_seconds: number;
  sort_order: number;
  is_active: boolean;
};

const EMPTY_FORM: BannerFormState = {
  image_url: "",
  title: "",
  subtitle: "",
  target_url: "",
  show_button: false,
  button_text: "Shop Now",
  object_fit: "contain",
  duration_seconds: 5,
  sort_order: 0,
  is_active: true,
};

export default function BannersManagementPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const getAuthHeaders = async (includeJson = true): Promise<Record<string, string>> => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    const headers: Record<string, string> = {};
    if (includeJson) headers["Content-Type"] = "application/json";
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const headers = await getAuthHeaders(false);
      const [bannersRes, productsRes] = await Promise.all([
        fetch("/api/admin/banners", { credentials: "include", headers }),
        supabase.from("products").select("id, name, slug").order("name", { ascending: true }),
      ]);

      const bannersJson = await bannersRes.json();
      if (!bannersRes.ok) {
        throw new Error(bannersJson.error || "Failed to load banners.");
      }

      setBanners(bannersJson.banners || []);
      setProducts(
        (productsRes.data || []).filter((p: any) => p?.slug && p?.name) as ProductOption[]
      );
    } catch (err: any) {
      console.error("Failed to load banners:", err);
      setMessage({ type: "error", text: err.message || "Failed to load banners." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setMessage(null);
    const maxOrder = banners.reduce((max, b) => Math.max(max, b.sort_order ?? 0), -1);
    setForm({
      ...EMPTY_FORM,
      sort_order: maxOrder + 1,
    });
    setShowModal(true);
  };

  const openEditModal = (banner: Banner) => {
    setMessage(null);
    setForm({
      id: banner.id,
      image_url: banner.image_url || "",
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      target_url: banner.target_url || "",
      show_button: Boolean(banner.show_button),
      button_text: banner.button_text || "Shop Now",
      object_fit: banner.object_fit || "contain",
      duration_seconds: Math.max(1, Math.round((banner.duration_ms || 5000) / 1000)),
      sort_order: banner.sort_order ?? 0,
      is_active: banner.is_active !== false,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm(EMPTY_FORM);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage(null);

    try {
      const headers = await getAuthHeaders(false);
      const formData = new FormData();
      formData.append("file", file);
      // Reuse existing allowed Supabase Storage bucket
      formData.append("bucket", "products");

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        headers,
        body: formData,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload image.");
      }

      setForm((prev) => ({ ...prev, image_url: json.url }));
      setMessage({ type: "success", text: "Banner image uploaded successfully." });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Image upload failed." });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.image_url.trim()) {
      setMessage({ type: "error", text: "Please upload a banner image or provide an image URL." });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const headers = await getAuthHeaders(true);
      const isEdit = Boolean(form.id);
      const payload = {
        ...(isEdit ? { id: form.id } : {}),
        image_url: form.image_url.trim(),
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        target_url: form.target_url.trim(),
        show_button: form.show_button,
        button_text: form.button_text.trim() || "Shop Now",
        object_fit: form.object_fit,
        duration_ms: Math.max(1000, Math.round((Number(form.duration_seconds) || 5) * 1000)),
        sort_order: Number.isFinite(Number(form.sort_order)) ? Number(form.sort_order) : 0,
        is_active: form.is_active,
      };

      const res = await fetch("/api/admin/banners", {
        method: isEdit ? "PUT" : "POST",
        credentials: "include",
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save banner.");
      }

      setMessage({
        type: "success",
        text: isEdit
          ? "Banner updated. Changes are live on the storefront."
          : "Banner added. It is now live on the storefront.",
      });
      closeModal();
      await loadData();
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to save banner." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBanner = async (banner: Banner) => {
    const label = banner.title || banner.image_url;
    if (!confirm(`Delete banner "${label}"? This will remove it from the storefront immediately.`)) {
      return;
    }

    setDeletingId(banner.id);
    setMessage(null);

    try {
      const headers = await getAuthHeaders(false);
      const res = await fetch(`/api/admin/banners?id=${encodeURIComponent(banner.id)}`, {
        method: "DELETE",
        credentials: "include",
        headers,
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete banner.");
      }

      setBanners((prev) => prev.filter((b) => b.id !== banner.id));
      setMessage({ type: "success", text: "Banner deleted successfully." });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to delete banner." });
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleActive = async (banner: Banner) => {
    setTogglingId(banner.id);
    setMessage(null);

    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/admin/banners", {
        method: "PUT",
        credentials: "include",
        headers,
        body: JSON.stringify({ id: banner.id, is_active: !banner.is_active }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update banner visibility.");
      }

      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? { ...b, is_active: !b.is_active } : b))
      );
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to update banner." });
    } finally {
      setTogglingId(null);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= banners.length) return;

    const current = banners[index];
    const target = banners[swapIndex];
    const currentOrder = current.sort_order ?? index;
    const targetOrder = target.sort_order ?? swapIndex;
    const newCurrentOrder = currentOrder === targetOrder ? swapIndex : targetOrder;
    const newTargetOrder = currentOrder === targetOrder ? index : currentOrder;

    setReorderingId(current.id);
    setMessage(null);

    try {
      const headers = await getAuthHeaders(true);
      const [res1, res2] = await Promise.all([
        fetch("/api/admin/banners", {
          method: "PUT",
          credentials: "include",
          headers,
          body: JSON.stringify({ id: current.id, sort_order: newCurrentOrder }),
        }),
        fetch("/api/admin/banners", {
          method: "PUT",
          credentials: "include",
          headers,
          body: JSON.stringify({ id: target.id, sort_order: newTargetOrder }),
        }),
      ]);

      if (!res1.ok || !res2.ok) {
        throw new Error("Failed to reorder banners.");
      }

      const updated = [...banners];
      updated[index] = { ...current, sort_order: newCurrentOrder };
      updated[swapIndex] = { ...target, sort_order: newTargetOrder };
      updated.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      setBanners(updated);
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to reorder banners." });
    } finally {
      setReorderingId(null);
    }
  };

  const hasTargetUrl = Boolean(form.target_url.trim());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Homepage Banners</h1>
          <p className="text-sm text-gray-500 mt-1">
            Add, edit, reorder, or delete homepage slider banners and map each banner to a product URL. Changes sync live.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-900 text-white rounded-lg font-medium hover:bg-amber-800 transition-colors shrink-0"
        >
          <Plus size={18} />
          Add Banner
        </button>
      </div>

      {/* Status Message */}
      {message && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm border ${
            message.type === "success"
              ? "bg-green-50 text-green-800 border-green-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            className="ml-auto text-current opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-xl p-12 flex items-center justify-center gap-2 text-gray-500 border border-gray-100">
          <Loader2 className="animate-spin" size={20} />
          <span>Loading banners...</span>
        </div>
      ) : banners.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <ImageIcon className="mx-auto text-gray-300 mb-3" size={40} />
          <h2 className="text-lg font-semibold text-gray-800">No banners configured</h2>
          <p className="text-sm text-gray-500 mt-1 mb-5">
            Run <code className="bg-gray-100 px-1.5 py-0.5 rounded">create_banners_table.sql</code> in Supabase to seed the existing 6 banners, or add a new banner here.
          </p>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-amber-900 text-white rounded-lg text-sm font-medium hover:bg-amber-800"
          >
            <Plus size={16} />
            Add First Banner
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {banners.map((banner, index) => {
            const hasLink = Boolean(banner.target_url && banner.target_url.trim());
            const clickMode = !hasLink
              ? "Not clickable"
              : banner.show_button
              ? `Button: "${banner.button_text || "Shop Now"}"`
              : "Whole banner clickable";

            return (
              <div
                key={banner.id}
                className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-opacity ${
                  banner.is_active ? "border-gray-100" : "border-gray-200 opacity-70"
                }`}
              >
                <div className="flex flex-col md:flex-row">
                  {/* Thumbnail Preview */}
                  <div className="relative w-full md:w-72 aspect-[2.3/1] md:aspect-auto md:h-36 bg-gray-100 shrink-0">
                    <Image
                      src={banner.image_url}
                      alt={banner.title || `Banner ${index + 1}`}
                      fill
                      className={
                        banner.object_fit === "fill"
                          ? "object-fill"
                          : banner.object_fit === "cover"
                          ? "object-cover"
                          : "object-contain"
                      }
                      sizes="288px"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 text-[11px] font-semibold bg-black/70 text-white rounded">
                      #{index + 1}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 p-4 flex flex-col justify-between gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-gray-900">
                            {banner.title || `Banner ${index + 1}`}
                          </h3>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              banner.is_active
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-200 text-gray-600"
                            }`}
                          >
                            {banner.is_active ? "Active" : "Hidden"}
                          </span>
                        </div>
                        {banner.subtitle && (
                          <p className="text-sm text-gray-500 mt-0.5">{banner.subtitle}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <span className="bg-gray-100 px-2 py-1 rounded">
                          {Math.round((banner.duration_ms || 5000) / 1000)}s
                        </span>
                        <span className="bg-gray-100 px-2 py-1 rounded capitalize">
                          {banner.object_fit || "contain"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-100">
                        <MousePointerClick size={13} />
                        {clickMode}
                      </span>

                      {hasLink ? (
                        <Link
                          href={banner.target_url}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100 hover:underline max-w-full truncate"
                        >
                          <Link2 size={13} />
                          <span className="truncate">{banner.target_url}</span>
                          <ExternalLink size={11} />
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gray-100 text-gray-500">
                          <Link2 size={13} />
                          No link mapped
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                      <button
                        onClick={() => handleMove(index, "up")}
                        disabled={index === 0 || reorderingId === banner.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-40"
                        title="Move up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        onClick={() => handleMove(index, "down")}
                        disabled={index === banners.length - 1 || reorderingId === banner.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-40"
                        title="Move down"
                      >
                        <ArrowDown size={14} />
                      </button>

                      <button
                        onClick={() => handleToggleActive(banner)}
                        disabled={togglingId === banner.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-50"
                      >
                        {banner.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                        {banner.is_active ? "Hide" : "Show"}
                      </button>

                      <button
                        onClick={() => openEditModal(banner)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 rounded-md hover:bg-amber-100"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>

                      <button
                        onClick={() => handleDeleteBanner(banner)}
                        disabled={deletingId === banner.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-md hover:bg-red-100 ml-auto disabled:opacity-50"
                      >
                        {deletingId === banner.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold text-gray-900">
                {form.id ? "Edit Banner" : "Add New Banner"}
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="p-6 space-y-5">
              {/* Image Upload & URL */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Banner Image *
                </label>
                {form.image_url && (
                  <div className="relative w-full aspect-[2.3/1] rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                    <Image
                      src={form.image_url}
                      alt="Banner preview"
                      fill
                      className={
                        form.object_fit === "fill"
                          ? "object-fill"
                          : form.object_fit === "cover"
                          ? "object-cover"
                          : "object-contain"
                      }
                      sizes="640px"
                    />
                    {hasTargetUrl && form.show_button && (
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full bg-black text-white text-xs font-medium shadow">
                        {form.button_text.trim() || "Shop Now"}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-sm font-medium cursor-pointer shrink-0">
                    {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    {uploading ? "Uploading..." : "Upload Image"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={uploading}
                    />
                  </label>
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) => setForm((prev) => ({ ...prev, image_url: e.target.value }))}
                    placeholder="Or paste image URL / /BS_assets/banner.jpg"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
              </div>

              {/* Title & Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title (alt text / label)
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Summer Glow Kit"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                    placeholder="Optional internal note"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Product URL Mapping */}
              <div className="space-y-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <Link2 size={16} />
                  Product URL Mapping
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Quick-pick a Product (auto-fills link below)
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      const slug = e.target.value;
                      if (slug) {
                        setForm((prev) => ({ ...prev, target_url: `/product/${slug}` }));
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">— Select a product —</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.slug}>
                        {product.name} (/product/{product.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Target URL (leave blank to make banner non-clickable)
                  </label>
                  <input
                    type="text"
                    value={form.target_url}
                    onChange={(e) => setForm((prev) => ({ ...prev, target_url: e.target.value }))}
                    placeholder="/product/your-product-slug or /shop"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Shop Now Button Toggle */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-gray-200">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.show_button}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, show_button: e.target.checked }))
                      }
                      className="rounded border-gray-300 text-amber-900 focus:ring-amber-500"
                    />
                    Show &ldquo;Shop Now&rdquo; button on banner
                  </label>

                  {form.show_button && (
                    <input
                      type="text"
                      value={form.button_text}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, button_text: e.target.value }))
                      }
                      placeholder="Shop Now"
                      className="sm:ml-auto px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white w-full sm:w-44 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  )}
                </div>

                <p className="text-xs text-gray-500">
                  {!hasTargetUrl
                    ? "No URL mapped: the banner will not be clickable and the Shop Now button will be disabled/hidden."
                    : form.show_button
                    ? "Button is enabled: only clicking the button will redirect to the mapped URL."
                    : "Button is hidden: clicking anywhere on the banner will redirect to the mapped URL."}
                </p>
              </div>

              {/* Display Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Image Fit
                  </label>
                  <select
                    value={form.object_fit}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        object_fit: e.target.value as BannerObjectFit,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="contain">Contain</option>
                    <option value="cover">Cover</option>
                    <option value="fill">Fill</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duration (seconds)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={form.duration_seconds}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        duration_seconds: Number(e.target.value) || 5,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sort_order: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                  className="rounded border-gray-300 text-amber-900 focus:ring-amber-500"
                />
                Active (visible on storefront)
              </label>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-amber-900 rounded-lg hover:bg-amber-800 disabled:opacity-50"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {form.id ? "Save Changes" : "Add Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

