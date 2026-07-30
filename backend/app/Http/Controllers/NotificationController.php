<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * List notifications for the authenticated user, automatically checking for H-1 deadlines.
     */
    public function index()
    {
        $user = auth()->user();

        // Dynamically check for H-1 (due tomorrow) tasks assigned to this user
        $tomorrow = Carbon::tomorrow()->toDateString();
        $dueTomorrowTasks = Task::where('assignee_id', $user->id)
            ->where('deadline', $tomorrow)
            ->where('status', '!=', 'done')
            ->get();

        foreach ($dueTomorrowTasks as $task) {
            // Check if notification already exists
            $exists = Notification::where('user_id', $user->id)
                ->where('title', 'like', 'Deadline H-1%')
                ->where('content', 'like', "%{$task->title}%")
                ->exists();

            if (!$exists) {
                Notification::create([
                    'user_id' => $user->id,
                    'title' => 'Deadline H-1 Warning',
                    'content' => "Task '{$task->title}' is due tomorrow ({$task->deadline}). Please review your progress.",
                    'is_read' => false,
                ]);
            }
        }

        $notifications = Notification::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($notifications);
    }

    /**
     * Mark a specific notification as read.
     */
    public function markAsRead(Notification $notification)
    {
        if ($notification->user_id !== auth()->id()) {
            abort(403, 'Unauthorized.');
        }

        $notification->update(['is_read' => true]);

        return response()->json(['message' => 'Notification marked as read.']);
    }
}
