'use client';

import { useState, useEffect, use } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Upload, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface Product {
    id: string;
    name: string;
}

export default function EditConcern({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: ''
    });
    const [currentImageUrl, setCurrentImageUrl] = useState<string>('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    
    const router = useRouter();

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch concern
                const { data: concernData, error: concernError } = await supabase
                    .from('concerns')
                    .select('*')
                    .eq('id', id)
                    .single();

                if (concernError) throw concernError;
                
                if (concernData) {
                    setFormData({ name: concernData.name });
                    setCurrentImageUrl(concernData.image_url);
                    setSelectedProductIds(concernData.product_ids || []);
                }

                // Fetch all products
                const { data: productData } = await supabase.from('products').select('id, name').order('name');
                if (productData) setAllProducts(productData);

            } catch (err: any) {
                console.error('Error fetching data:', err);
                alert('Failed to load concern data.');
                router.push('/admin/concerns');
            } finally {
                setInitialLoading(false);
            }
        };

        fetchData();
    }, [id, router]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const toggleProduct = (id: string) => {
        setSelectedProductIds(prev => 
            prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let finalImageUrl = currentImageUrl;

            // If a new image was selected, upload it
            if (imageFile) {
                const fileExt = imageFile.name.split('.').pop();
                const fileName = `${Math.random()}.${fileExt}`;
                const filePath = `${fileName}`;
                
                const { error: uploadError } = await supabase.storage
                    .from('concerns')
                    .upload(filePath, imageFile);

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('concerns')
                    .getPublicUrl(filePath);
                
                finalImageUrl = publicUrl;

                // Optionally, delete the old image if we want to save space
                if (currentImageUrl) {
                    const oldUrlParts = currentImageUrl.split('/');
                    const oldFileName = oldUrlParts[oldUrlParts.length - 1];
                    await supabase.storage.from('concerns').remove([oldFileName]);
                }
            }

            // Update Concern record
            const payload = {
                name: formData.name,
                image_url: finalImageUrl,
                product_ids: selectedProductIds
            };

            const { error } = await supabase
                .from('concerns')
                .update(payload)
                .eq('id', id);

            if (error) throw error;

            router.push('/admin/concerns');
            router.refresh();
        } catch (error: any) {
            console.error('Error updating concern:', error);
            alert('Failed to update concern: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (initialLoading) return <div className="p-6">Loading concern data...</div>;

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center space-x-4 mb-6">
                <Link href="/admin/concerns" className="text-gray-500 hover:text-gray-700">
                    <ArrowLeft className="w-6 h-6" />
                </Link>
                <h1 className="text-2xl font-bold text-gray-800">Edit Concern</h1>
            </div>

            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-8 space-y-6">
                
                {/* Name */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Concern Name</label>
                    <input
                        type="text"
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition-all"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                </div>

                {/* Local Image Upload */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Concern Image</label>
                    <p className="text-xs text-gray-500 mb-3">Upload a new image to replace the current one, or leave this area alone to keep the existing image.</p>
                    
                    {imagePreview ? (
                         <div className="relative w-full h-64 mb-4 rounded-lg overflow-hidden border">
                            <Image src={imagePreview} alt="New Preview" fill className="object-cover" />
                            <div className="absolute top-2 left-2 bg-black text-white text-[10px] px-2 py-1 font-black uppercase rounded">New Image</div>
                            <button 
                                type="button" 
                                onClick={() => { setImageFile(null); setImagePreview(''); }}
                                className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                            </button>
                         </div>
                    ) : currentImageUrl ? (
                         <div className="relative w-full h-64 mb-4 rounded-lg overflow-hidden border">
                            <Image src={currentImageUrl} alt="Current Image" fill className="object-cover" />
                            <div className="absolute top-2 left-2 bg-green-600 text-white text-[10px] px-2 py-1 font-black uppercase rounded">Current Image</div>
                            <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition flex items-center justify-center">
                                <input
                                    type="file"
                                    id="image-upload-replace"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleImageChange}
                                />
                                <label htmlFor="image-upload-replace" className="cursor-pointer bg-white text-black px-4 py-2 rounded font-bold text-sm hover:bg-gray-200">
                                    Replace Image
                                </label>
                            </div>
                         </div>
                    ) : (
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:bg-gray-50 transition">
                            <input
                                type="file"
                                id="image-upload"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageChange}
                            />
                            <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center">
                                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                                <span className="text-sm text-gray-600 font-medium">Click to upload image</span>
                                <span className="text-xs text-gray-400 mt-1">PNG, JPG up to 5MB</span>
                            </label>
                        </div>
                    )}
                </div>

                {/* Product Mapping Selection */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 border-b pb-2">Map Products</label>
                    <p className="text-xs text-gray-500 mb-3">Select products that should appear when a user clicks this concern.</p>
                    
                    <div className="max-h-60 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2 border p-4 rounded-lg bg-gray-50">
                        {allProducts.length === 0 && <span className="text-sm text-gray-500">No products available.</span>}
                        {allProducts.map(product => (
                            <label key={product.id} className="flex items-center space-x-3 bg-white p-2 rounded border cursor-pointer hover:bg-amber-50">
                                <input
                                    type="checkbox"
                                    className="form-checkbox h-4 w-4 text-amber-900 rounded border-gray-300 focus:ring-amber-500"
                                    checked={selectedProductIds.includes(product.id)}
                                    onChange={() => toggleProduct(product.id)}
                                />
                                <span className="text-sm text-gray-800 select-none line-clamp-1">{product.name}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="pt-4">
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 px-4 bg-amber-900 text-white font-medium rounded-lg hover:bg-amber-800 transition-colors flex justify-center items-center ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        {loading ? 'Saving...' : 'Update Concern'}
                    </button>
                </div>
            </form>
        </div>
    );
}
