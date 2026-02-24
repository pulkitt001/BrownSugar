'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Trash2, Plus, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';

// Define the type for a Slide
interface Slide {
    id: string;
    image: string;
    title: string | null;
    subtitle: string | null;
    created_at: string;
}

export default function SliderManagement() {
    const [slides, setSlides] = useState<Slide[]>([]);
    const [loading, setLoading] = useState(true);

    // Fetch Slides
    const fetchSlides = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('hero_slides')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching slides:', error);
        } else {
            setSlides(data || []);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchSlides();
    }, [supabase]);

    // Delete Slide
    const handleDelete = async (id: string, imageUrl: string) => {
        if (!confirm('Are you sure you want to delete this slide?')) return;

        try {
            // 1. Delete record from DB
            const { error: dbError } = await supabase
                .from('hero_slides')
                .delete()
                .eq('id', id);

            if (dbError) throw dbError;

            // 2. Delete image from Storage (optional, but good practice if using storage)
            // For now, if images are just URLs, we skip this. 
            // If image path starts with a known storage bucket prefix, delete it.
            // Assuming images might be in 'hero-slides' bucket:
            // const { error: storageError } = await supabase.storage.from('hero-slides').remove([imageUrl]);

            setSlides(prev => prev.filter(slide => slide.id !== id));
        } catch (error) {
            console.error('Error deleting slide:', error);
            alert('Failed to delete slide');
        }
    };

    if (loading) return <div className="p-6">Loading slides...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-800">Slider Management</h1>
                <Link
                    href="/admin/slider/add"
                    className="flex items-center px-4 py-2 bg-amber-900 text-white rounded-lg hover:bg-amber-800 transition-colors"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Add New Slide
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {slides.length === 0 ? (
                    <p className="text-gray-500 col-span-full text-center py-10">No slides found. Add one to get started!</p>
                ) : (
                    slides.map((slide) => (
                        <div key={slide.id} className="bg-white rounded-xl shadow-sm overflow-hidden group">
                            <div className="relative h-48 bg-gray-100">
                                <img
                                    src={slide.image}
                                    alt={slide.title || 'Slide'}
                                    className="w-full h-full object-cover"
                                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x200?text=Image+Error'; }}
                                />
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all" />
                            </div>
                            <div className="p-4">
                                <h3 className="font-semibold text-gray-800 truncate">{slide.title || 'No Title'}</h3>
                                <p className="text-sm text-gray-500 truncate">{slide.subtitle || 'No Subtitle'}</p>
                                <div className="mt-4 flex justify-end">
                                    <button
                                        onClick={() => handleDelete(slide.id, slide.image)}
                                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Delete Slide"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
