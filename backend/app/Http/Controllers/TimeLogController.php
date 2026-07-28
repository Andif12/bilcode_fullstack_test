<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Task;
use App\Models\TimeLog;

class TimeLogController extends Controller
{
    /**
     * Store a newly created time log in storage.
     */
    public function store(Request $request, Task $task)
    {
        $validated = $request->validate([
            'hours_logged' => 'required|numeric|min:0.1',
            'notes' => 'nullable|string',
            'logged_at' => 'nullable|date',
        ]);

        $log = TimeLog::create([
            'task_id' => $task->id,
            'user_id' => $request->user()->id,
            'hours_logged' => $validated['hours_logged'],
            'notes' => $validated['notes'] ?? null,
            'logged_at' => $validated['logged_at'] ?? now(),
        ]);

        return response()->json([
            'message' => 'Time logged successfully.',
            'log' => $log
        ], 201);
    }
}
