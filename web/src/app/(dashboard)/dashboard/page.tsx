'use client';

import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { 
  Briefcase, 
  AlertTriangle, 
  Users, 
  Loader2, 
  ArrowRight, 
  TrendingUp, 
  CheckSquare, 
  Clock, 
  MessageSquare, 
  Activity, 
  CheckCircle2, 
  PlusCircle, 
  X 
} from 'lucide-react';
import Link from 'next/link';

// Types for Admin Dashboard
interface MemberWorkload {
  user_id: number;
  name: string;
  email: string;
  pending_tasks_count: number;
}

interface DashboardSummary {
  active_projects_count: number;
  overdue_tasks_count: number;
  workload_per_member: MemberWorkload[];
}

interface Project {
  id: number;
  name: string;
  status: string;
  deadline: string;
  brief: string;
  client?: {
    name: string;
    company: string;
  };
}

// Types for Member Dashboard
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
    id: number;
    name: string;
    deadline: string | null;
  };
}

interface MemberProject {
  id: number;
  name: string;
  deadline: string | null;
  taskCount: number;
}

export default function DashboardPage() {
  const { user } = useAuth();

  // Role routing
  if (user?.role === 'admin') {
    return <AdminDashboard />;
  } else {
    return <MemberDashboard />;
  }
}

