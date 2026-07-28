'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/services/api';
import { 
  Briefcase, 
  Clock, 
  User, 
  Sparkles, 
  Trash2, 
  Edit2, 
  Plus, 
  Check, 
  X, 
  Loader2, 
  ArrowLeft,
  Calendar,
  AlertCircle,
  CheckSquare
} from 'lucide-react';

import { useAuth } from '@/context/AuthContext';

interface Client {
  name: string;
  company: string;
}

interface Project {
  id: number;
  name: string;
  deadline: string | null;
  status: string;
  brief: string;
  client?: Client;
}

interface Task {
  id: number;
  title: string;
  description: string;
  assignee_id: number | null;
  category: 'frontend' | 'backend' | 'design' | 'QA' | string;
  estimated_effort: string;
  deadline: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  assignee?: {
    name: string;
    email: string;
  } | null;
}

interface SuggestedTask {
  tempId: string;
  title: string;
  description: string;
  category: 'frontend' | 'backend' | 'design' | 'QA' | string;
  estimated_effort: string;
  assignee_id: number | null;
  deadline: string;
}

interface Member {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function ProjectDetailsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const projectId = params ? (Array.isArray(params.id) ? params.id[0] : params.id) : '';

  useEffect(() => {
    if (!authLoading && user && user.role !== 'admin') {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // AI Generator States
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestedTask[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isSavingSuggestions, setIsSavingSuggestions] = useState(false);
  const [savingProgress, setSavingProgress] = useState(0);

  // Task Modal CRUD States
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskFormData, setTaskFormData] = useState({
    title: '',
    description: '',
    assignee_id: '',
    category: 'backend',
    estimated_effort: '8h',
    deadline: '',
    status: 'todo',
  });
  const [taskErrors, setTaskErrors] = useState<any>({});
  const [isTaskSubmitting, setIsTaskSubmitting] = useState(false);

  const fetchProjectData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const projectRes = await api.get(`/api/projects/${projectId}`);
      setProject(projectRes.data.data || null);

      const tasksRes = await api.get(`/api/projects/${projectId}/tasks`);
      setTasks(tasksRes.data.data || []);

      const membersRes = await api.get('/api/members');
      setMembers(membersRes.data || []);
    } catch (err: any) {
      console.error('Failed to load project details:', err);
      setError('Could not retrieve project information.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchProjectData();
    }
  }, [projectId]);

