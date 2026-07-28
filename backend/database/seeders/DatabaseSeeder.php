<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

use App\Models\Client;
use App\Models\Project;
use App\Models\Task;
use App\Models\TimeLog;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Users (Admin & Members)
        $admin = User::create([
            'name' => 'Admin PM',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role' => 'admin',
        ]);

        $dev = User::create([
            'name' => 'Developer John',
            'email' => 'dev@example.com',
            'password' => Hash::make('password'),
            'role' => 'member',
        ]);

        $designer = User::create([
            'name' => 'Designer Alice',
            'email' => 'designer@example.com',
            'password' => Hash::make('password'),
            'role' => 'member',
        ]);

        // 2. Seed Clients
        $clientAcme = Client::create([
            'name' => 'Acme Corp',
            'contact' => 'john@acme.com',
            'company' => 'Acme Corporation',
        ]);

        $clientStark = Client::create([
            'name' => 'Stark Industries',
            'contact' => 'pepper@stark.com',
            'company' => 'Stark Industries',
        ]);

        $clientWayne = Client::create([
            'name' => 'Wayne Enterprises',
            'contact' => 'bruce@wayne.com',
            'company' => 'Wayne Enterprises',
        ]);

        // 3. Seed Projects
        $projectAlpha = Project::create([
            'client_id' => $clientAcme->id,
            'name' => 'Project Alpha',
            'deadline' => Carbon::now()->addDays(30),
            'status' => 'active',
            'brief' => 'Acme e-commerce platform revamp brief. Need structured checkout, and interactive search.',
        ]);

        $projectStark = Project::create([
            'client_id' => $clientStark->id,
            'name' => 'Project Stark',
            'deadline' => Carbon::now()->addDays(60),
            'status' => 'active',
            'brief' => 'Stark IoT Dashboard for real-time monitoring of reactors.',
        ]);

        $projectGotham = Project::create([
            'client_id' => $clientWayne->id,
            'name' => 'Project Gotham',
            'deadline' => Carbon::now()->addDays(90),
            'status' => 'pending',
            'brief' => 'Gotham security systems automation and camera recognition.',
        ]);

        // 4. Seed Tasks
        // Project Alpha tasks
        $task1 = Task::create([
            'project_id' => $projectAlpha->id,
            'title' => 'Design Database Schema',
            'description' => 'Create relational schema and migrations for tables.',
            'assignee_id' => $dev->id,
            'category' => 'backend',
            'estimated_effort' => '8h',
            'deadline' => Carbon::now()->addDays(5),
            'status' => 'done',
        ]);

        $task2 = Task::create([
            'project_id' => $projectAlpha->id,
            'title' => 'Create Mockups',
            'description' => 'Figma design files for cart and landing page.',
            'assignee_id' => $designer->id,
            'category' => 'design',
            'estimated_effort' => '12h',
            'deadline' => Carbon::now()->addDays(10),
            'status' => 'review',
        ]);

        $task3 = Task::create([
            'project_id' => $projectAlpha->id,
            'title' => 'Build Authentication API',
            'description' => 'Create Sanctum token endpoints and middleware.',
            'assignee_id' => $dev->id,
            'category' => 'backend',
            'estimated_effort' => '6h',
            'deadline' => Carbon::now()->addDays(8),
            'status' => 'in_progress',
        ]);

        $task4 = Task::create([
            'project_id' => $projectAlpha->id,
            'title' => 'Write API Documentation',
            'description' => 'Document routes and structures in Swagger/Postman.',
            'assignee_id' => $dev->id,
            'category' => 'QA',
            'estimated_effort' => '4h',
            'deadline' => Carbon::now()->addDays(15),
            'status' => 'todo',
        ]);

        // Project Stark tasks
        $task5 = Task::create([
            'project_id' => $projectStark->id,
            'title' => 'Frontend Dashboard Integration',
            'description' => 'Connect UI charts with IoT backend telemetry API.',
            'assignee_id' => $dev->id,
            'category' => 'frontend',
            'estimated_effort' => '16h',
            'deadline' => Carbon::now()->addDays(20),
            'status' => 'todo',
        ]);

        $task6 = Task::create([
            'project_id' => $projectStark->id,
            'title' => 'Design System Implementation',
            'description' => 'Build theme colors, layout guidelines, and components.',
            'assignee_id' => $designer->id,
            'category' => 'design',
            'estimated_effort' => '8h',
            'deadline' => Carbon::now()->addDays(12),
            'status' => 'in_progress',
        ]);

        // 5. Seed Time Logs
        TimeLog::create([
            'task_id' => $task3->id,
            'user_id' => $dev->id,
            'hours_logged' => 3.5,
            'notes' => 'Setup routes, controllers, and Sanctum dependencies.',
            'logged_at' => Carbon::now()->subDay(),
        ]);

        TimeLog::create([
            'task_id' => $task6->id,
            'user_id' => $designer->id,
            'hours_logged' => 4.0,
            'notes' => 'Created layout guidelines, colors, typography mockup in Figma.',
            'logged_at' => Carbon::now()->subDays(2),
        ]);
    }
}
