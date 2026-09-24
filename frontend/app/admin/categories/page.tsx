"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Category = {
  id: string;
  name: string;
  image_url: string | null;
  product_ids: string[] | null;
};

const CATEGORY_IMAGE_BUCKET = "concerns";

export default function CategoriesManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, image_url, product_ids")
        .order("created_at", { ascending: false });

      if (error) {
        alert("Error loading categories. Run the categories migration, then try again.");
      } else {
        setCategories(data || []);
      }
      setLoading(false);
    };
    load();
  }, []);

  const removeCategory = async (category: Category) => {
    if (!confirm(`Delete "${category.name}"?`)) return;

    const { error } = await supabase.from("categories").delete().eq("id", category.id);
    if (error) {
      alert(`Failed to delete category: ${error.message}`);
      return;
    }

    if (category.image_url) {
      const fileName = category.image_url.split("/").pop();
      if (fileName) await supabase.storage.from(CATEGORY_IMAGE_BUCKET).remove([fileName]);
    }
    setCategories((current) => current.filter(({ id }) => id !== category.id));
  };

  if (loading) return <div className="p-6">Loading categories...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Categories</h1>
        <Link
          href="/admin/categories/add"
          className="flex items-center px-4 py-2 bg-amber-900 text-white rounded-lg hover:bg-amber-800"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Category
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold text-gray-600">Category</th>
                <th className="px-6 py-4 font-semibold text-gray-600">Mapped Products</th>
                <th className="px-6 py-4 font-semibold text-gray-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                    No categories found. Add your first category.
                  </td>
                </tr>
              ) : categories.map((category) => (
                <tr key={category.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-gray-100 border">
                        {category.image_url ? (
                          <Image src={category.image_url} alt={category.name} fill className="object-cover" unoptimized />
                        ) : <div className="w-full h-full grid place-items-center text-xs text-gray-400">No image</div>}
                      </div>
                      <p className="font-medium text-gray-900">{category.name}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                      {category.product_ids?.length || 0} Products
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Link href={`/admin/categories/${category.id}`} className="inline-flex p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </Link>
                    <button onClick={() => removeCategory(category)} className="inline-flex p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
