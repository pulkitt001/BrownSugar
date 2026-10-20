'use client';

import { useEffect, useState, use, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Upload,
  MoveUp,
  MoveDown,
  Image as ImageIcon,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface Product {
  id: string;
  name: string;
  price: number;
  slug: string;
  images: string[];
  category: string;
  stock: number;
}

async function getAccessToken() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? '';
}

export default function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id: productId } = use(params);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadingPack4, setUploadingPack4] = useState(false);
  const [uploadingPack6, setUploadingPack6] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pack4FileInputRef = useRef<HTMLInputElement>(null);
  const pack6FileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    title: '',
    price: '',
    mrp: '',
    category: '',
    stock: '',
    concern: '',
    ph_value: '',
    suitable_for: '',
    skin_type: '',
    how_to_use: '',
    shipping_info: '',
  });

  // Arrays for multi-value fields
  const [images, setImages] = useState<string[]>([]);
  const [benefits, setBenefits] = useState<string[]>(['']);
  const [potency, setPotency] = useState<string[]>(['']);
  const [keyIngredients, setKeyIngredients] = useState<string[]>(['']);

  const [packOf4, setPackOf4] = useState({
    enabled: false,
    image: '',
    mrp: '',
    price: '',
  });
  const [packOf6, setPackOf6] = useState({
    enabled: false,
    image: '',
    mrp: '',
    price: '',
  });

  // Fetch product data & categories
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('id', productId)
          .single();

        if (error || !data) {
          console.error('Error fetching product:', error);
          setErrorMessage('Failed to load product details.');
        } else {
          setProduct(data);
          setFormData({
            name: data.name || '',
            slug: data.slug || '',
            title: data.title || '',
            price: data.price?.toString() || '',
            mrp: data.mrp?.toString() || data.price?.toString() || '',
            category: data.category || '',
            stock: data.stock?.toString() || '',
            concern: data.concern || '',
            ph_value: data.ph_value || '',
            suitable_for: data.suitable_for || '',
            skin_type: data.skin_type || '',
            how_to_use: data.how_to_use || '',
            shipping_info: data.shipping_info || '',
          });

          const initialImages = Array.isArray(data.images)
            ? data.images.map((i: any) => String(i).trim()).filter(Boolean)
            : [];
          setImages(initialImages);

          setBenefits(
            Array.isArray(data.benefits) && data.benefits.length > 0 ? data.benefits : ['']
          );
          setPotency(
            Array.isArray(data.potency) && data.potency.length > 0 ? data.potency : ['']
          );
          setKeyIngredients(
            Array.isArray(data.key_ingredients) && data.key_ingredients.length > 0
              ? data.key_ingredients
              : ['']
          );

          setPackOf4({
            enabled: Boolean(data.pack_of_4_enabled),
            image: data.pack_of_4_image || '',
            mrp: data.pack_of_4_mrp?.toString() || '',
            price: data.pack_of_4_price?.toString() || '',
          });

          setPackOf6({
            enabled: Boolean(data.pack_of_6_enabled),
            image: data.pack_of_6_image || '',
            mrp: data.pack_of_6_mrp?.toString() || '',
            price: data.pack_of_6_price?.toString() || '',
          });
        }

        // Fetch categories list
        const { data: catData } = await supabase.from('categories').select('name');
        if (catData) {
          const names = Array.from(new Set(catData.map((c) => c.name).filter(Boolean)));
          setAvailableCategories(names);
        }
      } catch (err: any) {
        console.error('Unexpected error loading product:', err);
        setErrorMessage(err.message || 'Failed to load product.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [productId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Upload an image file to Supabase storage via /api/admin/upload
  const uploadImageFile = async (file: File): Promise<string> => {
    if (!file.type.startsWith('image/')) {
      throw new Error(`File "${file.name}" is not a valid image.`);
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error(`Image "${file.name}" exceeds the 10MB limit.`);
    }

    const uploadData = new FormData();
    uploadData.append('file', file);
    uploadData.append('bucket', 'products');

    const token = await getAccessToken();
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: uploadData,
    });

    const data = await res.json();
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || `Failed to upload "${file.name}".`);
    }

    return data.url as string;
  };

  // Handle multi-file desktop upload for main product images
  const handleFilesUpload = async (files: FileList | File[]) => {
    const fileList = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileList.length === 0) return;

    setUploadingImages(true);
    setErrorMessage(null);
    setUploadStatus(`Uploading ${fileList.length} image(s) to Supabase Storage...`);

    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      setUploadStatus(`Uploading image ${i + 1} of ${fileList.length} (${file.name})...`);
      try {
        const url = await uploadImageFile(file);
        uploadedUrls.push(url);
      } catch (err: any) {
        errors.push(err.message || `Failed to upload ${file.name}`);
      }
    }

    if (uploadedUrls.length > 0) {
      setImages((prev) => [...prev, ...uploadedUrls]);
    }

    if (errors.length > 0) {
      setErrorMessage(errors.join(' | '));
    } else {
      setSuccessMessage(`Successfully uploaded ${uploadedUrls.length} image(s)!`);
      setTimeout(() => setSuccessMessage(null), 4000);
    }

    setUploadingImages(false);
    setUploadStatus(null);
  };

  // Pack of 4 desktop upload
  const handlePack4Upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPack4(true);
    setErrorMessage(null);
    try {
      const url = await uploadImageFile(file);
      setPackOf4((prev) => ({ ...prev, image: url }));
      setSuccessMessage('Pack of 4 image uploaded successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload Pack of 4 image.');
    } finally {
      setUploadingPack4(false);
    }
  };

  // Pack of 6 desktop upload
  const handlePack6Upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPack6(true);
    setErrorMessage(null);
    try {
      const url = await uploadImageFile(file);
      setPackOf6((prev) => ({ ...prev, image: url }));
      setSuccessMessage('Pack of 6 image uploaded successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload Pack of 6 image.');
    } finally {
      setUploadingPack6(false);
    }
  };

  // Image array controls
  const handleImageChange = (index: number, value: string) => {
    setImages((prev) => {
      const newImages = [...prev];
      newImages[index] = value;
      return newImages;
    });
  };

  const handleAddManualImage = () => {
    setImages((prev) => [...prev, '']);
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveImage = (index: number, direction: 'up' | 'down') => {
    setImages((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  // Generic array handlers
  const handleArrayChange = (
    index: number,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) => {
      const newArr = [...prev];
      newArr[index] = value;
      return newArr;
    });
  };

  const addArrayItem = (setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => [...prev, '']);
  };

  const removeArrayItem = (index: number, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter((prev) => prev.filter((_, i) => i !== index));
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFilesUpload(e.dataTransfer.files);
    }
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (uploadingImages || uploadingPack4 || uploadingPack6) {
      setErrorMessage('Please wait until all image uploads are finished before saving.');
      return;
    }

    const cleanedImages = images.map((i) => i.trim()).filter(Boolean);
    setSaving(true);

    try {
      const payload = {
        id: productId,
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        title: formData.title.trim(),
        price: parseFloat(formData.price),
        mrp: parseFloat(formData.mrp || formData.price),
        category: formData.category.trim(),
        stock: parseInt(formData.stock) || 0,
        concern: formData.concern.trim(),
        ph_value: formData.ph_value.trim(),
        suitable_for: formData.suitable_for.trim(),
        skin_type: formData.skin_type.trim(),
        how_to_use: formData.how_to_use.trim(),
        shipping_info: formData.shipping_info.trim(),
        images: cleanedImages,
        benefits: benefits.map((b) => b.trim()).filter(Boolean),
        potency: potency.map((p) => p.trim()).filter(Boolean),
        key_ingredients: keyIngredients.map((k) => k.trim()).filter(Boolean),
        pack_of_4_enabled: packOf4.enabled,
        pack_of_4_image: packOf4.enabled ? packOf4.image.trim() || null : null,
        pack_of_4_mrp: packOf4.enabled && packOf4.mrp ? parseFloat(packOf4.mrp) : null,
        pack_of_4_price: packOf4.enabled && packOf4.price ? parseFloat(packOf4.price) : null,
        pack_of_6_enabled: packOf6.enabled,
        pack_of_6_image: packOf6.enabled ? packOf6.image.trim() || null : null,
        pack_of_6_mrp: packOf6.enabled && packOf6.mrp ? parseFloat(packOf6.mrp) : null,
        pack_of_6_price: packOf6.enabled && packOf6.price ? parseFloat(packOf6.price) : null,
      };

      const token = await getAccessToken();
      const res = await fetch('/api/admin/products', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData?.error || 'Failed to update product.');
      }

      setSuccessMessage('Product updated successfully!');
      setTimeout(() => setSuccessMessage(null), 4000);
      router.refresh();
    } catch (err: any) {
      console.error('Error updating product:', err);
      setErrorMessage(err.message || 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-amber-900 mb-3" />
        <p className="text-sm font-medium">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-4">
        <p className="text-gray-600">Product not found.</p>
        <Link
          href="/admin/products"
          className="inline-flex items-center px-4 py-2 bg-amber-900 text-white rounded-lg text-xs font-semibold"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="p-2 text-gray-500 hover:text-black hover:bg-white rounded-lg border border-transparent hover:border-gray-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Product: {product.name}</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Manage product media, prices, variants, and storefront content
            </p>
          </div>
        </div>

        {formData.slug && (
          <Link
            href={`/product/${formData.slug}`}
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View on Store</span>
          </Link>
        )}
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-3 animate-in fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm font-medium">{errorMessage}</div>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-start gap-3 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
          <div className="text-sm font-medium">{successMessage}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-5">
          <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
            Basic Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Slug (URL Key) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="slug"
                required
                value={formData.slug}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title / Subtitle
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <input
                type="text"
                name="category"
                list="category-suggestions-edit"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
                placeholder="Select or type category"
              />
              <datalist id="category-suggestions-edit">
                {availableCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Selling Price (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                name="price"
                required
                value={formData.price}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                MRP / Original Price (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                name="mrp"
                required
                value={formData.mrp}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
              <input
                type="number"
                name="stock"
                required
                value={formData.stock}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Concern</label>
              <input
                type="text"
                name="concern"
                value={formData.concern}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
          </div>
        </div>

        {/* Product Images (Upload from Desktop + Keep Paths) */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-amber-900" />
                <span>Product Images & Media</span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload new images from your desktop or manage existing paths/URLs. The first image will be used as the primary storefront thumbnail.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddManualImage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-lg transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Path / URL</span>
            </button>
          </div>

          {/* Desktop File Upload Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
              isDragOver
                ? 'border-amber-900 bg-amber-50/50 scale-[1.01]'
                : 'border-gray-200 bg-gray-50/60 hover:bg-gray-50'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFilesUpload(e.target.files);
                }
              }}
            />

            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-100/70 text-amber-900 flex items-center justify-center shadow-inner">
                {uploadingImages ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>

              <div>
                <button
                  type="button"
                  disabled={uploadingImages}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-amber-900 text-white text-xs font-semibold rounded-xl hover:bg-amber-800 transition shadow-sm disabled:opacity-50"
                >
                  {uploadingImages ? 'Uploading Images...' : 'Upload Images from Desktop'}
                </button>
                <p className="text-xs text-gray-500 mt-2">
                  or drag and drop multiple image files here (PNG, JPG, WEBP, AVIF up to 10MB)
                </p>
              </div>

              {uploadStatus && (
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 bg-amber-100/80 px-3 py-1.5 rounded-lg animate-pulse">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{uploadStatus}</span>
                </div>
              )}
            </div>
          </div>

          {/* Image List with Thumbnails, Path inputs, Reorder & Delete */}
          <div className="space-y-3">
            {images.length === 0 ? (
              <div className="p-6 bg-gray-50 border border-gray-100 rounded-xl text-center text-xs text-gray-500">
                No images configured yet. Upload images from your desktop or enter image paths.
              </div>
            ) : (
              images.map((img, idx) => {
                const cleanSrc = (img || '').replace(/\\/g, '/');
                const isPrimary = idx === 0;

                return (
                  <div
                    key={idx}
                    className={`flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl border transition-all ${
                      isPrimary
                        ? 'bg-amber-50/40 border-amber-200 ring-1 ring-amber-200/50'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {/* Visual Thumbnail */}
                    <div className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                      {cleanSrc ? (
                        <Image
                          src={cleanSrc}
                          alt={`Product image ${idx + 1}`}
                          fill
                          sizes="64px"
                          unoptimized={!cleanSrc.startsWith('/') && !cleanSrc.includes('jweurbexkqithdczftuz.supabase.co')}
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}
                      {isPrimary && (
                        <span className="absolute bottom-0 inset-x-0 bg-amber-900/90 text-white text-[9px] font-bold text-center py-0.5 uppercase tracking-wider">
                          Primary
                        </span>
                      )}
                    </div>

                    {/* Path / URL Input and Status Badge */}
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isPrimary
                              ? 'bg-amber-900 text-white'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {isPrimary ? '★ Primary Display Thumbnail' : `Gallery Image #${idx + 1}`}
                        </span>
                        {cleanSrc.includes('supabase.co') && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-medium">
                            Supabase Storage
                          </span>
                        )}
                        {cleanSrc.startsWith('/') && (
                          <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-medium">
                            Local Path
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={img}
                        onChange={(e) => handleImageChange(idx, e.target.value)}
                        placeholder="Image URL or Path (e.g. /products/facial.webp or https://...)"
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900 focus:border-amber-900"
                      />
                    </div>

                    {/* Actions: Reorder & Remove */}
                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveImage(idx, 'up')}
                        title="Move Up (Make Earlier / Primary)"
                        className="p-1.5 text-gray-500 hover:text-black hover:bg-gray-100 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <MoveUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMoveImage(idx, 'down')}
                        title="Move Down"
                        className="p-1.5 text-gray-500 hover:text-black hover:bg-gray-100 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <MoveDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        title="Remove Image"
                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Pack Options with Desktop Upload Support */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-6">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-base font-bold text-gray-900">
              Pack Options (Customer Product Page)
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Enable Pack of 4 and/or Pack of 6 options with custom images and pricing.
            </p>
          </div>

          {/* Pack of 4 */}
          <div className="border border-gray-200 rounded-xl p-5 space-y-4 bg-gray-50/40">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={packOf4.enabled}
                onChange={(e) => setPackOf4((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="w-4 h-4 accent-amber-900 rounded"
              />
              <span className="font-bold text-sm text-gray-900">Enable Pack of 4</span>
            </label>

            {packOf4.enabled && (
              <div className="space-y-4 pl-7 pt-2 border-t border-gray-200">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Pack of 4 Image (Upload from Desktop or Enter Path/URL)
                  </label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <input
                      type="file"
                      ref={pack4FileInputRef}
                      accept="image/*"
                      className="hidden"
                      onChange={handlePack4Upload}
                    />

                    <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-white border border-gray-200">
                      {packOf4.image ? (
                        <Image
                          src={packOf4.image.replace(/\\/g, '/')}
                          alt="Pack of 4"
                          fill
                          sizes="56px"
                          unoptimized={!packOf4.image.startsWith('/') && !packOf4.image.includes('jweurbexkqithdczftuz.supabase.co')}
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-1">
                      <input
                        type="text"
                        value={packOf4.image}
                        onChange={(e) => setPackOf4((prev) => ({ ...prev, image: e.target.value }))}
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                        placeholder="Image URL or Path for Pack of 4"
                        required={packOf4.enabled}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={uploadingPack4}
                      onClick={() => pack4FileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 transition shrink-0 disabled:opacity-50"
                    >
                      {uploadingPack4 ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Desktop</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Pack MRP (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={packOf4.mrp}
                      onChange={(e) => setPackOf4((prev) => ({ ...prev, mrp: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                      placeholder="0.00"
                      required={packOf4.enabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Pack Selling Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={packOf4.price}
                      onChange={(e) => setPackOf4((prev) => ({ ...prev, price: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                      placeholder="0.00"
                      required={packOf4.enabled}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Pack of 6 */}
          <div className="border border-gray-200 rounded-xl p-5 space-y-4 bg-gray-50/40">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={packOf6.enabled}
                onChange={(e) => setPackOf6((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="w-4 h-4 accent-amber-900 rounded"
              />
              <span className="font-bold text-sm text-gray-900">Enable Pack of 6</span>
            </label>

            {packOf6.enabled && (
              <div className="space-y-4 pl-7 pt-2 border-t border-gray-200">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Pack of 6 Image (Upload from Desktop or Enter Path/URL)
                  </label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <input
                      type="file"
                      ref={pack6FileInputRef}
                      accept="image/*"
                      className="hidden"
                      onChange={handlePack6Upload}
                    />

                    <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-white border border-gray-200">
                      {packOf6.image ? (
                        <Image
                          src={packOf6.image.replace(/\\/g, '/')}
                          alt="Pack of 6"
                          fill
                          sizes="56px"
                          unoptimized={!packOf6.image.startsWith('/') && !packOf6.image.includes('jweurbexkqithdczftuz.supabase.co')}
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-1">
                      <input
                        type="text"
                        value={packOf6.image}
                        onChange={(e) => setPackOf6((prev) => ({ ...prev, image: e.target.value }))}
                        className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-mono text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                        placeholder="Image URL or Path for Pack of 6"
                        required={packOf6.enabled}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={uploadingPack6}
                      onClick={() => pack6FileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-50 transition shrink-0 disabled:opacity-50"
                    >
                      {uploadingPack6 ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Desktop</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Pack MRP (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={packOf6.mrp}
                      onChange={(e) => setPackOf6((prev) => ({ ...prev, mrp: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                      placeholder="0.00"
                      required={packOf6.enabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Pack Selling Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={packOf6.price}
                      onChange={(e) => setPackOf6((prev) => ({ ...prev, price: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                      placeholder="0.00"
                      required={packOf6.enabled}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Product Details */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
            Product Attributes & Guide
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Skin Type</label>
              <input
                type="text"
                name="skin_type"
                value={formData.skin_type}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">pH Value</label>
              <input
                type="text"
                name="ph_value"
                value={formData.ph_value}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
                placeholder="e.g. 5.5 - 6.5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Suitable For</label>
              <input
                type="text"
                name="suitable_for"
                value={formData.suitable_for}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Info</label>
              <input
                type="text"
                name="shipping_info"
                value={formData.shipping_info}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">How to Use</label>
              <textarea
                name="how_to_use"
                rows={3}
                value={formData.how_to_use}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900 transition"
              />
            </div>
          </div>
        </div>

        {/* Benefits & Key Ingredients */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              Benefits
            </h2>
            {benefits.map((benefit, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={benefit}
                  onChange={(e) => handleArrayChange(idx, e.target.value, setBenefits)}
                  className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem(idx, setBenefits)}
                  className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem(setBenefits)}
              className="text-xs text-amber-900 font-semibold flex items-center hover:underline"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Benefit
            </button>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              Key Ingredients
            </h2>
            {keyIngredients.map((ing, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={ing}
                  onChange={(e) => handleArrayChange(idx, e.target.value, setKeyIngredients)}
                  className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem(idx, setKeyIngredients)}
                  className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem(setKeyIngredients)}
              className="text-xs text-amber-900 font-semibold flex items-center hover:underline"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Ingredient
            </button>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 space-y-4 md:col-span-2">
            <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
              Potency Description
            </h2>
            {potency.map((pot, idx) => (
              <div key={idx} className="flex gap-2 items-start">
                <textarea
                  value={pot}
                  onChange={(e) => handleArrayChange(idx, e.target.value, setPotency)}
                  className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                  rows={2}
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem(idx, setPotency)}
                  className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg mt-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem(setPotency)}
              className="text-xs text-amber-900 font-semibold flex items-center hover:underline"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Potency Detail
            </button>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
          <Link
            href="/admin/products"
            className="px-6 py-2.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition"
          >
            Back
          </Link>
          <button
            type="submit"
            disabled={saving || uploadingImages || uploadingPack4 || uploadingPack6}
            className="inline-flex items-center gap-2 px-8 py-3 bg-amber-900 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-amber-800 transition shadow-md disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
