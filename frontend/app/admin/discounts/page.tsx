'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Tag,
  Plus,
  Percent,
  IndianRupee,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Search,
  Package,
  Sparkles,
  ShoppingBag,
  Copy,
  Check,
} from 'lucide-react';
import Image from 'next/image';
import { DiscountRule } from '@/app/api/discounts/route';

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  images?: string[];
}

async function getAccessToken() {
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) return data.session.access_token;
    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
      const { data: refreshed } = await supabase.auth.getSession();
      return refreshed.session?.access_token ?? '';
    }
  } catch {
    // Fallback to cookie authentication
  }
  return '';
}

export default function DiscountsManagementPage() {
  const [discounts, setDiscounts] = useState<DiscountRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableCreated, setTableCreated] = useState(true);
  const [allProducts, setAllProducts] = useState<ProductItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Modal / Drawer state for Add/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDiscountId, setEditingDiscountId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: '',
    min_purchase_amount: '0',
    applies_to: 'all' as 'all' | 'specific',
    coupon_code: '',
    first_order_only: false,
    display_type: 'both' as 'percentage' | 'rupee' | 'both',
    is_active: true,
  });
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState('');

  // Fetch discounts and products
  const loadData = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/discounts', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: 'include',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load discounts');
      }

      setDiscounts(data.discounts || []);
      setTableCreated(data.tableCreated !== false);

      // Load products for specific-product mapping
      const { data: prodData } = await supabase
        .from('products')
        .select('id, name, slug, price, images');
      if (prodData) {
        setAllProducts(prodData);
      }
    } catch (err: any) {
      console.error('Error loading discounts:', err);
      setErrorMessage(err.message || 'Failed to load discount rules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Quick stats
  const stats = useMemo(() => {
    const total = discounts.length;
    const active = discounts.filter((d) => d.is_active).length;
    const tiers = discounts.filter((d) => !d.coupon_code).length;
    const coupons = discounts.filter((d) => Boolean(d.coupon_code)).length;
    return { total, active, tiers, coupons };
  }, [discounts]);

  // Open modal for new discount
  const handleOpenAddModal = () => {
    setEditingDiscountId(null);
    setFormData({
      name: '',
      description: '',
      discount_type: 'percentage',
      discount_value: '',
      min_purchase_amount: '0',
      applies_to: 'all',
      coupon_code: '',
      first_order_only: false,
      display_type: 'both',
      is_active: true,
    });
    setSelectedProductIds([]);
    setProductSearch('');
    setIsModalOpen(true);
  };

  // Open modal for editing existing discount
  const handleOpenEditModal = (rule: DiscountRule) => {
    setEditingDiscountId(rule.id);
    setFormData({
      name: rule.name,
      description: rule.description || '',
      discount_type: rule.discount_type,
      discount_value: String(rule.discount_value),
      min_purchase_amount: String(rule.min_purchase_amount || 0),
      applies_to: rule.applies_to,
      coupon_code: rule.coupon_code || '',
      first_order_only: Boolean(rule.first_order_only),
      display_type: rule.display_type || 'both',
      is_active: Boolean(rule.is_active),
    });
    setSelectedProductIds(Array.isArray(rule.product_ids) ? rule.product_ids : []);
    setProductSearch('');
    setIsModalOpen(true);
  };

  // Toggle active status in 1 click
  const handleToggleActive = async (rule: DiscountRule) => {
    const nextStatus = !rule.is_active;

    // Optimistic UI update
    setDiscounts((prev) =>
      prev.map((d) => (d.id === rule.id ? { ...d, is_active: nextStatus } : d))
    );

    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/discounts', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id: rule.id,
          is_active: nextStatus,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update status');
      }
    } catch (err: any) {
      console.error('Failed to toggle status:', err);
      // Revert on failure
      setDiscounts((prev) =>
        prev.map((d) => (d.id === rule.id ? { ...d, is_active: rule.is_active } : d))
      );
      alert('Failed to update status on server.');
    }
  };

  // Delete a discount rule
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete discount "${name}"?`)) return;

    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/discounts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete');
      }

      setDiscounts((prev) => prev.filter((d) => d.id !== id));
      setSuccessMessage(`Discount "${name}" deleted successfully.`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Delete error:', err);
      setErrorMessage(err.message || 'Failed to delete discount rule.');
    }
  };

  // Submit Add / Edit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setSaving(true);

    try {
      const token = await getAccessToken();
      const payload = {
        ...(editingDiscountId ? { id: editingDiscountId } : {}),
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        min_purchase_amount: parseFloat(formData.min_purchase_amount) || 0,
        applies_to: formData.applies_to,
        product_ids: formData.applies_to === 'specific' ? selectedProductIds : [],
        coupon_code: formData.coupon_code.trim() ? formData.coupon_code.trim().toUpperCase() : null,
        first_order_only: Boolean(formData.first_order_only),
        display_type: formData.display_type,
        is_active: formData.is_active,
      };

      const res = await fetch('/api/admin/discounts', {
        method: editingDiscountId ? 'PUT' : 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || 'Failed to save discount rule.');
      }

      setIsModalOpen(false);
      setSuccessMessage(
        editingDiscountId
          ? 'Discount rule updated successfully!'
          : 'New discount rule created successfully!'
      );
      setTimeout(() => setSuccessMessage(null), 4000);
      loadData();
    } catch (err: any) {
      console.error('Save error:', err);
      setErrorMessage(err.message || 'Failed to save discount rule.');
    } finally {
      setSaving(false);
    }
  };

  // Filtered products for specific selection
  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return allProducts;
    const q = productSearch.toLowerCase();
    return allProducts.filter((p) => p.name?.toLowerCase().includes(q));
  }, [allProducts, productSearch]);

  const toggleSelectProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const copySqlToClipboard = () => {
    const sql = `-- Run this in Supabase SQL Editor:
