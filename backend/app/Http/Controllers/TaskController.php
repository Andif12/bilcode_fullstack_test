<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Task;
use App\Models\Project;
use App\Models\Notification;
use App\Http\Resources\TaskResource;

class TaskController extends Controller
{
    /**
     * Display a listing of the resource with filters.
     */
    public function index(Request $request)
    {
        $query = Task::with(['project', 'assignee']);

        if ($request->filled('assignee_id')) {
            $query->where('assignee_id', $request->assignee_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->project_id);
        }

        $tasks = $query->paginate($request->get('per_page', 10));

        return TaskResource::collection($tasks);
    }

    /**
     * View all tasks for a specific project.
     */
    public function indexProjectTasks(Project $project)
    {
        $tasks = Task::with(['project', 'assignee'])
            ->where('project_id', $project->id)
            ->get();

        return TaskResource::collection($tasks);
    }

    /**
     * Create manual task for a project.
     */
    public function storeProjectTask(Request $request, Project $project)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'assignee_id' => 'nullable|exists:users,id',
            'category' => 'nullable|string|in:frontend,backend,design,QA',
            'estimated_effort' => 'nullable|string',
            'deadline' => 'nullable|date',
            'status' => 'nullable|string|in:todo,in_progress,review,done',
        ]);

        $validated['project_id'] = $project->id;
        $task = Task::create($validated);

        if ($task->assignee_id) {
            Notification::create([
                'user_id' => $task->assignee_id,
                'title' => 'New Task Assigned',
                'content' => "You have been assigned to the task: '{$task->title}' in project '{$project->name}'.",
                'is_read' => false,
            ]);
        }

        return new TaskResource($task->load(['project', 'assignee']));
    }

    /**
     * Display the specified resource.
     */
    public function show(Task $task)
    {
        $user = auth()->user();
        if ($user->role !== 'admin' && $task->assignee_id !== $user->id) {
            abort(403, 'Access denied. You are not authorized to view this task.');
        }

        return new TaskResource($task->load(['project', 'assignee', 'timeLogs']));
    }

    /**
     * Update task assignment / details (Admin only).
     */
    public function update(Request $request, Task $task)
    {
        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'assignee_id' => 'nullable|exists:users,id',
            'category' => 'nullable|string|in:frontend,backend,design,QA',
            'estimated_effort' => 'nullable|string',
            'deadline' => 'nullable|date',
            'status' => 'sometimes|required|string|in:todo,in_progress,review,done',
        ]);

        $oldAssigneeId = $task->assignee_id;
        $task->update($validated);

        if ($task->assignee_id && $task->assignee_id !== $oldAssigneeId) {
            Notification::create([
                'user_id' => $task->assignee_id,
                'title' => 'New Task Assigned',
                'content' => "You have been assigned to the task: '{$task->title}' in project '{$task->project->name}'.",
                'is_read' => false,
            ]);
        }

        return new TaskResource($task->load(['project', 'assignee']));
    }

    /**
     * Update task status (Member/All).
     */
    public function updateStatus(Request $request, Task $task)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:todo,in_progress,review,done',
        ]);

        $task->update([
            'status' => $validated['status']
        ]);

        return new TaskResource($task->load(['project', 'assignee']));
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Task $task)
    {
        $task->delete();

        return response()->json([
            'message' => 'Task deleted successfully.'
        ], 200);
    }
}
