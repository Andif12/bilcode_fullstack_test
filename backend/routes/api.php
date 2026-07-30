<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\TimeLogController;
use App\Http\Controllers\NotificationController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Public routes
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);

// Protected routes (Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::get('/members', [DashboardController::class, 'members']);

    // Admin-only route group
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('clients', ClientController::class);
        Route::apiResource('projects', ProjectController::class);
        
        // AI assisted task generation endpoint
        Route::post('/projects/{project}/tasks/generate', [ProjectController::class, 'generateTasks']);
        
        // Create manual task for a project
        Route::post('/projects/{project}/tasks', [TaskController::class, 'storeProjectTask']);
        
        // Update task assignment, details, deadline (Admin only)
        Route::patch('/tasks/{task}', [TaskController::class, 'update']);
        
        // Dashboard summary (Admin only)
        Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    });

    // Member & Admin route group (Common actions)
    Route::middleware('role:member,admin')->group(function () {
        // View tasks belonging to a specific project
        Route::get('/projects/{project}/tasks', [TaskController::class, 'indexProjectTasks']);
        
        // View and filter tasks
        Route::get('/tasks', [TaskController::class, 'index']);
        
        // View task details
        Route::get('/tasks/{task}', [TaskController::class, 'show']);
        
        // Update task status (Member/All)
        Route::patch('/tasks/{task}/status', [TaskController::class, 'updateStatus']);
        
        // Add progress / work log to a task
        Route::post('/tasks/{task}/time-logs', [TimeLogController::class, 'store']);
        
        // Notifications list and action
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
    });
});
