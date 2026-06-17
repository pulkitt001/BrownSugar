'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Pencil, Trash2, Plus } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface Concern {
    id: string;
    name: string;
    image_url: string;
    product_ids: string[];
}



export default function ConcernsManagement() {
    const [concerns, setConcerns] = useState<Concern[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchConcerns = async () => {
            try {
                setLoading(true);
                const { data, error } = await supabase
                    .from('concerns')
                    .select('id, name, image_url, product_ids')
                    .order('created_at', { ascending: false });

                if (error) {
                    console.error('Supabase Error:', error);
                    alert('Error loading concerns. See console.');
                } else {
                    setConcerns(data || []);
                }
            } catch (err) {
                console.error('Unexpected setup error:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchConcerns();
    }, []);

    const handleDelete = async (id: string, imageUrl: string) => {
        if (!confirm('Are you sure you want to delete this concern?')) return;

        try {
            // First delete image from storage if it exists
            if (imageUrl) {
                const urlParts = imageUrl.split('/');
                const fileName = urlParts[urlParts.length - 1];

                const { error: storageError } = await supabase.storage
                    .from('concerns')
                    .remove([fileName]);
                
                if(storageError) {
                    console.error('Storage deletion warning:', storageError);
                }
            }

            // Then delete record
            const { error } = await supabase
                .from('concerns')
                .delete()
                .eq('id', id);

            if (error) throw error;
            setConcerns(prev => prev.filter(c => c.id !== id));
        } catch (error) {
            console.error('Error deleting concern:', error);
            alert('Failed to delete concern');
        }
    };

    if (loading) return <div className="p-6">Loading concerns...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-800">Shop by Concerns</h1>
                <Link
                    href="/admin/concerns/add"
                    className="flex items-center px-4 py-2 bg-amber-900 text-white rounded-lg hover:bg-amber-800 transition-colors"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Add Concern
                </Link>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-semibold text-gray-600">Concern</th>
                                <th className="px-6 py-4 font-semibold text-gray-600">Mapped Products</th>
                                <th className="px-6 py-4 font-semibold text-gray-600 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {concerns.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                                        No concerns found. Add your first concern!
                                    </td>
                                </tr>
                            ) : (
                                concerns.map((concern) => (
                                    <tr key={concern.id} className="hover:bg-gray-50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-16 h-16 relative rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                                                    {concern.image_url ? (
                                                        <Image
                                                            src={concern.image_url}
                                                            alt={concern.name}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                            <span className="text-xs">No img</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">{concern.name}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                                                {concern.product_ids?.length || 0} Products
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right space-x-2">
                                            <Link href={`/admin/concerns/${concern.id}`} className="inline-flex p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                                                <Pencil className="w-4 h-4" />
                                            </Link>
                                            <button
                                                onClick={() => handleDelete(concern.id, concern.image_url)}
                                                className="inline-flex p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Delete"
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
        </div>
    );
}
