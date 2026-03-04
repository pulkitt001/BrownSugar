"use client";

import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import {
    Building, Mail, MapPin, Search,
    MessageSquare, ChevronDown, Check,
    MoreVertical, X, Clock, User, Phone
} from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AdminDistributorQueries() {
    const [queries, setQueries] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedQuery, setSelectedQuery] = useState<any | null>(null);

    useEffect(() => {
        fetchQueries();
    }, [statusFilter]);

    const fetchQueries = async () => {
        setIsLoading(true);
        try {
            let query = supabase
                .from('distributor_queries')
                .select('*')
                .order('created_at', { ascending: false });

            if (statusFilter !== "all") {
                query = query.eq('status', statusFilter);
            }

            const { data, error } = await query;
            if (error) throw error;
            setQueries(data || []);
        } catch (error) {
            console.error("Error fetching queries:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('distributor_queries')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setQueries(queries.map(q =>
                q.id === id ? { ...q, status: newStatus } : q
            ));

            if (selectedQuery && selectedQuery.id === id) {
                setSelectedQuery({ ...selectedQuery, status: newStatus });
            }
        } catch (error) {
            console.error("Error updating status:", error);
            alert("Failed to update status. Please try again.");
        }
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'reviewed': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'contacted': return 'bg-green-100 text-green-800 border-green-200';
            case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const filteredQueries = queries.filter(q => {
        if (!searchQuery) return true;
        const searchTerms = searchQuery.toLowerCase();
        return (
            (q.first_name + " " + q.last_name).toLowerCase().includes(searchTerms) ||
            q.email.toLowerCase().includes(searchTerms) ||
            (q.company_name || "").toLowerCase().includes(searchTerms) ||
            q.country.toLowerCase().includes(searchTerms)
        );
    });

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-zinc-800 to-zinc-500 bg-clip-text text-transparent">
                        Distributor Queries
                    </h1>
                    <p className="text-zinc-500 mt-1">Manage and review partnership applications</p>
                </div>
                <div className="bg-zinc-100 px-4 py-2 rounded-lg text-sm font-medium text-zinc-600 border border-zinc-200">
                    Total Queries: {queries.length}
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by name, email, company or country..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                    />
                </div>
                <div className="flex gap-2">
                    {['all', 'pending', 'reviewed', 'contacted'].map((status) => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize border ${statusFilter === status
                                ? 'bg-black text-white border-black'
                                : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-zinc-50/50 border-b border-zinc-200">
                                <th className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-zinc-500">Applicant</th>
                                <th className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-zinc-500">Company / Location</th>
                                <th className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-zinc-500">Date Received</th>
                                <th className="py-4 px-6 text-xs font-bold uppercase tracking-wider text-zinc-500">Status</th>
                                <th className="py-4 px-6 text-center text-xs font-bold uppercase tracking-wider text-zinc-500">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center text-zinc-500">
                                        <div className="flex flex-col items-center justify-center gap-3">
                                            <div className="w-6 h-6 border-2 border-zinc-300 border-t-black rounded-full animate-spin"></div>
                                            <p>Loading queries...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredQueries.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center text-zinc-500">
                                        <Building className="mx-auto mb-3 text-zinc-300" size={32} />
                                        <p>No queries found matching the current filters.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredQueries.map((query) => (
                                    <tr
                                        key={query.id}
                                        className="hover:bg-zinc-50/50 transition-colors cursor-pointer group"
                                        onClick={() => setSelectedQuery(query)}
                                    >
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 font-bold border border-zinc-200">
                                                    {query.first_name[0]}{query.last_name[0]}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-zinc-900 group-hover:text-black transition-colors">
                                                        {query.first_name} {query.last_name}
                                                    </p>
                                                    <div className="flex items-center gap-1 text-sm text-zinc-500 mt-0.5">
                                                        <Mail size={12} />
                                                        {query.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <p className="font-medium text-zinc-800">{query.company_name || 'Individual'}</p>
                                            <div className="flex items-center gap-1 text-sm text-zinc-500 mt-0.5">
                                                <MapPin size={12} />
                                                {query.city ? `${query.city}, ` : ''}{query.country}
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-2 text-zinc-600">
                                                <Clock size={16} className="text-zinc-400" />
                                                <span className="text-sm font-medium">
                                                    {format(new Date(query.created_at), 'MMM dd, yyyy')}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6">
                                            <span className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded border ${getStatusColor(query.status)}`}>
                                                {query.status}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-center">
                                            <button
                                                className="p-2 text-zinc-400 hover:text-black hover:bg-zinc-100 rounded-lg transition-colors"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedQuery(query);
                                                }}
                                            >
                                                <ChevronDown size={20} className="-rotate-90" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Modal */}
            {
                selectedQuery && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>

                            {/* Modal Header */}
                            <div className="px-6 py-5 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-700 font-bold text-lg border border-zinc-300">
                                        {selectedQuery.first_name[0]}{selectedQuery.last_name[0]}
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-zinc-900">
                                            {selectedQuery.first_name} {selectedQuery.last_name}
                                        </h3>
                                        <p className="text-zinc-500 text-sm">
                                            Submitted on {format(new Date(selectedQuery.created_at), 'MMMM do, yyyy (hh:mm a)')}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSelectedQuery(null)}
                                    className="p-2 text-zinc-400 hover:text-black hover:bg-zinc-100 rounded-full transition-colors"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            {/* Modal Content */}
                            <div className="flex-1 overflow-y-auto p-6">

                                <div className="flex items-center justify-between mb-8 pb-6 border-b border-zinc-100">
                                    <div className="flex items-center gap-4">
                                        <span className="text-sm font-bold uppercase tracking-widest text-zinc-500">Current Status:</span>
                                        <span className={`px-3 py-1 text-sm font-bold uppercase tracking-wider rounded border ${getStatusColor(selectedQuery.status)}`}>
                                            {selectedQuery.status}
                                        </span>
                                    </div>

                                    <div className="flex gap-2">
                                        <select
                                            value={selectedQuery.status}
                                            onChange={(e) => updateStatus(selectedQuery.id, e.target.value)}
                                            className="bg-white border border-zinc-200 text-zinc-700 text-sm rounded-lg focus:ring-black focus:border-black block p-2.5 font-medium"
                                        >
                                            <option value="pending">Mark as Pending</option>
                                            <option value="reviewed">Mark as Reviewed</option>
                                            <option value="contacted">Mark as Contacted</option>
                                            <option value="rejected">Mark as Rejected</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                                    <div className="space-y-6">
                                        <div>
                                            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 mb-3">
                                                <User size={14} /> Contact Information
                                            </h4>
                                            <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-100 space-y-3">
                                                <div className="flex items-center gap-3">
                                                    <Mail className="text-zinc-400" size={16} />
                                                    <a href={`mailto:${selectedQuery.email}`} className="text-sm font-medium text-black hover:underline">
                                                        {selectedQuery.email}
                                                    </a>
                                                </div>
                                                {selectedQuery.phone && (
                                                    <div className="flex items-center gap-3">
                                                        <Phone className="text-zinc-400" size={16} />
                                                        <a href={`tel:${selectedQuery.phone}`} className="text-sm font-medium text-black hover:underline">
                                                            {selectedQuery.phone}
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 mb-3">
                                                <Building size={14} /> Business Details
                                            </h4>
                                            <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-100 space-y-3">
                                                <div className="flex items-center justify-between border-b border-zinc-200/60 pb-2">
                                                    <span className="text-zinc-500 text-sm">Company</span>
                                                    <span className="font-semibold text-sm">{selectedQuery.company_name || 'N/A'}</span>
                                                </div>
                                                <div className="flex items-center justify-between border-b border-zinc-200/60 pb-2">
                                                    <span className="text-zinc-500 text-sm">Country</span>
                                                    <span className="font-semibold text-sm text-right">{selectedQuery.country}</span>
                                                </div>
                                                {(selectedQuery.state || selectedQuery.city) && (
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-zinc-500 text-sm">Region</span>
                                                        <span className="font-semibold text-sm text-right">
                                                            {[selectedQuery.city, selectedQuery.state].filter(Boolean).join(", ")}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 mb-3">
                                        <MessageSquare size={14} /> Proposal / Capabilities
                                    </h4>
                                    <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-100">
                                        <p className="text-zinc-700 leading-relaxed font-medium whitespace-pre-wrap">
                                            {selectedQuery.message}
                                        </p>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
