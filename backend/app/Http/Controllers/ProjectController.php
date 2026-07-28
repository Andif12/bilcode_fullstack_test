<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Project;
use App\Http\Resources\ProjectResource;
use App\Ml\TaskBreakdownClient;

class ProjectController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Project::with('client');

        if ($request->filled('client_id')) {
            $query->where('client_id', $request->client_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $projects = $query->paginate($request->get('per_page', 10));

        return ProjectResource::collection($projects);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'client_id' => 'required|exists:clients,id',
            'name' => 'required|string|max:255',
            'deadline' => 'nullable|date',
            'status' => 'nullable|string|in:pending,active,completed',
            'brief' => 'nullable|string',
        ]);

        $project = Project::create($validated);

        return new ProjectResource($project->load('client'));
    }

    /**
     * Display the specified resource.
     */
    public function show(Project $project)
    {
        return new ProjectResource($project->load('client'));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Project $project)
    {
        $validated = $request->validate([
            'client_id' => 'sometimes|required|exists:clients,id',
            'name' => 'sometimes|required|string|max:255',
            'deadline' => 'nullable|date',
            'status' => 'sometimes|required|string|in:pending,active,completed',
            'brief' => 'nullable|string',
        ]);

        $project->update($validated);

        return new ProjectResource($project->load('client'));
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Project $project)
    {
        $project->delete();

        return response()->json([
            'message' => 'Project deleted successfully.'
        ], 200);
    }

    /**
     * Suggest tasks from project brief (AI breakdown)
     */
    public function generateTasks(Project $project)
    {
        if (empty($project->brief)) {
            return response()->json([
                'message' => 'Project brief is empty. Cannot generate tasks.'
            ], 400);
        }

        $tasks = TaskBreakdownClient::generate($project->brief);

        return response()->json([
            'tasks' => $tasks
        ], 200);
    }
}
