'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function AddProduct() {
    const [loading, setLoading] = useState(false);
    const router = useRouter();


    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        title: '',
        price: '',
        mrp: '',
        category: '',
        stock: '10',
        concern: '',
        ph_value: '',
        suitable_for: '',
        skin_type: '',
        how_to_use: '',
        shipping_info: 'Free Shipping on all orders above ₹499',
    });

    // Arrays for multi-value fields
    const [images, setImages] = useState<string[]>(['']);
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

    // Handle basic input changes
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Auto-generate slug from name
        if (name === 'name') {
            const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
            setFormData(prev => ({ ...prev, name: value, slug }));
        }
    };

    // Handle array inputs
    const handleArrayChange = (index: number, value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
        setter(prev => {
            const newArr = [...prev];
            newArr[index] = value;
            return newArr;
        });
    };

    const addArrayItem = (setter: React.Dispatch<React.SetStateAction<string[]>>) => {
        setter(prev => [...prev, '']);
    };

    const removeArrayItem = (index: number, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
        setter(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const payload = {
                ...formData,
                price: parseFloat(formData.price),
                mrp: parseFloat(formData.mrp || formData.price),
                stock: parseInt(formData.stock),
                images: images.filter(i => i.trim() !== ''),
                benefits: benefits.filter(b => b.trim() !== ''),
                potency: potency.filter(p => p.trim() !== ''),
                key_ingredients: keyIngredients.filter(k => k.trim() !== ''),
                pack_of_4_enabled: packOf4.enabled,
                pack_of_4_image: packOf4.enabled ? packOf4.image.trim() || null : null,
                pack_of_4_mrp: packOf4.enabled && packOf4.mrp ? parseFloat(packOf4.mrp) : null,
                pack_of_4_price: packOf4.enabled && packOf4.price ? parseFloat(packOf4.price) : null,
                pack_of_6_enabled: packOf6.enabled,
                pack_of_6_image: packOf6.enabled ? packOf6.image.trim() || null : null,
                pack_of_6_mrp: packOf6.enabled && packOf6.mrp ? parseFloat(packOf6.mrp) : null,
                pack_of_6_price: packOf6.enabled && packOf6.price ? parseFloat(packOf6.price) : null,
                rating_average: 5.0, // Default
                rating_count: 0
            };

            const { error } = await supabase.from('products').insert([payload]);

            if (error) throw error;

            router.push('/admin/products');
            router.refresh();
        } catch (error: any) {
            console.error('Error adding product:', error);
            alert('Failed to add product: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-10">
            <div className="flex items-center space-x-4 mb-6">
                <Link href="/admin/products" className="text-gray-500 hover:text-gray-700">
                    <ArrowLeft className="w-6 h-6" />
                </Link>
                <h1 className="text-2xl font-bold text-gray-800">Add New Product</h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">

                {/* Basic Info */}
                <div className="bg-white p-6 rounded-xl shadow-sm space-y-4">
                    <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Basic Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                            <input type="text" name="name" required value={formData.name} onChange={handleChange} className="w-full form-input" placeholder="e.g. Hydra Facewash" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Slug (URL)</label>
                            <input type="text" name="slug" required value={formData.slug} onChange={handleChange} className="w-full form-input bg-gray-50" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Title / Subtitle</label>
                            <input type="text" name="title" value={formData.title} onChange={handleChange} className="w-full form-input" placeholder="e.g. Hydrated & Glowing Skin" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                            <input type="text" name="category" value={formData.category} onChange={handleChange} className="w-full form-input" placeholder="e.g. Cleanser" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price (₹)</label>
                            <input type="number" name="price" required value={formData.price} onChange={handleChange} className="w-full form-input" placeholder="0.00" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">MRP / Original Price (₹)</label>
                            <input type="number" name="mrp" required value={formData.mrp} onChange={handleChange} className="w-full form-input" placeholder="0.00" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                            <input type="number" name="stock" required value={formData.stock} onChange={handleChange} className="w-full form-input" />
                        </div>
                    </div>
                </div>

                {/* Pack Options */}
                <div className="bg-white p-6 rounded-xl shadow-sm space-y-6">
                    <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Pack Options (Customer Product Page)</h2>
                    <p className="text-sm text-gray-500">Enable Pack of 4 and/or Pack of 6. Customers see these before quantity and Add to Cart.</p>

                    <div className="border border-gray-100 rounded-lg p-4 space-y-4">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={packOf4.enabled}
                                onChange={(e) => setPackOf4(prev => ({ ...prev, enabled: e.target.checked }))}
                                className="w-4 h-4 accent-amber-900"
                            />
                            <span className="font-semibold text-gray-800">Enable Pack of 4</span>
                        </label>
                        {packOf4.enabled && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pl-7">
                                <div className="md:col-span-3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pack Image URL</label>
                                    <input type="text" value={packOf4.image} onChange={(e) => setPackOf4(prev => ({ ...prev, image: e.target.value }))} className="w-full form-input" placeholder="Image URL for Pack of 4" required={packOf4.enabled} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pack MRP (₹)</label>
                                    <input type="number" value={packOf4.mrp} onChange={(e) => setPackOf4(prev => ({ ...prev, mrp: e.target.value }))} className="w-full form-input" placeholder="0.00" required={packOf4.enabled} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pack Selling Price (₹)</label>
                                    <input type="number" value={packOf4.price} onChange={(e) => setPackOf4(prev => ({ ...prev, price: e.target.value }))} className="w-full form-input" placeholder="0.00" required={packOf4.enabled} />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="border border-gray-100 rounded-lg p-4 space-y-4">
                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={packOf6.enabled}
                                onChange={(e) => setPackOf6(prev => ({ ...prev, enabled: e.target.checked }))}
                                className="w-4 h-4 accent-amber-900"
                            />
                            <span className="font-semibold text-gray-800">Enable Pack of 6</span>
                        </label>
                        {packOf6.enabled && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pl-7">
                                <div className="md:col-span-3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pack Image URL</label>
                                    <input type="text" value={packOf6.image} onChange={(e) => setPackOf6(prev => ({ ...prev, image: e.target.value }))} className="w-full form-input" placeholder="Image URL for Pack of 6" required={packOf6.enabled} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pack MRP (₹)</label>
                                    <input type="number" value={packOf6.mrp} onChange={(e) => setPackOf6(prev => ({ ...prev, mrp: e.target.value }))} className="w-full form-input" placeholder="0.00" required={packOf6.enabled} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Pack Selling Price (₹)</label>
                                    <input type="number" value={packOf6.price} onChange={(e) => setPackOf6(prev => ({ ...prev, price: e.target.value }))} className="w-full form-input" placeholder="0.00" required={packOf6.enabled} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Images */}
                <div className="bg-white p-6 rounded-xl shadow-sm space-y-4">
                    <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Images</h2>
                    {images.map((img, idx) => (
                        <div key={idx} className="flex gap-2">
                            <input
                                type="text"
                                value={img}
                                onChange={(e) => handleArrayChange(idx, e.target.value, setImages)}
                                placeholder="Image URL (e.g. /products/face.jpg)"
                                className="flex-1 form-input"
                            />
                            <button type="button" onClick={() => removeArrayItem(idx, setImages)} className="text-red-500 hover:text-red-700">
                                <Trash2 className="w-5 h-5" />
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={() => addArrayItem(setImages)} className="text-sm text-amber-900 font-medium flex items-center hover:underline">
                        <Plus className="w-4 h-4 mr-1" /> Add Image URL
                    </button>
                </div>

                {/* Product Details */}
                <div className="bg-white p-6 rounded-xl shadow-sm space-y-4">
                    <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Product Details</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Concern</label>
                            <input type="text" name="concern" value={formData.concern} onChange={handleChange} className="w-full form-input" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Skin Type</label>
                            <input type="text" name="skin_type" value={formData.skin_type} onChange={handleChange} className="w-full form-input" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">pH Value</label>
                            <input type="text" name="ph_value" value={formData.ph_value} onChange={handleChange} className="w-full form-input" placeholder="e.g. 5.5 - 6.5" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Suitable For</label>
                            <input type="text" name="suitable_for" value={formData.suitable_for} onChange={handleChange} className="w-full form-input" />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Info</label>
                            <input type="text" name="shipping_info" value={formData.shipping_info} onChange={handleChange} className="w-full form-input" placeholder="e.g. Ships the same business day" />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">How to Use</label>
                            <textarea name="how_to_use" value={formData.how_to_use} onChange={handleChange} className="w-full form-input" rows={3} />
                        </div>
                    </div>
                </div>

                {/* Lists: Benefits & Ingredients */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm space-y-4">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Benefits</h2>
                        {benefits.map((benefit, idx) => (
                            <div key={idx} className="flex gap-2">
                                <input type="text" value={benefit} onChange={(e) => handleArrayChange(idx, e.target.value, setBenefits)} className="flex-1 form-input" placeholder="Benefit..." />
                                <button type="button" onClick={() => removeArrayItem(idx, setBenefits)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                        <button type="button" onClick={() => addArrayItem(setBenefits)} className="text-sm text-amber-900 font-medium flex items-center hover:underline"><Plus className="w-4 h-4 mr-1" /> Add Benefit</button>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm space-y-4">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Key Ingredients</h2>
                        {keyIngredients.map((ing, idx) => (
                            <div key={idx} className="flex gap-2">
                                <input type="text" value={ing} onChange={(e) => handleArrayChange(idx, e.target.value, setKeyIngredients)} className="flex-1 form-input" placeholder="Ingredient..." />
                                <button type="button" onClick={() => removeArrayItem(idx, setKeyIngredients)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                        <button type="button" onClick={() => addArrayItem(setKeyIngredients)} className="text-sm text-amber-900 font-medium flex items-center hover:underline"><Plus className="w-4 h-4 mr-1" /> Add Ingredient</button>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm space-y-4 md:col-span-2">
                        <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">Potency Description</h2>
                        {potency.map((pot, idx) => (
                            <div key={idx} className="flex gap-2 items-start">
                                <textarea
                                    value={pot}
                                    onChange={(e) => handleArrayChange(idx, e.target.value, setPotency)}
                                    className="flex-1 form-input"
                                    placeholder="e.g. Niacinamide strengthens the skin barrier..."
                                    rows={2}
                                />
                                <button type="button" onClick={() => removeArrayItem(idx, setPotency)} className="text-red-500 hover:text-red-700 mt-2"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                        <button type="button" onClick={() => addArrayItem(setPotency)} className="text-sm text-amber-900 font-medium flex items-center hover:underline"><Plus className="w-4 h-4 mr-1" /> Add Potency Detail</button>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={loading}
                        className={`px-8 py-3 bg-amber-900 text-white font-medium rounded-lg hover:bg-amber-800 transition-colors shadow-lg ${loading ? 'opacity-70' : ''}`}
                    >
                        {loading ? 'Creating...' : 'Create Product'}
                    </button>
                </div>
            </form>
        </div>
    );
}
