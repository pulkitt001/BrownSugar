"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Product = { id: string; name: string };

// Existing category images remain in the current storage bucket so old image URLs
// continue to work after the database table is renamed.
const CATEGORY_IMAGE_BUCKET = "concerns";

export default function CategoryEditor({ categoryId }: { categoryId?: string }) {
  const isEditing = Boolean(categoryId);
  const router = useRouter();
  const [name, setName] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [productIds, setProductIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: productsData, error: productsError } = await supabase
        .from("products")
        .select("id, name")
        .order("name");

      if (productsError) {
        alert("Failed to load products.");
        router.push("/admin/categories");
        return;
      }
      setProducts(productsData || []);

      if (!categoryId) {
        setLoading(false);
        return;
      }

      const { data: category, error } = await supabase
        .from("categories")
        .select("name, image_url, product_ids")
        .eq("id", categoryId)
        .single();

      if (error || !category) {
        alert("Failed to load category.");
        router.push("/admin/categories");
        return;
      }

      setName(category.name);
      setCurrentImageUrl(category.image_url || "");
      setProductIds(category.product_ids || []);
      setLoading(false);
    };

    load();
  }, [categoryId, router]);

  const selectImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const toggleProduct = (productId: string) => {
    setProductIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  };

  const uploadImage = async () => {
    if (!imageFile) return currentImageUrl;

    const extension = imageFile.name.split(".").pop();
    const filePath = `${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from(CATEGORY_IMAGE_BUCKET)
      .upload(filePath, imageFile);
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(CATEGORY_IMAGE_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    try {
      const imageUrl = await uploadImage();
      const payload = { name: name.trim(), image_url: imageUrl, product_ids: productIds };
      const query = isEditing
        ? supabase.from("categories").update(payload).eq("id", categoryId)
        : supabase.from("categories").insert(payload);
      const { error } = await query;
      if (error) throw error;

      if (imageFile && currentImageUrl) {
        const oldFileName = currentImageUrl.split("/").pop();
        if (oldFileName) await supabase.storage.from(CATEGORY_IMAGE_BUCKET).remove([oldFileName]);
      }

      router.push("/admin/categories");
      router.refresh();
    } catch (error: any) {
      alert(`Failed to save category: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6">Loading category...</div>;

  const previewUrl = imagePreview || currentImageUrl;
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/categories" className="text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-800">
          {isEditing ? "Edit Category" : "Add New Category"}
        </h1>
      </div>

      <form onSubmit={submit} className="bg-white rounded-xl shadow-sm p-8 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category Name</label>
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Facial kits"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Category Image</label>
          {previewUrl ? (
            <div className="relative w-full h-64 mb-3 rounded-lg overflow-hidden border">
              <Image src={previewUrl} alt="Category preview" fill className="object-cover" unoptimized />
            </div>
          ) : null}
          <label className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-gray-50 transition block cursor-pointer">
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <span className="text-sm text-gray-600 font-medium">
              {previewUrl ? "Replace image" : "Click to upload an image"}
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={selectImage} />
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2 border-b pb-2">Map Products</label>
          <p className="text-xs text-gray-500 mb-3">
            Select products that should appear when shoppers choose this category.
          </p>
          <div className="max-h-60 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2 border p-4 rounded-lg bg-gray-50">
            {products.map((product) => (
              <label key={product.id} className="flex items-center gap-3 bg-white p-2 rounded border cursor-pointer hover:bg-amber-50">
                <input
                  type="checkbox"
                  checked={productIds.includes(product.id)}
                  onChange={() => toggleProduct(product.id)}
                  className="h-4 w-4"
                />
                <span className="text-sm text-gray-800 line-clamp-1">{product.name}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 px-4 bg-amber-900 text-white font-medium rounded-lg hover:bg-amber-800 disabled:opacity-70"
        >
          {saving ? "Saving..." : isEditing ? "Update Category" : "Save Category"}
        </button>
      </form>
    </div>
  );
}
