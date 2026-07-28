'use client';

import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Users, Search, Plus, Edit2, Trash2, X, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

interface Client {
  id: number;
  name: string;
  contact: string;
  company: string;
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

export default function ClientsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user && user.role !== 'admin') {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [searchName, setSearchName] = useState('');
  const [searchCompany, setSearchCompany] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Form State
  const [formData, setFormData] = useState({ name: '', contact: '', company: '' });
  const [formErrors, setFormErrors] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchClients = async (page = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: any = { page };
      if (searchName) params.name = searchName;
      if (searchCompany) params.company = searchCompany;

      const response = await api.get('/api/clients', { params });
      setClients(response.data.data || []);
      setMeta(response.data.meta || null);
      setCurrentPage(page);
    } catch (err: any) {
      console.error('Failed to fetch clients:', err);
      setError('Could not retrieve client details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients(1);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchClients(1);
  };

  const handleOpenAddModal = () => {
    setFormData({ name: '', contact: '', company: '' });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (client: Client) => {
    setSelectedClient(client);
    setFormData({ name: client.name, contact: client.contact || '', company: client.company || '' });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent, isEdit = false) => {
    e.preventDefault();
    if (!formData.name) {
      setFormErrors({ name: 'Client name is required.' });
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

    try {
      if (isEdit && selectedClient) {
        await api.put(`/api/clients/${selectedClient.id}`, formData);
        setIsEditModalOpen(false);
      } else {
        await api.post('/api/clients', formData);
        setIsAddModalOpen(false);
      }
      fetchClients(currentPage);
    } catch (error: any) {
      console.error('Form submission failed:', error);
      if (error.response && error.response.data && error.response.data.errors) {
        setFormErrors(error.response.data.errors);
      } else {
        setError('Form operation failed. Please check credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClient = async (id: number) => {
    if (!confirm('Are you sure you want to delete this client? All related projects and tasks will be removed.')) {
      return;
    }

    try {
      await api.delete(`/api/clients/${id}`);
      fetchClients(currentPage);
    } catch (err) {
      console.error('Deletion error:', err);
      alert('Could not delete client.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-500" />
            Client Directory
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage clients, corporate details, and communication contacts.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 px-4 rounded-xl shadow-lg active:scale-[0.98] transition-all cursor-pointer text-sm self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          Add New Client
        </button>
      </div>

      {/* Filter Section */}
      <form onSubmit={handleSearchSubmit} className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-5 shadow-lg flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full space-y-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Client Name
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Filter by name..."
              className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2 pl-9 pr-4 text-slate-300 text-sm outline-none transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 w-full space-y-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Company Name
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchCompany}
              onChange={(e) => setSearchCompany(e.target.value)}
              placeholder="Filter by company..."
              className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2 pl-9 pr-4 text-slate-300 text-sm outline-none transition-colors"
            />
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            type="submit"
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold py-2.5 px-5 rounded-xl text-sm transition-all cursor-pointer"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={() => {
              setSearchName('');
              setSearchCompany('');
              fetchClients(1);
            }}
            className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 border border-slate-800 hover:bg-slate-900/60 text-slate-400 font-semibold py-2.5 px-4 rounded-xl text-sm transition-all cursor-pointer"
          >
            Reset
          </button>
        </div>
      </form>

      {/* Main Content Grid */}
      {isLoading ? (
        <div className="h-[40vh] flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin mb-4" />
          <p className="text-xs font-semibold">Fetching directory...</p>
        </div>
      ) : clients.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/20 border border-slate-800/80 rounded-3xl">
          <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="font-bold text-slate-300">No Clients Found</h3>
          <p className="text-sm text-slate-500 mt-1">Try expanding your search filter or add a new client.</p>
        </div>
      ) : (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/20 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-800/20 transition-all">
                    <td className="px-6 py-4 font-semibold text-slate-200">{client.name}</td>
                    <td className="px-6 py-4">{client.company || '—'}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">{client.contact || '—'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleOpenEditModal(client)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-purple-500/30 text-slate-400 hover:text-purple-400 transition-all cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClient(client.id)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <div className="h-16 flex items-center justify-between px-6 border-t border-slate-800 bg-slate-950/20">
              <span className="text-xs text-slate-500 font-medium">
                Page {meta.current_page} of {meta.last_page} ({meta.total} clients total)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => fetchClients(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 border border-slate-800 hover:border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => fetchClients(currentPage + 1)}
                  disabled={currentPage === meta.last_page}
                  className="p-2 border border-slate-800 hover:border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal - Add / Edit Client */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
            }}
          ></div>

          {/* Modal Card */}
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => {
                setIsAddModalOpen(false);
                setIsEditModalOpen(false);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
              {isEditModalOpen ? 'Edit Client Details' : 'Add New Client'}
            </h3>

            <form onSubmit={(e) => handleFormSubmit(e, isEditModalOpen)} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Client Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. John Doe"
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  required
                />
                {formErrors.name && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Company Name
                </label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="e.g. Acme Corp"
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                />
                {formErrors.company && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.company}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Contact / Communication Info
                </label>
                <input
                  type="text"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  placeholder="e.g. contact@email.com or +1234..."
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                />
                {formErrors.contact && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.contact}</p>
                )}
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setIsEditModalOpen(false);
                  }}
                  className="flex-1 border border-slate-800 hover:bg-slate-950/40 text-slate-400 font-semibold py-2.5 rounded-xl text-sm transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
