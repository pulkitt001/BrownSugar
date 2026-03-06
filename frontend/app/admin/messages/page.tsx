"use client";

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Mail, CheckCircle, Search, RefreshCw, X, Eye, Loader2 } from 'lucide-react';

interface ContactMessage {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    order_id: string | null;
    subject: string;
    message: string;
    status: 'new' | 'read' | 'resolved';
    created_at: string;
}

export default function AdminMessagesPage() {
    const [messages, setMessages] = useState<ContactMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);

    const fetchMessages = async () => {
        setLoading(true);
        try {
            let query = supabase
                .from('contact_messages')
                .select('*')
                .order('created_at', { ascending: false });

            if (filterStatus !== 'all') {
                query = query.eq('status', filterStatus);
            }

            const { data, error } = await query;
            if (error) throw error;
            setMessages(data || []);
        } catch (err: any) {
            console.error('Error fetching messages:', err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMessages();
    }, [filterStatus]);

    const updateMessageStatus = async (id: string, newStatus: 'new' | 'read' | 'resolved') => {
        try {
            const { error } = await supabase
                .from('contact_messages')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;

            setMessages(prev => prev.map(msg => msg.id === id ? { ...msg, status: newStatus } : msg));
            if (selectedMessage && selectedMessage.id === id) {
                setSelectedMessage({ ...selectedMessage, status: newStatus });
            }
        } catch (err: any) {
            alert(`Error updating status: ${err.message}`);
        }
    };

    const handleOpenMessage = (msg: ContactMessage) => {
        setSelectedMessage(msg);
        if (msg.status === 'new') {
            updateMessageStatus(msg.id, 'read');
        }
    };

    const filteredMessages = messages.filter(msg => {
        const searchLower = searchTerm.toLowerCase();
        return (
            msg.name.toLowerCase().includes(searchLower) ||
            msg.email.toLowerCase().includes(searchLower) ||
            msg.subject.toLowerCase().includes(searchLower) ||
            (msg.order_id && msg.order_id.toLowerCase().includes(searchLower))
        );
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Customer Messages</h1>
                    <p className="text-sm text-gray-500 mt-1">Manage inquiries from the Contact Us page.</p>
                </div>
                <button
                    onClick={fetchMessages}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors text-sm font-medium border border-gray-200"
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            {/* Filters & Search */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-4 justify-between">
                <div className="flex gap-2">
                    {['all', 'new', 'read', 'resolved'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setFilterStatus(status)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${filterStatus === status
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-gray-50 text-gray-600 border border-transparent hover:bg-gray-100'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
                <div className="relative w-full sm:w-72">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search name, email, subject..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all bg-gray-50"
                    />
                </div>
            </div>

            {/* Main Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                                <th className="px-6 py-4 font-semibold">Date</th>
                                <th className="px-6 py-4 font-semibold">Customer</th>
                                <th className="px-6 py-4 font-semibold">Subject</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                        <Loader2 size={24} className="animate-spin mx-auto mb-2 text-gray-400" />
                                        Loading messages...
                                    </td>
                                </tr>
                            ) : filteredMessages.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                        <Mail size={32} className="mx-auto mb-3 text-gray-300" />
                                        No messages found.
                                    </td>
                                </tr>
                            ) : (
                                filteredMessages.map((msg) => (
                                    <tr
                                        key={msg.id}
                                        className={`hover:bg-gray-50/50 transition-colors cursor-pointer ${msg.status === 'new' ? 'bg-amber-50/30' : ''}`}
                                        onClick={() => handleOpenMessage(msg)}
                                    >
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {new Date(msg.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="font-semibold text-gray-900">{msg.name}</p>
                                            <p className="text-xs text-gray-500">{msg.email}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className={`font-medium text-sm truncate max-w-[200px] ${msg.status === 'new' ? 'text-gray-900' : 'text-gray-600'}`}>{msg.subject}</p>
                                            {msg.order_id && <span className="text-xs text-amber-600 font-semibold uppercase tracking-wider">{msg.order_id}</span>}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${msg.status === 'new' ? 'bg-amber-100 text-amber-800' :
                                                msg.status === 'resolved' ? 'bg-green-100 text-green-800' :
                                                    'bg-gray-100 text-gray-800'
                                                }`}>
                                                {msg.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <button className="text-gray-400 hover:text-gray-900 transition-colors p-2 rounded-lg hover:bg-gray-100">
                                                <Eye size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Message Detail Modal overlay */}
            {selectedMessage && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Message Details</h3>
                                <p className="text-xs text-gray-500 mt-0.5">Received on {new Date(selectedMessage.created_at).toLocaleString('en-IN')}</p>
                            </div>
                            <button onClick={() => setSelectedMessage(null)} className="text-gray-400 hover:text-black p-2 bg-white rounded-full border border-gray-200 shadow-sm transition-colors">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto">
                            <div className="grid grid-cols-2 gap-6 mb-8">
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Customer</p>
                                        <p className="font-medium text-gray-900">{selectedMessage.name}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Email</p>
                                        <a href={`mailto:${selectedMessage.email}`} className="text-amber-600 hover:underline font-medium text-sm">{selectedMessage.email}</a>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Phone</p>
                                        <p className="text-sm font-medium text-gray-900">{selectedMessage.phone || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Order ID</p>
                                        <p className="text-sm font-mono font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded inline-block">{selectedMessage.order_id || 'N/A'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-6">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-800 mb-2">Subject: {selectedMessage.subject}</p>
                                <div className="prose prose-sm max-w-none text-gray-800 whitespace-pre-wrap leading-relaxed">
                                    {selectedMessage.message}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer (Actions) */}
                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center sm:flex-row flex-col gap-4">
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold text-gray-600">Mark as:</span>
                                <select
                                    value={selectedMessage.status}
                                    onChange={(e) => updateMessageStatus(selectedMessage.id, e.target.value as any)}
                                    className="text-sm border-gray-300 rounded-lg shadow-sm focus:border-amber-500 focus:ring-amber-500 px-3 py-1.5"
                                >
                                    <option value="new">New</option>
                                    <option value="read">Read</option>
                                    <option value="resolved">Resolved</option>
                                </select>
                            </div>

                            <div className="flex gap-3 w-full sm:w-auto">
                                <a
                                    href={`mailto:${selectedMessage.email}?subject=RE: ${selectedMessage.subject}`}
                                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors shadow-sm"
                                >
                                    <Mail size={16} /> Reply via Email
                                </a>
                                {selectedMessage.status !== 'resolved' && (
                                    <button
                                        onClick={() => {
                                            updateMessageStatus(selectedMessage.id, 'resolved');
                                            setSelectedMessage(null);
                                        }}
                                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition-colors shadow-sm"
                                    >
                                        <CheckCircle size={16} /> Resolve
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