// -------------------------------------------------------------
// MEMBER DASHBOARD
// -------------------------------------------------------------
function MemberDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Time logging modal states
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [activeLogTask, setActiveLogTask] = useState<Task | null>(null);
  const [hours, setHours] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmittingLog, setIsSubmittingLog] = useState(false);
  const [logSuccessMessage, setLogSuccessMessage] = useState<string | null>(null);

  const fetchMemberData = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      setError(null);

      // Fetch member tasks specifically using assignee_id parameter
      const response = await api.get('/api/tasks', {
        params: {
          assignee_id: user.id,
          per_page: 100, // Fetch up to 100 tasks assigned to them
        }
      });
      
      setTasks(response.data.data || []);
    } catch (err) {
      console.error('Failed to load member tasks:', err);
      setError('Could not retrieve your tasks details. Please make sure the backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMemberData();
  }, [user]);

  // Update status directly from list
  const handleUpdateStatus = async (taskId: number, newStatus: Task['status']) => {
    try {
      // Optimistically update status locally
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      
      await api.patch(`/api/tasks/${taskId}/status`, { status: newStatus });
    } catch (err) {
      console.error('Status sync error:', err);
      alert('Could not update status with the backend. Reloading...');
      fetchMemberData();
    }
  };

  // Open log hours modal
  const handleOpenLogModal = (task: Task) => {
    setActiveLogTask(task);
    setHours('');
    setNotes('');
    setLogSuccessMessage(null);
    setIsLogModalOpen(true);
  };

  // Submit hours log
  const handleLogHoursSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLogTask || !hours) return;

    setIsSubmittingLog(true);
    try {
      await api.post(`/api/tasks/${activeLogTask.id}/time-logs`, {
        hours_logged: parseFloat(hours),
        notes: notes || '',
      });

      setLogSuccessMessage('Time logged successfully!');
      setTimeout(() => {
        setIsLogModalOpen(false);
        setActiveLogTask(null);
      }, 1200);
    } catch (err: any) {
      console.error('Failed to log time:', err);
      alert(err.response?.data?.message || 'Error occurred while saving your log.');
    } finally {
      setIsSubmittingLog(false);
    }
  };

  // Compute workload statistics
  const todoTasks = tasks.filter(t => t.status === 'todo');
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
  const reviewTasks = tasks.filter(t => t.status === 'review');
  const completedTasks = tasks.filter(t => t.status === 'done');

  // Extract unique projects
  const uniqueProjectsMap: { [key: number]: MemberProject } = {};
  tasks.forEach(t => {
    if (t.project) {
      if (uniqueProjectsMap[t.project.id]) {
        uniqueProjectsMap[t.project.id].taskCount++;
      } else {
        uniqueProjectsMap[t.project.id] = {
          id: t.project.id,
          name: t.project.name,
          deadline: t.project.deadline,
          taskCount: 1,
        };
      }
    }
  });
  const contributingProjects = Object.values(uniqueProjectsMap);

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
        <p className="text-sm font-medium">Loading your schedule...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/20 text-red-400 max-w-2xl mx-auto mt-8">
        <h3 className="font-semibold text-lg mb-2">Error Loading Dashboard</h3>
        <p className="text-sm mb-4">{error}</p>
        <button onClick={fetchMemberData} className="px-4 py-2 bg-red-950/60 hover:bg-red-900/40 border border-red-500/30 rounded-xl text-xs font-semibold cursor-pointer">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-100">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Review your assigned tasks, update work stages, and log project development hours.
        </p>
      </div>

      {/* Stats Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center gap-4">
          <div className="p-3 rounded-xl bg-slate-950 text-slate-400 border border-slate-800">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">To Do</p>
            <h3 className="text-2xl font-bold text-slate-200 mt-0.5">{todoTasks.length}</h3>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Active Work</p>
            <h3 className="text-2xl font-bold text-amber-400 mt-0.5">{inProgressTasks.length}</h3>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center gap-4">
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">In Review</p>
            <h3 className="text-2xl font-bold text-blue-400 mt-0.5">{reviewTasks.length}</h3>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 shadow-lg flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Completed</p>
            <h3 className="text-2xl font-bold text-emerald-400 mt-0.5">{completedTasks.length}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Assigned Tasks table */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 shadow-xl lg:col-span-2 space-y-6">
          <div>
            <h3 className="font-bold text-lg text-slate-200">My Task Backlog</h3>
            <p className="text-xs text-slate-400 mt-0.5">Assigned work scheduled for execution.</p>
          </div>

          {tasks.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-850 rounded-2xl">
              <CheckSquare className="w-10 h-10 text-slate-700 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No tasks assigned to you yet.</p>
            </div>
          ) : (
            <div className="overflow-hidden border border-slate-800/80 rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/20 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      <th className="px-4 py-3.5">Task Description</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5 w-[22%]">Status</th>
                      <th className="px-4 py-3.5 text-right w-[15%]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-sm text-slate-350">
                    {tasks.map((task) => (
                      <tr key={task.id} className="hover:bg-slate-800/10 transition-colors">
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-200 text-xs">{task.title}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5 font-medium flex items-center gap-1">
                            <Briefcase className="w-3 h-3 text-slate-650" />
                            {task.project?.name || 'Unmapped'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide border ${getCategoryStyle(task.category)}`}>
                            {task.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={task.status}
                            onChange={(e) => handleUpdateStatus(task.id, e.target.value as any)}
                            className="bg-slate-950 border border-slate-800 focus:border-purple-500/50 rounded-lg p-1.5 text-xs text-slate-300 outline-none w-full"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="done">Completed</option>
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={() => handleOpenLogModal(task)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-400 hover:text-purple-300 border border-purple-500/20 hover:border-purple-500/40 bg-purple-500/5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            Log Hours
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Contributing Projects */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-6">
          <div>
            <h3 className="font-bold text-lg text-slate-200">My Active Projects</h3>
            <p className="text-xs text-slate-400 mt-0.5">Projects where you have assigned deliverables.</p>
          </div>

          <div className="space-y-4">
            {contributingProjects.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">Not assigned to any projects.</p>
            ) : (
              contributingProjects.map((project) => (
                <div key={project.id} className="p-4 bg-slate-950/40 border border-slate-800/60 rounded-2xl flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-sm text-slate-300 leading-snug">{project.name}</h4>
                    <p className="text-[10px] text-slate-500 mt-1 font-mono">
                      Deadline: {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'None'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-purple-400 bg-purple-500/5 border border-purple-500/10 px-2.5 py-1 rounded-xl">
                    {project.taskCount} tasks
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Log Hours Modal */}
      {isLogModalOpen && activeLogTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setIsLogModalOpen(false)}></div>
          <div className="relative w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10">
            <button
              onClick={() => setIsLogModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-850 hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-400" />
              Log Time
            </h3>
            
            <p className="text-xs text-slate-400 mb-4 font-medium leading-relaxed">
              Log development hours for: <span className="text-purple-300 font-semibold">{activeLogTask.title}</span>
            </p>

            {logSuccessMessage ? (
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {logSuccessMessage}
              </div>
            ) : (
              <form onSubmit={handleLogHoursSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Hours Worked
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="e.g. 2.5"
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Progress Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Briefly describe what you worked on..."
                    rows={3}
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-purple-500/50 rounded-xl py-2.5 px-4 text-slate-200 text-sm outline-none resize-none"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsLogModalOpen(false)}
                    className="flex-1 border border-slate-800 hover:bg-slate-950/40 text-slate-400 font-semibold py-2.5 rounded-xl text-xs transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingLog}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold py-2.5 rounded-xl text-xs transition-all active:scale-[0.98] disabled:opacity-50"
                  >
                    {isSubmittingLog ? 'Saving...' : 'Submit Log'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// ADMIN DASHBOARD
// -------------------------------------------------------------
function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        // Call dashboard summary endpoint
        const summaryRes = await api.get('/api/dashboard/summary');
        setSummary(summaryRes.data);

        // Fetch top 3 projects for the summary
        const projectsRes = await api.get('/api/projects?per_page=3');
        setRecentProjects(projectsRes.data.data || []);
      } catch (err: any) {
        console.error('Failed to load dashboard data:', err);
        setError('Could not retrieve dashboard metrics. Please make sure the backend server is running.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-4" />
        <p className="text-sm font-medium">Loading metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-950/20 border border-red-500/20 text-red-400 max-w-2xl mx-auto mt-8">
        <h3 className="font-semibold text-lg mb-2">Error Loading Dashboard</h3>
        <p className="text-sm mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="px-4 py-2 bg-red-950/60 hover:bg-red-900/40 border border-red-500/30 rounded-xl text-xs font-semibold transition-all cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-100">
          Dashboard Overview
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time metrics, workload distribution, and project summaries.
        </p>
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Active Projects Card */}
        <div className="group relative overflow-hidden bg-slate-900/60 backdrop-blur border border-slate-800/80 rounded-3xl p-6 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-bl-full pointer-events-none group-hover:bg-purple-500/10 transition-all"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Active Projects
              </p>
              <h3 className="text-4xl font-black text-slate-100 mt-2">
                {summary?.active_projects_count || 0}
              </h3>
            </div>
            <div className="p-3.5 rounded-2xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Briefcase className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-purple-400 font-semibold">
            <span>Manage active deadlines</span>
            <TrendingUp className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Overdue Tasks Card */}
        <div className="group relative overflow-hidden bg-slate-900/60 backdrop-blur border border-slate-800/80 rounded-3xl p-6 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-red-500/30">
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-bl-full pointer-events-none group-hover:bg-red-500/10 transition-all"></div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Overdue Tasks
              </p>
              <h3 className="text-4xl font-black text-red-400 mt-2">
                {summary?.overdue_tasks_count || 0}
              </h3>
            </div>
            <div className="p-3.5 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-red-400/80 font-semibold">
            <span>Requires immediate attention</span>
          </div>
        </div>

        {/* Quick Nav Card */}
        <div className="group relative overflow-hidden bg-gradient-to-br from-purple-950/20 to-indigo-950/15 border border-purple-500/10 rounded-3xl p-6 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/30">
          <div className="flex flex-col h-full justify-between">
            <div>
              <h4 className="font-bold text-slate-200 text-lg">AI Task Generator</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Analyze raw client briefs instantly. Draft, configure and map detailed task lists directly to developers.
              </p>
            </div>
            <Link 
              href="/projects" 
              className="mt-6 inline-flex items-center gap-2 self-start text-xs font-bold text-purple-400 hover:text-purple-300 transition-colors"
            >
              Go to Projects
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Workload Section */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-lg text-slate-200">Team Member Workload</h3>
            <span className="text-xs text-slate-500 font-medium">Pending tasks assigned</span>
          </div>

          <div className="space-y-5">
            {summary?.workload_per_member.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No member workloads to show.</p>
            ) : (
              summary?.workload_per_member.map((member) => {
                // Calculate workload percentages (capped at max 10 tasks as 100% for visual layout)
                const taskCount = member.pending_tasks_count;
                const percentage = Math.min((taskCount / 10) * 100, 100);
                
                return (
                  <div key={member.user_id} className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <div>
                        <span className="font-semibold text-slate-300">{member.name}</span>
                        <span className="text-xs text-slate-500 ml-2">({member.email})</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-bold ${
                        taskCount > 5 ? 'bg-red-500/10 text-red-400 border border-red-500/25' : 
                        taskCount > 2 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/25' :
                        'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                      }`}>
                        {taskCount} tasks
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800/60">
                      <div 
                        style={{ width: `${percentage}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          taskCount > 5 ? 'bg-gradient-to-r from-red-600 to-orange-500' :
                          taskCount > 2 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' :
                          'bg-gradient-to-r from-emerald-500 to-teal-400'
                        }`}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Projects List */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-lg text-slate-200">Active Project Briefs</h3>
              <Link href="/projects" className="text-xs font-bold text-purple-400 hover:underline">
                View All
              </Link>
            </div>

            <div className="space-y-4">
              {recentProjects.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">No recent projects created yet.</p>
              ) : (
                recentProjects.map((project) => (
                  <div 
                    key={project.id} 
                    className="p-4 bg-slate-950/40 border border-slate-800/60 rounded-2xl hover:border-slate-700/60 transition-all flex justify-between items-center"
                  >
                    <div className="overflow-hidden mr-4">
                      <h4 className="font-bold text-sm text-slate-300 truncate">
                        {project.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        Client: {project.client?.company || project.client?.name || 'N/A'}
                      </p>
                    </div>

                    <Link 
                      href={`/projects/${project.id}`}
                      className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/30 text-slate-400 hover:text-purple-400 transition-all cursor-pointer shrink-0"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
