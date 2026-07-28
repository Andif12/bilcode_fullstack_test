'use client';

import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { Briefcase, AlertTriangle, Users, Loader2, ArrowRight, TrendingUp } from 'lucide-react';
import Link from 'next/link';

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

export default function DashboardPage() {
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
