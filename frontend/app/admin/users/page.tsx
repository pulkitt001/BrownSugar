'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Mail, Phone, Calendar } from 'lucide-react';
import { format } from 'date-fns';

interface UserProfile {
    id: string;
    full_name: string;
    email: string;
    mobile_number: string | null;
    phone_number?: string | null;
    updated_at: string | null;
    created_at?: string | null;
    role: string;
}

export default function CustomersManagement() {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const res = await fetch('/api/admin/users', {
                headers: {
                    'Content-Type': 'application/json',
                    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
                },
                cache: 'no-store',
            });

            if (res.ok) {
                const json = await res.json();
                setUsers(json.users || []);
            } else {
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*');

                if (error) {
                    console.error('Error fetching users:', error);
                } else {
                    setUsers(data || []);
                }
            }
        } catch (err) {
            console.error('Failed to load users:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    if (loading) return <div className="p-6">Loading customers...</div>;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">Customers</h1>

            <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-semibold text-gray-600">Name</th>
                                <th className="px-6 py-4 font-semibold text-gray-600">Contact</th>
                                <th className="px-6 py-4 font-semibold text-gray-600">Role</th>
                                <th className="px-6 py-4 font-semibold text-gray-600">Last Active / Updated</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {users.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                                        No customers found.
                                    </td>
                                </tr>
                            ) : (
                                users.map((user) => {
                                    const displayPhone = user.mobile_number || user.phone_number;
                                    const displayDate = user.updated_at || user.created_at;

                                    return (
                                        <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center">
                                                    <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-800 font-bold mr-3">
                                                        {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                                                    </div>
                                                    <span className="font-medium text-gray-900">{user.full_name || 'No Name'}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col space-y-1">
                                                    <div className="flex items-center text-sm text-gray-600">
                                                        <Mail className="w-3 h-3 mr-2" />
                                                        {user.email || 'No Email'}
                                                    </div>
                                                    {displayPhone && (
                                                        <div className="flex items-center text-sm text-gray-600">
                                                            <Phone className="w-3 h-3 mr-2" />
                                                            {displayPhone}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                                                    }`}>
                                                    {user.role || 'user'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-600 text-sm">
                                                <div className="flex items-center">
                                                    <Calendar className="w-3 h-3 mr-2 text-gray-400" />
                                                    {displayDate ? format(new Date(displayDate), 'MMM dd, yyyy') : '-'}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
