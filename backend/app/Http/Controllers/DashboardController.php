<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;

class DashboardController extends Controller
{
    /**
     * Get summary statistics for the admin dashboard.
     */
    public function summary()
    {
        $activeProjectsCount = Project::where('status', 'active')->count();

        $overdueTasksCount = Task::where('status', '!=', 'done')
            ->whereNotNull('deadline')
            ->where('deadline', '<', Carbon::today())
            ->count();

        $members = User::where('role', 'member')
            ->withCount(['tasks' => function ($query) {
                $query->whereIn('status', ['todo', 'in_progress', 'review']);
            }])
            ->get();

        $workload = $members->map(function ($member) {
            return [
                'user_id' => $member->id,
                'name' => $member->name,
                'email' => $member->email,
                'pending_tasks_count' => $member->tasks_count,
            ];
        });

        return response()->json([
            'active_projects_count' => $activeProjectsCount,
            'overdue_tasks_count' => $overdueTasksCount,
            'workload_per_member' => $workload,
        ], 200);
    }

    /**
     * Get list of all member users (developers/designers).
     */
    public function members()
    {
        $members = User::where('role', 'member')->get(['id', 'name', 'email', 'role']);
        return response()->json($members, 200);
    }
}