-- Create discounts table
CREATE TABLE IF NOT EXISTS public.discounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
    min_purchase_amount NUMERIC(10, 2) DEFAULT 0 CHECK (min_purchase_amount >= 0),
    applies_to TEXT NOT NULL DEFAULT 'all' CHECK (applies_to IN ('all', 'specific')),
    product_ids TEXT[] DEFAULT '{}',
    coupon_code TEXT,
    is_active BOOLEAN DEFAULT true,
    display_type TEXT DEFAULT 'both' CHECK (display_type IN ('percentage', 'rupee', 'both')),
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read active discounts" ON public.discounts FOR SELECT TO public USING (true);
CREATE POLICY "Allow admins full discounts" ON public.discounts FOR ALL TO authenticated USING (true);
NOTIFY pgrst, 'reload schema';`;
    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <Tag className="w-6 h-6 text-amber-900" />
            <span>Discounts & Tier Promotions</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Configure dynamic volume discounts (e.g. 10% above ₹3000, 20% above ₹5000), fixed rupee discounts, and product-specific offers
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-900 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-amber-800 transition shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Discount Rule</span>
        </button>
      </div>

      {/* SQL Setup Banner if table not migrated yet */}
      {!tableCreated && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Notice: Default Fallback Tiers Active (Supabase Table Pending)
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                The storefront is currently applying your default tiers. Run <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">create_discounts_table.sql</code> in your Supabase SQL Editor to enable custom rules in database.
              </p>
            </div>
          </div>
          <button
            onClick={copySqlToClipboard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-900 text-white text-xs font-semibold rounded-lg hover:bg-amber-800 transition shrink-0"
          >
            {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSql ? 'Copied SQL!' : 'Copy SQL Script'}</span>
          </button>
        </div>
      )}

      {/* Notifications */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm font-medium">{errorMessage}</div>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
          <div className="text-sm font-medium">{successMessage}</div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <span className="text-xs text-gray-500 font-medium">Total Rules</span>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <span className="text-xs text-emerald-600 font-medium">Active Offers</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.active}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <span className="text-xs text-amber-700 font-medium">Cart Tiers (Auto)</span>
          <p className="text-2xl font-bold text-amber-900 mt-1">{stats.tiers}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <span className="text-xs text-blue-600 font-medium">Coupon Codes</span>
          <p className="text-2xl font-bold text-blue-700 mt-1">{stats.coupons}</p>
        </div>
      </div>

      {/* Discounts Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-600 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Discount Offer</th>
                <th className="px-6 py-4">Value & Term</th>
                <th className="px-6 py-4">Min. Cart Value</th>
                <th className="px-6 py-4">Product Scope</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-900" />
                    <span>Loading discounts...</span>
                  </td>
                </tr>
              ) : discounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    No discount rules found. Click &quot;Add Discount Rule&quot; to create your first promotion!
                  </td>
                </tr>
              ) : (
                discounts.map((rule) => {
                  const isPercent = rule.discount_type === 'percentage';
                  const isCoupon = Boolean(rule.coupon_code);

                  return (
                    <tr key={rule.id} className="hover:bg-gray-50/50 transition">
                      {/* Name & Type */}
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-gray-900">{rule.name}</p>
                          {rule.description && (
                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                              {rule.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {isCoupon ? (
                              <span className="text-[10px] font-mono font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                                CODE: {rule.coupon_code}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold bg-amber-50 text-amber-900 px-2 py-0.5 rounded border border-amber-200">
                                Automatic Cart Tier
                              </span>
                            )}
                            {rule.first_order_only && (
                              <span className="text-[10px] font-bold bg-purple-50 text-purple-700 px-2 py-0.5 rounded border border-purple-200">
                                New Users Only
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Value & Display Term */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 font-bold text-gray-900">
                          {isPercent ? (
                            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-black">
                              {rule.discount_value}% OFF
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-purple-50 text-purple-800 rounded-lg text-xs font-black">
                              ₹{rule.discount_value} OFF
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1 uppercase font-semibold">
                          Display in: {rule.display_type}
                        </p>
                      </td>

                      {/* Min Cart Purchase */}
                      <td className="px-6 py-4">
                        {rule.min_purchase_amount > 0 ? (
                          <span className="font-semibold text-gray-800">
                            Above ₹{rule.min_purchase_amount.toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400 italic">No Minimum</span>
                        )}
                      </td>

                      {/* Applicable Products */}
                      <td className="px-6 py-4">
                        {rule.applies_to === 'all' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-medium">
                            <Sparkles className="w-3 h-3 text-amber-900" />
                            <span>All Products</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-900 rounded-md text-xs font-medium">
                            <ShoppingBag className="w-3 h-3" />
                            <span>{rule.product_ids?.length || 0} Specific Products</span>
                          </span>
                        )}
                      </td>

                      {/* Status Toggle */}
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(rule)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                            rule.is_active
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              rule.is_active ? 'bg-emerald-600' : 'bg-gray-400'
                            }`}
                          />
                          <span>{rule.is_active ? 'Active' : 'Inactive'}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEditModal(rule)}
                          className="inline-flex p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(rule.id, rule.name)}
                          className="inline-flex p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingDiscountId ? 'Edit Discount Rule' : 'Create New Discount Rule'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Set percentages (%), fixed rupee (₹) amounts, volume thresholds, and targeted products
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-5">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Discount Title / Offer Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Additional 10% OFF above ₹3,000"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Subtitle / Promo Description
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Unlock extra discount when cart value crosses ₹3,000"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900"
                />
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Discount Type <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, discount_type: 'percentage' })}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                        formData.discount_type === 'percentage'
                          ? 'bg-amber-900 text-white border-amber-900'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <Percent className="w-3.5 h-3.5" />
                      <span>Percentage (%)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, discount_type: 'fixed' })}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                        formData.discount_type === 'fixed'
                          ? 'bg-amber-900 text-white border-amber-900'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      <span>Fixed Rupee (₹)</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Discount Value ({formData.discount_type === 'percentage' ? '%' : '₹'}){' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    min={1}
                    max={formData.discount_type === 'percentage' ? 100 : 999999}
                    value={formData.discount_value}
                    onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                    placeholder={formData.discount_type === 'percentage' ? 'e.g. 10 for 10%' : 'e.g. 500 for ₹500'}
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900"
                  />
                </div>
              </div>

              {/* Min Purchase & Display Preference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Minimum Purchase Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    value={formData.min_purchase_amount}
                    onChange={(e) =>
                      setFormData({ ...formData, min_purchase_amount: e.target.value })
                    }
                    placeholder="0 for no minimum"
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Cart value required to avail this discount (e.g. ₹3,000, ₹5,000, ₹10,000)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Display Preference on Store
                  </label>
                  <select
                    value={formData.display_type}
                    onChange={(e: any) =>
                      setFormData({ ...formData, display_type: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-900/20 focus:border-amber-900"
                  >
                    <option value="both">Both Percentage and Rupee (Recommended)</option>
                    <option value="percentage">Percentage Terms (%) Only</option>
                    <option value="rupee">Rupee Terms (₹) Only</option>
                  </select>
                  <p className="text-[10px] text-gray-500 mt-1">
                    How savings are highlighted to customers in their bag
                  </p>
                </div>
              </div>

              {/* Application Mode (Cart Tier vs Coupon Code) */}
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                <label className="block text-xs font-bold text-gray-800">
                  Trigger Mode: Automatic Cart Tier vs Promo Coupon
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-start gap-2.5 p-3 bg-white rounded-lg border border-gray-200 cursor-pointer">
                    <input
                      type="radio"
                      name="coupon_mode"
                      checked={!formData.coupon_code}
                      onChange={() => setFormData({ ...formData, coupon_code: '' })}
                      className="mt-0.5 accent-amber-900"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900">Automatic Cart Tier</p>
                      <p className="text-[10px] text-gray-500">
                        Applies automatically when customer meets the cart minimum
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 bg-white rounded-lg border border-gray-200 cursor-pointer">
                    <input
                      type="radio"
                      name="coupon_mode"
                      checked={Boolean(formData.coupon_code)}
                      onChange={() => setFormData({ ...formData, coupon_code: 'SAVE10' })}
                      className="mt-0.5 accent-amber-900"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900">Coupon Promo Code</p>
                      <p className="text-[10px] text-gray-500">
                        Requires customer to type a voucher code in bag
                      </p>
                    </div>
                  </label>
                </div>

                {formData.coupon_code !== '' && (
                  <div className="pt-2 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Coupon Code
                      </label>
                      <input
                        type="text"
                        value={formData.coupon_code}
                        onChange={(e) =>
                          setFormData({ ...formData, coupon_code: e.target.value.toUpperCase() })
                        }
                        placeholder="e.g. WELCOME10"
                        className="w-full px-3.5 py-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-bold tracking-wider text-gray-900 focus:outline-none focus:ring-1 focus:ring-amber-900"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 p-3 bg-purple-50 border border-purple-200 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.first_order_only}
                        onChange={(e) =>
                          setFormData({ ...formData, first_order_only: e.target.checked })
                        }
                        className="mt-0.5 rounded border-purple-300 text-purple-700 focus:ring-purple-500"
                      />
                      <div>
                        <span className="block text-xs font-bold text-purple-900">
                          First-time / New users only
                        </span>
                        <span className="block text-[11px] text-purple-700 mt-0.5">
                          Only logged-in customers with no previous confirmed or COD orders can use this coupon.
                        </span>
                      </div>
                    </label>
                  </div>
                )}
              </div>

              {/* Product Scope: All vs Specific */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-gray-800">
                  Applicable Products Scope
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="applies_to"
                      value="all"
                      checked={formData.applies_to === 'all'}
                      onChange={() => setFormData({ ...formData, applies_to: 'all' })}
                      className="accent-amber-900"
                    />
                    <span className="text-xs font-medium text-gray-900">
                      All Products (Storewide)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="applies_to"
                      value="specific"
                      checked={formData.applies_to === 'specific'}
                      onChange={() => setFormData({ ...formData, applies_to: 'specific' })}
                      className="accent-amber-900"
                    />
                    <span className="text-xs font-medium text-gray-900">
                      Specific Selected Products
                    </span>
                  </label>
                </div>

                {/* Specific Products Picker */}
                {formData.applies_to === 'specific' && (
                  <div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50/50 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-700">
                        Selected: {selectedProductIds.length} product(s)
                      </span>
                      <div className="space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProductIds(allProducts.map((p) => p.id))}
                          className="text-[10px] text-amber-900 font-bold hover:underline"
                        >
                          Select All
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          type="button"
                          onClick={() => setSelectedProductIds([])}
                          className="text-[10px] text-gray-500 font-semibold hover:underline"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search products by name..."
                        className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-900"
                      />
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1 pr-1 divide-y divide-gray-100">
                      {filteredProducts.map((prod) => {
                        const isSelected = selectedProductIds.includes(prod.id);
                        const imgSrc = (prod.images?.[0] || '').replace(/\\/g, '/');

                        return (
                          <label
                            key={prod.id}
                            className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition ${
                              isSelected ? 'bg-amber-50/60' : 'hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectProduct(prod.id)}
                                className="w-3.5 h-3.5 accent-amber-900 rounded"
                              />
                              <div className="w-7 h-7 relative rounded bg-gray-100 shrink-0 overflow-hidden border border-gray-200">
                                {imgSrc ? (
                                  <Image
                                    src={imgSrc}
                                    alt={prod.name}
                                    fill
                                    sizes="28px"
                                    unoptimized={!imgSrc.startsWith('/') && !imgSrc.includes('jweurbexkqithdczftuz.supabase.co')}
                                    className="object-cover"
                                  />
                                ) : (
                                  <Package className="w-3.5 h-3.5 text-gray-400 m-auto" />
                                )}
                              </div>
                              <span className="text-xs text-gray-800 font-medium truncate">
                                {prod.name}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-gray-900 shrink-0 ml-2">
                              ₹{prod.price}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Toggle */}
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-gray-800">Active Offer</span>
                  <p className="text-[10px] text-gray-500">
                    Enable this discount rule to immediately apply on customer storefront
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-5 h-5 accent-amber-900 rounded cursor-pointer"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-amber-900 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-amber-800 transition shadow disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingDiscountId ? 'Update Discount' : 'Create Discount'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
