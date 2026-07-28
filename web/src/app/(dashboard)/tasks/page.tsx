'use client';

import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { 
  CheckSquare, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Loader2, 
  User, 
  Clock, 
  Briefcase, 
  UserPlus 
} from 'lucide-react';

interface Project {
  id: number;
  name: string;
}

interface Member {
  id: number;
  name: string;
  email: string;
}

interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  assignee_id: number | null;
  category: string;
  estimated_effort: string;
  deadline: string | null;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  project?: {
    name: string;
  };
  assignee?: {
    name: string;
    email: string;
  } | null;
}

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters State
  const [filterProject, setFilterProject] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');

  // Modal State
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    project_id: '',
    title: '',
    description: '',
    assignee_id: '',
    category: 'backend',
    estimated_effort: '8h',
    deadline: '',
    status: 'todo',
  });
  const [formErrors, setFormErrors] = useState<any>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      const params: any = { per_page: 100 }; // Fetch up to 100 for Kanban
      if (filterProject) params.project_id = filterProject;
      if (filterAssignee) {
        params.assignee_id = filterAssignee;
      } else if (user.role === 'member') {
        // Default member view to their own assigned tasks
        params.assignee_id = user.id;
      }

      // Fetch tasks and members list (which are accessible by members and admins)
      const [tasksRes, membersRes] = await Promise.all([
        api.get('/api/tasks', { params }),
        api.get('/api/members'),
      ]);

      const fetchedTasks = tasksRes.data.data || [];
      setTasks(fetchedTasks);
      setMembers(membersRes.data || []);

      // Role-aware project list compilation
      let projectsData = [];
      if (user.role === 'admin') {
        const projectsRes = await api.get('/api/projects?per_page=100');
        projectsData = projectsRes.data.data || [];
      } else {
        // Members don't have access to GET /api/projects, so we extract 
        // unique projects directly from their retrieved tasks.
        const uniqueProjectsMap: { [key: number]: any } = {};
        fetchedTasks.forEach((t: any) => {
          if (t.project) {
            uniqueProjectsMap[t.project.id] = {
              id: t.project.id,
              name: t.project.name
            };
          }
        });
        projectsData = Object.values(uniqueProjectsMap);
      }
      setProjects(projectsData);
    } catch (err) {
      console.error('Failed to load tasks data:', err);
      setError('Could not retrieve task specifications.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filterProject, filterAssignee, user]);

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, id: number) => {
    e.dataTransfer.setData('text/plain', id.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: Task['status']) => {
    e.preventDefault();
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (!taskIdStr) return;
    const taskId = parseInt(taskIdStr, 10);

    // Optimistically update local UI state
    setTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, status: targetStatus } : t)
    );

    try {
      // Call status update endpoint
      await api.patch(`/api/tasks/${taskId}/status`, { status: targetStatus });
    } catch (err) {
      console.error('Failed to update task status:', err);
      alert('Could not sync status with server. Reverting...');
      // Reload tasks to sync
      fetchData();
    }
  };

  // Open Task Modal
  const handleOpenAddModal = () => {
    setEditingTask(null);
    setFormData({
      project_id: projects[0]?.id.toString() || '',
      title: '',
      description: '',
      assignee_id: '',
      category: 'backend',
      estimated_effort: '8h',
      deadline: '',
      status: 'todo',
    });
    setFormErrors({});
    setIsTaskModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData({
      project_id: task.project_id.toString(),
      title: task.title,
      description: task.description || '',
      assignee_id: task.assignee_id ? task.assignee_id.toString() : '',
      category: task.category,
      estimated_effort: task.estimated_effort,
      deadline: task.deadline || '',
      status: task.status,
    });
    setFormErrors({});
    setIsTaskModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.project_id) {
      setFormErrors({
        title: !formData.title ? 'Title is required.' : undefined,
        project_id: !formData.project_id ? 'Project is required.' : undefined,
      });
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        project_id: parseInt(formData.project_id, 10),
        assignee_id: formData.assignee_id ? parseInt(formData.assignee_id, 10) : null,
      };

      if (editingTask) {
        await api.patch(`/api/tasks/${editingTask.id}`, payload);
      } else {
        await api.post(`/api/projects/${formData.project_id}/tasks`, payload);
      }
      
      setIsTaskModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Task operation failed:', err);
      if (err.response && err.response.data && err.response.data.errors) {
        setFormErrors(err.response.data.errors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${id}`);
      fetchData();
    } catch (err) {
      console.error('Failed to delete task:', err);
      alert('Could not delete task.');
    }
  };

  // Filter tasks into columns
  const getTasksByStatus = (status: Task['status']) => {
    return tasks.filter(t => t.status === status);
  };

  const getCategoryStyle = (cat: string) => {
    const format = cat?.toLowerCase();
    if (format === 'backend') return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
    if (format === 'frontend') return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25';
    if (format === 'design') return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
  };

  const columns: { title: string; status: Task['status']; color: string }[] = [
    { title: 'To Do', status: 'todo', color: 'border-slate-800 bg-slate-900/10' },
    { title: 'In Progress', status: 'in_progress', color: 'border-amber-500/20 bg-amber-500/5' },
    { title: 'Review', status: 'review', color: 'border-blue-500/20 bg-blue-500/5' },
    { title: 'Done', status: 'done', color: 'border-emerald-500/20 bg-emerald-500/5' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-3">
            <CheckSquare className="w-8 h-8 text-purple-500" />
            Task Board
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Drag and drop cards to update statuses, assign members, and manage deliverables.
          </p>
        </div>

        {user?.role === 'admin' && (
          <button
            onClick={handleOpenAddModal}
            disabled={projects.length === 0}
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 px-4 rounded-xl shadow-lg active:scale-[0.98] transition-all cursor-pointer text-sm self-start sm:self-center disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Create Task
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-5 shadow-lg flex flex-col sm:flex-row gap-4">
        <div className="flex-1 space-y-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Project Filter
          </label>
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2 px-3 text-slate-300 text-sm outline-none transition-colors"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 space-y-1">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Assignee Filter
          </label>
          <select
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
            className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2 px-3 text-slate-300 text-sm outline-none transition-colors"
          >
            <option value="">All Assignees</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Kanban Grid */}
      {isLoading ? (
        <div className="h-[50vh] flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin mb-4" />
          <p className="text-xs font-semibold">Loading Kanban Board...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {columns.map((col) => {
            const colTasks = getTasksByStatus(col.status);
            return (
              <div
                key={col.status}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col.status)}
                className={`flex flex-col border border-dashed rounded-3xl p-4 min-h-[60vh] transition-colors ${col.color}`}
              >
                {/* Column Title */}
                <div className="flex justify-between items-center mb-4 px-2">
                  <h3 className="font-bold text-slate-300 text-sm">{col.title}</h3>
                  <span className="text-xs font-bold text-slate-500 bg-slate-950/50 border border-slate-850 px-2 py-0.5 rounded-lg">
                    {colTasks.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 space-y-3.5 overflow-y-auto">
                  {colTasks.length === 0 ? (
                    <div className="h-24 border border-dashed border-slate-850/60 rounded-2xl flex items-center justify-center text-slate-600 text-xs italic">
                      Empty column
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        className="bg-slate-900 border border-slate-800/80 hover:border-slate-700/80 rounded-2xl p-4 shadow-md transition-all active:scale-95 active:rotate-1 cursor-grab"
                      >
                        {/* Meta Category and Project Name */}
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide border ${getCategoryStyle(task.category)}`}>
                            {task.category}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold truncate max-w-[100px] flex items-center gap-1">
                            <Briefcase className="w-3 h-3 shrink-0" />
                            {task.project?.name}
                          </span>
                        </div>

                        {/* Title */}
                        <h4 className="font-bold text-slate-200 text-sm leading-snug">
                          {task.title}
                        </h4>

                        {/* Description */}
                        {task.description && (
                          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        {/* Assignee / Effort details */}
                        <div className="mt-4 pt-3.5 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                          <div className="flex items-center gap-1.5">
                            {task.assignee ? (
                              <div className="flex items-center gap-1">
                                <div className="w-5 h-5 rounded-md bg-purple-500/10 border border-purple-500/25 flex items-center justify-center text-[10px] text-purple-400 font-bold uppercase">
                                  {task.assignee.name.charAt(0)}
                                </div>
                                <span className="font-semibold text-slate-300 truncate max-w-[70px]">
                                  {task.assignee.name.split(' ')[0]}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-600 italic">Unassigned</span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {task.estimated_effort && (
                              <span className="font-mono text-slate-500 flex items-center gap-0.5">
                                <Clock className="w-3 h-3 text-slate-600" />
                                {task.estimated_effort}
                              </span>
                            )}
                            {user?.role === 'admin' && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleOpenEditModal(task)}
                                  className="p-1 rounded bg-slate-950 border border-slate-850 hover:border-purple-500/30 text-slate-500 hover:text-purple-400 transition-all cursor-pointer"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleDeleteTask(task.id)}
                                  className="p-1 rounded bg-slate-950 border border-slate-850 hover:border-red-500/30 text-slate-500 hover:text-red-400 transition-all cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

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
              {editingTask ? 'Modify Task' : 'Create Task'}
            </h3>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Project
                </label>
                <select
                  value={formData.project_id}
                  onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  required
                  disabled={!!editingTask}
                >
                  <option value="" disabled>Select project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {formErrors.project_id && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.project_id}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Task Title
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Design DB Migrations"
                  className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none transition-colors"
                  required
                />
                {formErrors.title && (
                  <p className="text-xs text-red-400 mt-1">{formErrors.title}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Task Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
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
                    value={formData.estimated_effort}
                    onChange={(e) => setFormData({ ...formData, estimated_effort: e.target.value })}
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
                    value={formData.assignee_id}
                    onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value })}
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
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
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
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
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
                  disabled={isSubmitting}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 rounded-xl text-sm transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