  // AI Generator trigger
  const handleGenerateAISuggestions = async () => {
    setIsGenerating(true);
    setAiError(null);
    setSuggestions([]);

    try {
      const response = await api.post(`/api/projects/${projectId}/tasks/generate`);
      const generatedList = response.data.tasks || [];
      
      const mapped = generatedList.map((t: any, idx: number) => ({
        tempId: `${Date.now()}-${idx}`,
        title: t.title || '',
        description: t.description || '',
        category: t.category || 'backend',
        estimated_effort: t.estimated_effort || '8h',
        assignee_id: null,
        deadline: '',
      }));

      setSuggestions(mapped);
    } catch (err: any) {
      console.error('AI breakdown generation failed:', err);
      setAiError(err.response?.data?.message || 'AI task breakdown service timed out. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Modify suggestion details
  const updateSuggestion = (tempId: string, field: keyof SuggestedTask, value: any) => {
    setSuggestions(prev => 
      prev.map(item => item.tempId === tempId ? { ...item, [field]: value } : item)
    );
  };

  // Add customized suggestion row
  const addSuggestionRow = () => {
    setSuggestions(prev => [
      ...prev,
      {
        tempId: `custom-${Date.now()}`,
        title: 'New Custom Task',
        description: '',
        category: 'backend',
        estimated_effort: '8h',
        assignee_id: null,
        deadline: '',
      }
    ]);
  };

  // Delete suggestion row
  const removeSuggestion = (tempId: string) => {
    setSuggestions(prev => prev.filter(item => item.tempId !== tempId));
  };

  // Save selected suggestions to DB
  const handleSaveSuggestions = async () => {
    if (suggestions.length === 0) return;
    setIsSavingSuggestions(true);
    setSavingProgress(0);

    let completed = 0;
    const errors: string[] = [];

    for (const task of suggestions) {
      try {
        const payload = {
          title: task.title,
          description: task.description,
          assignee_id: task.assignee_id ? parseInt(task.assignee_id as any, 10) : null,
          category: task.category,
          estimated_effort: task.estimated_effort,
          deadline: task.deadline || null,
          status: 'todo',
        };

        await api.post(`/api/projects/${projectId}/tasks`, payload);
      } catch (err: any) {
        console.error('Failed to create task suggestion:', err);
        errors.push(task.title);
      } finally {
        completed++;
        setSavingProgress(Math.round((completed / suggestions.length) * 100));
      }
    }

    if (errors.length > 0) {
      alert(`Some tasks could not be created: ${errors.join(', ')}`);
    }

    setSuggestions([]);
    setIsSavingSuggestions(false);
    
    // Refresh task list
    const tasksRes = await api.get(`/api/projects/${projectId}/tasks`);
    setTasks(tasksRes.data.data || []);
  };

  // Manual CRUD Task operations
  const handleOpenAddModal = () => {
    setEditingTask(null);
    setTaskFormData({
      title: '',
      description: '',
      assignee_id: '',
      category: 'backend',
      estimated_effort: '8h',
      deadline: '',
      status: 'todo',
    });
    setTaskErrors({});
    setIsTaskModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setTaskFormData({
      title: task.title,
      description: task.description || '',
      assignee_id: task.assignee_id ? task.assignee_id.toString() : '',
      category: task.category,
      estimated_effort: task.estimated_effort,
      deadline: task.deadline || '',
      status: task.status,
    });
    setTaskErrors({});
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskFormData.title) {
      setTaskErrors({ title: 'Task title is required.' });
      return;
    }

    setTaskErrors({});
    setIsTaskSubmitting(true);

    try {
      const payload = {
        ...taskFormData,
        assignee_id: taskFormData.assignee_id ? parseInt(taskFormData.assignee_id, 10) : null,
      };

      if (editingTask) {
        await api.patch(`/api/tasks/${editingTask.id}`, payload);
      } else {
        await api.post(`/api/projects/${projectId}/tasks`, payload);
      }

      setIsTaskModalOpen(false);
      
      // Refresh tasks
      const tasksRes = await api.get(`/api/projects/${projectId}/tasks`);
      setTasks(tasksRes.data.data || []);
    } catch (err: any) {
      console.error('Task submission failed:', err);
      if (err.response && err.response.data && err.response.data.errors) {
        setTaskErrors(err.response.data.errors);
      }
    } finally {
      setIsTaskSubmitting(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${id}`);
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      console.error('Failed to delete task:', err);
      alert('Could not delete task.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'done':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'review':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'in_progress':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getCategoryStyle = (cat: string) => {
    const format = cat?.toLowerCase();
    if (format === 'backend') return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
    if (format === 'frontend') return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25';
    if (format === 'design') return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
  };

  if (isLoading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-4" />
        <p className="text-sm font-medium">Loading project specifications...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/20 text-red-400 max-w-2xl mx-auto mt-8">
        <h3 className="font-semibold text-lg mb-2">Error Loading Project Details</h3>
        <p className="text-sm">{error || 'Project not found.'}</p>
        <button 
          onClick={() => router.push('/projects')} 
          className="mt-4 px-4 py-2 border border-slate-800 rounded-xl text-xs font-semibold hover:bg-slate-900"
        >
          Back to list
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Navigation */}
      <button 
        onClick={() => router.push('/projects')}
        className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors text-sm font-medium cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </button>

      {/* Project Overview Card */}
      <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-bl-full pointer-events-none"></div>

        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
          <div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/25 mb-2">
              Status: {project.status}
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-100">
              {project.name}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Client: <span className="font-semibold text-slate-300">{project.client?.company || project.client?.name}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 p-3 bg-slate-950/60 border border-slate-850 rounded-2xl text-xs text-slate-400 font-medium font-mono">
            <Calendar className="w-4 h-4 text-purple-400" />
            Deadline: {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'No deadline'}
          </div>
        </div>

        <div className="border-t border-slate-800/60 pt-5 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Project Brief
          </h4>
          <p className="text-sm text-slate-300 leading-relaxed max-w-4xl whitespace-pre-line">
            {project.brief || 'No client brief provided for this project.'}
          </p>
        </div>
      </div>

      {/* AI Task Generator Panel */}
      <div className="bg-slate-900/40 border border-slate-850 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            AI Task Breakdown
          </h2>
          <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider bg-purple-500/5 border border-purple-500/10 px-2 py-0.5 rounded-lg">
            Powered by Gemini API
          </span>
        </div>

        <p className="text-sm text-slate-400 mb-6 leading-relaxed max-w-3xl">
          Instantly convert raw client briefs into a list of deliverables. Review estimates, categories, assign tasks directly, and save suggestions to the project database.
        </p>

        {aiError && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {aiError}
          </div>
        )}

        {suggestions.length === 0 ? (
          <button
            onClick={handleGenerateAISuggestions}
            disabled={isGenerating || !project.brief}
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg active:scale-[0.98] transition-all cursor-pointer text-sm disabled:opacity-50 disabled:pointer-events-none"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing client brief...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Suggested Tasks
              </>
            )}
          </button>
        ) : (
          <div className="space-y-6">
            <div className="overflow-x-auto border border-slate-800/80 rounded-2xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-4 py-3 w-[25%]">Title</th>
                    <th className="px-4 py-3 w-[30%]">Description</th>
                    <th className="px-4 py-3 w-[15%]">Category</th>
                    <th className="px-4 py-3 w-[10%]">Effort</th>
                    <th className="px-4 py-3 w-[15%]">Assignee</th>
                    <th className="px-4 py-3 text-right w-[5%]"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                  {suggestions.map((sug) => (
                    <tr key={sug.tempId} className="hover:bg-slate-800/10">
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={sug.title}
                          onChange={(e) => updateSuggestion(sug.tempId, 'title', e.target.value)}
                          className="w-full bg-slate-950/40 border border-slate-800 focus:border-purple-500/50 rounded-lg p-2 text-slate-200 text-xs outline-none"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={sug.description}
                          onChange={(e) => updateSuggestion(sug.tempId, 'description', e.target.value)}
                          className="w-full bg-slate-950/40 border border-slate-800 focus:border-purple-500/50 rounded-lg p-2 text-slate-200 text-xs outline-none"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={sug.category}
                          onChange={(e) => updateSuggestion(sug.tempId, 'category', e.target.value)}
                          className="w-full bg-slate-950/40 border border-slate-800 focus:border-purple-500/50 rounded-lg p-2 text-slate-200 text-xs outline-none"
                        >
                          <option value="backend">Backend</option>
                          <option value="frontend">Frontend</option>
                          <option value="design">Design</option>
                          <option value="QA">QA</option>
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={sug.estimated_effort}
                          onChange={(e) => updateSuggestion(sug.tempId, 'estimated_effort', e.target.value)}
                          className="w-full bg-slate-950/40 border border-slate-800 focus:border-purple-500/50 rounded-lg p-2 text-slate-200 text-xs outline-none font-mono"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={sug.assignee_id || ''}
                          onChange={(e) => updateSuggestion(sug.tempId, 'assignee_id', e.target.value ? parseInt(e.target.value, 10) : null)}
                          className="w-full bg-slate-950/40 border border-slate-800 focus:border-purple-500/50 rounded-lg p-2 text-slate-200 text-xs outline-none"
                        >
                          <option value="">Unassigned</option>
                          {members.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          onClick={() => removeSuggestion(sug.tempId)}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-red-500/30 text-slate-500 hover:text-red-400 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-between items-center gap-4">
              <button
                onClick={addSuggestionRow}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-slate-800 hover:bg-slate-800/40 text-slate-300 font-semibold py-2 px-4 rounded-xl text-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Custom Row
              </button>

              <div className="flex w-full sm:w-auto gap-3">
                <button
                  onClick={() => setSuggestions([])}
                  className="flex-1 sm:flex-none border border-slate-850 hover:bg-slate-950/20 text-slate-400 font-semibold py-2 px-4 rounded-xl text-sm transition-all"
                >
                  Discard All
                </button>
                <button
                  onClick={handleSaveSuggestions}
                  disabled={isSavingSuggestions}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2 px-6 rounded-xl shadow-lg active:scale-[0.98] transition-all cursor-pointer text-sm"
                >
                  {isSavingSuggestions ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving ({savingProgress}%)
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Confirm & Save Tasks ({suggestions.length})
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task List Section */}
      <div className="bg-slate-900/40 border border-slate-850 rounded-3xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 className="font-bold text-lg text-slate-200">
              Project Tasks ({tasks.length})
            </h3>
            <p className="text-xs text-slate-400 mt-1">Review, assign, and customize developer deliverables.</p>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 border border-slate-850 bg-slate-900 hover:border-purple-500/30 text-slate-300 hover:text-purple-400 font-semibold py-2 px-4 rounded-xl text-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Manual Task
          </button>
        </div>

        {tasks.length === 0 ? (
          <div className="text-center py-12">
            <CheckSquare className="w-12 h-12 text-slate-650 mx-auto mb-4" />
            <h4 className="font-bold text-slate-400">No Tasks Configured Yet</h4>
            <p className="text-xs text-slate-500 mt-1">Use the AI Task Breakdown tool above to generate templates.</p>
          </div>
        ) : (
          <div className="overflow-hidden border border-slate-800/80 rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/20 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">Title</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Effort</th>
                    <th className="px-6 py-4">Assignee</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                  {tasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-800/20 transition-all">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-200">{task.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5 max-w-sm truncate">
                          {task.description || 'No description provided.'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold border ${getCategoryStyle(task.category)}`}>
                          {task.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-400">{task.estimated_effort || '—'}</td>
                      <td className="px-6 py-4">
                        {task.assignee ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-300 font-semibold">{task.assignee.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-500 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(task.status)}`}>
                          {task.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleOpenEditModal(task)}
                            className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-purple-500/30 text-slate-400 hover:text-purple-400 transition-all cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal - Add / Edit Task */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setIsTaskModalOpen(false)}></div>
          
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setIsTaskModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold text-slate-200 mb-6">
              {editingTask ? 'Modify Task' : 'Add Manual Task'}
            </h3>

            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Task Title
                </label>
                <input
                  type="text"
                  value={taskFormData.title}
                  onChange={(e) => setTaskFormData({ ...taskFormData, title: e.target.value })}
                  placeholder="e.g. Design DB Migrations"
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  required
                />
                {taskErrors.title && (
                  <p className="text-xs text-red-400 mt-1">{taskErrors.title}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Task Description
                </label>
                <textarea
                  value={taskFormData.description}
                  onChange={(e) => setTaskFormData({ ...taskFormData, description: e.target.value })}
                  placeholder="Briefly describe the task scope..."
                  rows={3}
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Category
                  </label>
                  <select
                    value={taskFormData.category}
                    onChange={(e) => setTaskFormData({ ...taskFormData, category: e.target.value })}
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-3 text-slate-200 text-sm outline-none transition-colors"
                  >
                    <option value="backend">Backend</option>
                    <option value="frontend">Frontend</option>
                    <option value="design">Design</option>
                    <option value="QA">QA</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Estimated Effort
                  </label>
                  <input
                    type="text"
                    value={taskFormData.estimated_effort}
                    onChange={(e) => setTaskFormData({ ...taskFormData, estimated_effort: e.target.value })}
                    placeholder="e.g. 8h or 2d"
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Assignee
                  </label>
                  <select
                    value={taskFormData.assignee_id}
                    onChange={(e) => setTaskFormData({ ...taskFormData, assignee_id: e.target.value })}
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-3 text-slate-200 text-sm outline-none transition-colors"
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Status
                  </label>
                  <select
                    value={taskFormData.status}
                    onChange={(e) => setTaskFormData({ ...taskFormData, status: e.target.value })}
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-3 text-slate-200 text-sm outline-none transition-colors"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Deadline Date
                </label>
                <input
                  type="date"
                  value={taskFormData.deadline}
                  onChange={(e) => setTaskFormData({ ...taskFormData, deadline: e.target.value })}
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="flex-1 border border-slate-800 hover:bg-slate-950/40 text-slate-400 font-semibold py-2.5 rounded-xl text-sm transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isTaskSubmitting}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {isTaskSubmitting ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
