"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  Search,
  Check,
  X,
  Trash2,
  Loader2,
  Package,
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Square,
  Eye,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  price?: number | string;
  images?: string[];
  slug?: string;
};

export default function CategoryEditor({ categoryId }: { categoryId?: string }) {
  const isEditing = Boolean(categoryId);
  const router = useRouter();

  // Category fields
  const [name, setName] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  // Products mapping
  const [products, setProducts] = useState<Product[]>([]);
  const [productIds, setProductIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);

  // States
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      // 1. Load Products for Mapping
      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, name, price, images, slug")
        .order("name", { ascending: true });

      if (productsError) {
        console.error("Products load error:", productsError);
        setErrorMessage("Failed to load products list for mapping.");
      } else {
        setProducts(productsData || []);
      }

      // 2. Load Category if Editing
      if (categoryId) {
        try {
          const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(categoryId)}`);
          const json = await res.json();

          if (!res.ok || !json.category) {
            throw new Error(json.error || "Category not found.");
          }

          const cat = json.category;
          setName(cat.name || "");
          setCurrentImageUrl(cat.image_url || "");
          setProductIds(Array.isArray(cat.product_ids) ? cat.product_ids : []);
        } catch (err: any) {
          console.error("Category fetch error:", err);
          setErrorMessage(err.message || "Failed to load category details.");
        }
      }

      setLoading(false);
    };

    load();
  }, [categoryId]);

  // Handle image selection
  const handleSelectImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }

    // Limit size to 5MB
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Image file is too large. Please select an image under 5MB.");
      return;
    }

    setErrorMessage(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveExistingImage(false);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImagePreview("");
    setRemoveExistingImage(true);
    setCurrentImageUrl("");
  };

  // Upload image to server API
  const uploadImageToServer = async (): Promise<string> => {
    if (removeExistingImage && !imageFile) {
      return "";
    }

    if (!imageFile) {
      return currentImageUrl;
    }

    const formData = new FormData();
    formData.append("file", imageFile);
    formData.append("bucket", "concerns"); // Upload to concerns/categories bucket

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const res = await fetch("/api/admin/upload", {
      method: "POST",
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

    const data = await res.json();
    if (!res.ok || !data.url) {
      throw new Error(data.error || "Failed to upload category image.");
    }

    return data.url;
  };

  // Toggle single product
  const toggleProduct = (productId: string) => {
    setProductIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
  };

  // Select all matching search
  const handleSelectAllFiltered = () => {
    const filteredIds = filteredProducts.map((p) => p.id);
    const combined = Array.from(new Set([...productIds, ...filteredIds]));
    setProductIds(combined);
  };

  // Clear all matching search
  const handleClearAllFiltered = () => {
    const filteredIdsSet = new Set(filteredProducts.map((p) => p.id));
    setProductIds(productIds.filter((id) => !filteredIdsSet.has(id)));
  };

  // Filtered products list for mapping
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase().trim());
      const matchesSelection = showSelectedOnly
        ? productIds.includes(product.id)
        : true;
      return matchesSearch && matchesSelection;
    });
  }, [products, searchQuery, showSelectedOnly, productIds]);

  // Form submission
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Category name is required.");
      return;
    }

    setSaving(true);
    try {
      // 1. Upload new image if chosen
      const finalImageUrl = await uploadImageToServer();

      // 2. Submit to Categories API
      const payload = {
        ...(isEditing ? { id: categoryId } : {}),
        name: trimmedName,
        image_url: finalImageUrl,
        product_ids: productIds,
      };

      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch("/api/admin/categories", {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save category.");
      }

      setSuccessMessage(
        isEditing
          ? "Category updated successfully! Redirecting..."
          : "Category created successfully! Redirecting..."
      );

      setTimeout(() => {
        router.push("/admin/categories");
        router.refresh();
      }, 700);
    } catch (err: any) {
      console.error("Save error:", err);
      setErrorMessage(err.message || "An error occurred while saving the category.");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-amber-900 mb-3" />
        <p className="text-sm font-medium">Loading category details...</p>
      </div>
    );
  }

  const effectivePreview = imagePreview || (!removeExistingImage ? currentImageUrl : "");

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/categories"
            className="p-2 text-gray-500 hover:text-black hover:bg-white rounded-lg border border-transparent hover:border-gray-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isEditing ? `Edit Category: ${name || "Untitled"}` : "Add New Category"}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Configure category details, cover image, and mapped products displayed in your store
            </p>
          </div>
        </div>

        {isEditing && (
          <Link
            href={`/shop?category_id=${categoryId}&category_name=${encodeURIComponent(name)}`}
            target="_blank"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View on Store</span>
          </Link>
        )}
      </div>

      {/* Alerts */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <span className="font-semibold">Error: </span>
            {errorMessage}
          </div>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <div className="text-sm font-medium">{successMessage}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Basic Information */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
            Category Information
          </h2>

          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-1.5">
              Category Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Facial Kits, Detan Treatment, Algae Mask"
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
            />
            <p className="text-xs text-gray-400 mt-1.5">
              This name appears in the navbar dropdown, the home page categories section, and shop filter tabs.
            </p>
          </div>

          {/* Cover Image Upload */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-semibold text-gray-800">
                Cover Image <span className="text-xs font-normal text-gray-400">(Optional)</span>
              </label>
              {effectivePreview && (
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Cover</span>
                </button>
              )}
            </div>

            {effectivePreview ? (
              <div className="relative w-full h-56 sm:h-64 mb-3 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 group">
                <Image
                  src={effectivePreview.replace(/\\/g, "/")}
                  alt={name || "Category cover"}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <label className="px-3 py-1.5 bg-white text-gray-800 text-xs font-bold rounded-lg cursor-pointer hover:bg-gray-100 shadow">
                    Replace Cover Photo
                    <input type="file" accept="image/*" className="hidden" onChange={handleSelectImage} />
                  </label>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 shadow"
                  >
                    Delete Photo
                  </button>
                </div>
              </div>
            ) : (
              <label className="border-2 border-dashed border-gray-300 hover:border-amber-900/60 rounded-2xl p-8 text-center hover:bg-amber-50/20 transition-all block cursor-pointer group">
                <div className="w-12 h-12 rounded-full bg-amber-50 group-hover:bg-amber-100 text-amber-900 mx-auto flex items-center justify-center mb-3 transition-colors">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-sm font-semibold text-gray-700 block">
                  Click to upload category cover image
                </span>
                <span className="text-xs text-gray-400 block mt-1">
                  PNG, JPG, or WebP up to 5MB. If left blank, mapped product images are automatically used.
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={handleSelectImage} />
              </label>
            )}
          </div>
        </div>

        {/* Card 2: Product Mapping */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">Map Products to Category</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Shoppers selecting this category will see these products.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-amber-100/70 text-amber-950 font-bold text-xs rounded-full">
                {productIds.length} Selected
              </span>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by title..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowSelectedOnly(!showSelectedOnly)}
                className={`px-3 py-2 text-xs font-semibold rounded-xl border transition ${
                  showSelectedOnly
                    ? "bg-amber-900 text-white border-amber-900"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                }`}
              >
                {showSelectedOnly ? "Showing Selected Only" : "Show Selected Only"}
              </button>
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleClearAllFiltered}
                className="px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="max-h-96 overflow-y-auto rounded-xl border border-gray-200 p-3 bg-gray-50/50 space-y-2">
            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">No products match your search or filter.</p>
              </div>
            ) : (
              filteredProducts.map((product) => {
                const isSelected = productIds.includes(product.id);
                const thumb = product.images?.[0]?.replace(/\\/g, "/") || "";

                return (
                  <div
                    key={product.id}
                    onClick={() => toggleProduct(product.id)}
                    className={`flex items-center justify-between p-3 rounded-xl border transition cursor-pointer select-none ${
                      isSelected
                        ? "bg-amber-50/70 border-amber-900/40 shadow-xs"
                        : "bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/80"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                        {thumb ? (
                          <Image src={thumb} alt={product.name} fill className="object-cover" unoptimized />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <Package className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${isSelected ? "text-amber-950 font-bold" : "text-gray-900"}`}>
                          {product.name}
                        </p>
                        {product.price && (
                          <p className="text-[11px] text-gray-500 font-medium">
                            ₹{product.price}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pl-3">
                      {isSelected ? (
                        <div className="w-6 h-6 rounded-md bg-amber-900 text-white flex items-center justify-center">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-md border-2 border-gray-300 bg-white" />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/admin/categories"
            className="px-5 py-2.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-amber-900 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-amber-800 disabled:opacity-60 transition shadow-sm cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? "Saving Category..." : isEditing ? "Update Category" : "Save Category"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
