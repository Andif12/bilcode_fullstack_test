'use client';

import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Briefcase, Plus, Search, Eye, Edit2, Trash2, X, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

interface Client {
  id: number;
  name: string;
  company: string;
}

interface Project {
  id: number;
  client_id: number;
  name: string;
  deadline: string;
  status: 'pending' | 'active' | 'completed';
  brief: string;
  client?: Client;
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

export default function ProjectsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user && user.role !== 'admin') {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter State
  const [filterClient, setFilterClient] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    client_id: '',
    name: '',
    deadline: '',
    status: 'active',
    brief: '',
  });
  const [formErrors, setFormErrors] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjects = async (page = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: any = { page };
      if (filterClient) params.client_id = filterClient;
      if (filterStatus) params.status = filterStatus;

      const response = await api.get('/api/projects', { params });
      setProjects(response.data.data || []);
      setMeta(response.data.meta || null);
      setCurrentPage(page);
    } catch (err) {
      console.error('Failed to fetch projects:', err);
      setError('Could not retrieve projects list.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchClientsDropdown = async () => {
    try {
      // Fetch all clients (pass per_page=100 for dropdown)
      const res = await api.get('/api/clients?per_page=100');
      setClients(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch clients for dropdown:', err);
    }
  };

  useEffect(() => {
    fetchProjects(1);
    fetchClientsDropdown();
  }, []);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProjects(1);
  };

  const handleOpenAddModal = () => {
    setFormData({
      client_id: clients[0]?.id.toString() || '',
      name: '',
      deadline: '',
      status: 'active',
      brief: '',
    });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (project: Project) => {
    setSelectedProject(project);
    setFormData({
      client_id: project.client_id.toString(),
      name: project.name,
      deadline: project.deadline || '',
      status: project.status,
      brief: project.brief || '',
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent, isEdit = false) => {
    e.preventDefault();
    if (!formData.name || !formData.client_id) {
      setFormErrors({
        name: !formData.name ? 'Project name is required.' : undefined,
        client_id: !formData.client_id ? 'Client selection is required.' : undefined,
      });
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        client_id: parseInt(formData.client_id, 10),
      };

      if (isEdit && selectedProject) {
        await api.put(`/api/projects/${selectedProject.id}`, payload);
        setIsEditModalOpen(false);
      } else {
        await api.post('/api/projects', payload);
        setIsAddModalOpen(false);
      }
      fetchProjects(currentPage);
    } catch (err: any) {
      console.error('Form submission failed:', err);
      if (err.response && err.response.data && err.response.data.errors) {
        setFormErrors(err.response.data.errors);
      } else {
        setError('Operation failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!confirm('Are you sure you want to delete this project? All associated tasks will be removed.')) {
      return;
    }

    try {
      await api.delete(`/api/projects/${id}`);
      fetchProjects(currentPage);
    } catch (err) {
      console.error('Failed to delete project:', err);
      alert('Could not delete project.');
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'active':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-3">
            <Briefcase className="w-8 h-8 text-purple-500" />
            Projects Dashboard
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create projects, upload client briefs, and review execution stages.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 px-4 rounded-xl shadow-lg active:scale-[0.98] transition-all cursor-pointer text-sm self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          Create New Project
        </button>
      </div>

      {/* Filters */}
      <form onSubmit={handleFilterSubmit} className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-5 shadow-lg flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full space-y-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Client
          </label>
          <select
            value={filterClient}
            onChange={(e) => setFilterClient(e.target.value)}
            className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2 px-3 text-slate-300 text-sm outline-none transition-colors"
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company || c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 w-full space-y-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Status
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2 px-3 text-slate-300 text-sm outline-none transition-colors"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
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
              setFilterClient('');
              setFilterStatus('');
              fetchProjects(1);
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
          <p className="text-xs font-semibold">Loading projects...</p>
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/20 border border-slate-800/80 rounded-3xl">
          <Briefcase className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="font-bold text-slate-300">No Projects Found</h3>
          <p className="text-sm text-slate-500 mt-1">Create a new project or broaden your filters.</p>
        </div>
      ) : (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/20 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Project Name</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Deadline</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-slate-800/20 transition-all">
                    <td className="px-6 py-4 font-semibold text-slate-200">{project.name}</td>
                    <td className="px-6 py-4">{project.client?.company || project.client?.name || '—'}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">
                      {project.deadline ? new Date(project.deadline).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold border ${getStatusStyle(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/projects/${project.id}`}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-purple-500/30 text-slate-400 hover:text-purple-400 transition-all"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleOpenEditModal(project)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-purple-500/30 text-slate-400 hover:text-purple-400 transition-all cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProject(project.id)}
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
                Page {meta.current_page} of {meta.last_page} ({meta.total} projects total)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => fetchProjects(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 border border-slate-800 hover:border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => fetchProjects(currentPage + 1)}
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

      {/* Modal - Add / Edit Project */}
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
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-200 overflow-y-auto max-h-[90vh]">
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
              {isEditModalOpen ? 'Edit Project Details' : 'Create New Project'}
            </h3>

            <form onSubmit={(e) => handleFormSubmit(e, isEditModalOpen)} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Client Partner
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  required
                >
                  <option value="" disabled>Select client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company || c.name}
                    </option>
                  ))}
                </select>
                {formErrors.client_id && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.client_id}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Project Title
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Website Redesign"
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  required
                />
                {formErrors.name && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Deadline Date
                  </label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  />
                  {formErrors.deadline && (
                    <p className="text-xs text-red-400 mt-1">{formErrors.deadline}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Project Stage
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  >
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                  {formErrors.status && (
                    <p className="text-xs text-red-400 mt-1">{formErrors.status}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Client Brief Description (For AI task breakdown)
                </label>
                <textarea
                  value={formData.brief}
                  onChange={(e) => setFormData({ ...formData, brief: e.target.value })}
                  placeholder="Paste raw email briefs or client description text here..."
                  rows={4}
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors resize-none"
                />
                {formErrors.brief && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.brief}</p>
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
                  {isSubmitting ? 'Saving...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
