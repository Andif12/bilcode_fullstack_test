<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Client;
use App\Models\Project;
use App\Models\Task;
use App\Models\TimeLog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Users (Admins & Members)
        $admin1 = User::updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'Admin PM 1',
                'password' => Hash::make('password'),
                'role' => 'admin',
            ]
        );

        $admin2 = User::updateOrCreate(
            ['email' => 'admin2@example.com'],
            [
                'name' => 'Admin PM 2',
                'password' => Hash::make('password'),
                'role' => 'admin',
            ]
        );

        $dev = User::updateOrCreate(
            ['email' => 'dev@example.com'],
            [
                'name' => 'Developer John',
                'password' => Hash::make('password'),
                'role' => 'member',
            ]
        );

        $designer = User::updateOrCreate(
            ['email' => 'designer@example.com'],
            [
                'name' => 'Designer Alice',
                'password' => Hash::make('password'),
                'role' => 'member',
            ]
        );

        $frontend = User::updateOrCreate(
            ['email' => 'frontend@example.com'],
            [
                'name' => 'Frontend Frank',
                'password' => Hash::make('password'),
                'role' => 'member',
            ]
        );

        $backendUser = User::updateOrCreate(
            ['email' => 'backend@example.com'],
            [
                'name' => 'Backend Bob',
                'password' => Hash::make('password'),
                'role' => 'member',
            ]
        );

        // 2. Seed 5 Clients
        $clientAcme = Client::firstOrCreate(
            ['name' => 'Acme Corp'],
            ['contact' => 'john@acme.com', 'company' => 'Acme Corporation']
        );

        $clientStark = Client::firstOrCreate(
            ['name' => 'Stark Industries'],
            ['contact' => 'pepper@stark.com', 'company' => 'Stark Industries']
        );

        $clientWayne = Client::firstOrCreate(
            ['name' => 'Wayne Enterprises'],
            ['contact' => 'bruce@wayne.com', 'company' => 'Wayne Enterprises']
        );

        $clientGlobex = Client::firstOrCreate(
            ['name' => 'Globex Corporation'],
            ['contact' => 'hank@globex.com', 'company' => 'Globex Corporation']
        );

        $clientTyrell = Client::firstOrCreate(
            ['name' => 'Tyrell Corporation'],
            ['contact' => 'elden@tyrell.com', 'company' => 'Tyrell Corporation']
        );

        // 3. Seed 5 Projects
        $projectAlpha = Project::firstOrCreate(
            ['name' => 'Project Alpha'],
            [
                'client_id' => $clientAcme->id,
                'deadline' => Carbon::now()->addDays(30),
                'status' => 'active',
                'brief' => 'Acme e-commerce platform revamp brief. Need structured checkout and interactive search.'
            ]
        );

        $projectStark = Project::firstOrCreate(
            ['name' => 'Project Stark'],
            [
                'client_id' => $clientStark->id,
                'deadline' => Carbon::now()->addDays(60),
                'status' => 'active',
                'brief' => 'Stark IoT Dashboard for real-time monitoring of reactors.'
            ]
        );

        $projectGotham = Project::firstOrCreate(
            ['name' => 'Project Gotham'],
            [
                'client_id' => $clientWayne->id,
                'deadline' => Carbon::now()->addDays(90),
                'status' => 'pending',
                'brief' => 'Gotham security systems automation and camera recognition.'
            ]
        );

        $projectGlobex = Project::firstOrCreate(
            ['name' => 'Project Globex'],
            [
                'client_id' => $clientGlobex->id,
                'deadline' => Carbon::now()->addDays(45),
                'status' => 'active',
                'brief' => 'Globex weather control grid UI controls and backend core telemetry APIs.'
            ]
        );

        $projectTyrell = Project::firstOrCreate(
            ['name' => 'Project Tyrell'],
            [
                'client_id' => $clientTyrell->id,
                'deadline' => Carbon::now()->addDays(75),
                'status' => 'pending',
                'brief' => 'Tyrell replicant memory upload interface and database replication clusters.'
            ]
        );

        // 4. Seed Tasks (Minimum 4 per Project, distributed among members)
        
        // --- Project Alpha Tasks ---
        $t1 = Task::firstOrCreate(
            ['project_id' => $projectAlpha->id, 'title' => 'Design Database Schema'],
            [
                'description' => 'Create relational schema and migrations for tables.',
                'assignee_id' => $backendUser->id,
                'category' => 'backend',
                'estimated_effort' => '8h',
                'deadline' => Carbon::now()->addDays(5),
                'status' => 'done'
            ]
        );

        $t2 = Task::firstOrCreate(
            ['project_id' => $projectAlpha->id, 'title' => 'Create Mockups'],
            [
                'description' => 'Figma design files for cart and landing page.',
                'assignee_id' => $designer->id,
                'category' => 'design',
                'estimated_effort' => '12h',
                'deadline' => Carbon::now()->addDays(10),
                'status' => 'review'
            ]
        );

        $t3 = Task::firstOrCreate(
            ['project_id' => $projectAlpha->id, 'title' => 'Build Authentication API'],
            [
                'description' => 'Create Sanctum token endpoints and middleware.',
                'assignee_id' => $dev->id,
                'category' => 'backend',
                'estimated_effort' => '6h',
                'deadline' => Carbon::now()->addDays(8),
                'status' => 'in_progress'
            ]
        );

        $t4 = Task::firstOrCreate(
            ['project_id' => $projectAlpha->id, 'title' => 'Write Integration Tests'],
            [
                'description' => 'Verify core authentication and shopping cart logic.',
                'assignee_id' => $frontend->id,
                'category' => 'QA',
                'estimated_effort' => '4h',
                'deadline' => Carbon::now()->addDays(15),
                'status' => 'todo'
            ]
        );

        // --- Project Stark Tasks ---
        $t5 = Task::firstOrCreate(
            ['project_id' => $projectStark->id, 'title' => 'IoT Telemetry Frontend Integration'],
            [
                'description' => 'Connect UI charts with IoT backend telemetry API.',
                'assignee_id' => $frontend->id,
                'category' => 'frontend',
                'estimated_effort' => '16h',
                'deadline' => Carbon::now()->addDays(20),
                'status' => 'todo'
            ]
        );

        $t6 = Task::firstOrCreate(
            ['project_id' => $projectStark->id, 'title' => 'Design Stark Theme Guidelines'],
            [
                'description' => 'Build theme colors, layout guidelines, and components.',
                'assignee_id' => $designer->id,
                'category' => 'design',
                'estimated_effort' => '8h',
                'deadline' => Carbon::now()->addDays(12),
                'status' => 'in_progress'
            ]
        );

        $t7 = Task::firstOrCreate(
            ['project_id' => $projectStark->id, 'title' => 'Configure Reactor Stream Listeners'],
            [
                'description' => 'Develop real-time UDP stream processors.',
                'assignee_id' => $backendUser->id,
                'category' => 'backend',
                'estimated_effort' => '10h',
                'deadline' => Carbon::now()->addDays(10),
                'status' => 'done'
            ]
        );

        $t8 = Task::firstOrCreate(
            ['project_id' => $projectStark->id, 'title' => 'Load Test Reactor Sockets'],
            [
                'description' => 'Measure latency and data loss under 100k streams/sec.',
                'assignee_id' => $dev->id,
                'category' => 'QA',
                'estimated_effort' => '8h',
                'deadline' => Carbon::now()->addDays(18),
                'status' => 'todo'
            ]
        );

        // --- Project Gotham Tasks ---
        $t9 = Task::firstOrCreate(
            ['project_id' => $projectGotham->id, 'title' => 'Design Camera Overlay UI'],
            [
                'description' => 'Create grid UI layout for surveillance overlay.',
                'assignee_id' => $designer->id,
                'category' => 'design',
                'estimated_effort' => '14h',
                'deadline' => Carbon::now()->addDays(25),
                'status' => 'todo'
            ]
        );

        $t10 = Task::firstOrCreate(
            ['project_id' => $projectGotham->id, 'title' => 'Implement Camera Feed Endpoint'],
            [
                'description' => 'Expose WebRTC streams from local hubs.',
                'assignee_id' => $backendUser->id,
                'category' => 'backend',
                'estimated_effort' => '12h',
                'deadline' => Carbon::now()->addDays(15),
                'status' => 'todo'
            ]
        );

        $t11 = Task::firstOrCreate(
            ['project_id' => $projectGotham->id, 'title' => 'Surveillance Map Integration'],
            [
                'description' => 'Integrate Mapbox with dynamic pins for camera feeds.',
                'assignee_id' => $frontend->id,
                'category' => 'frontend',
                'estimated_effort' => '16h',
                'deadline' => Carbon::now()->addDays(30),
                'status' => 'todo'
            ]
        );

        $t12 = Task::firstOrCreate(
            ['project_id' => $projectGotham->id, 'title' => 'Security Audit and Encryption Check'],
            [
                'description' => 'Audit encryption standards for video transmission pipelines.',
                'assignee_id' => $dev->id,
                'category' => 'QA',
                'estimated_effort' => '8h',
                'deadline' => Carbon::now()->addDays(40),
                'status' => 'todo'
            ]
        );

        // --- Project Globex Tasks ---
        $t13 = Task::firstOrCreate(
            ['project_id' => $projectGlobex->id, 'title' => 'Weather Control Dashboard UI'],
            [
                'description' => 'Implement charts and graphs showing atmospheric patterns.',
                'assignee_id' => $frontend->id,
                'category' => 'frontend',
                'estimated_effort' => '18h',
                'deadline' => Carbon::now()->addDays(14),
                'status' => 'in_progress'
            ]
        );

        $t14 = Task::firstOrCreate(
            ['project_id' => $projectGlobex->id, 'title' => 'Pressure System Algorithms'],
            [
                'description' => 'Program system logic adjusting parameters based on temperature.',
                'assignee_id' => $backendUser->id,
                'category' => 'backend',
                'estimated_effort' => '24h',
                'deadline' => Carbon::now()->addDays(20),
                'status' => 'todo'
            ]
        );

        $t15 = Task::firstOrCreate(
            ['project_id' => $projectGlobex->id, 'title' => 'Atmospheric Vector Layouts'],
            [
                'description' => 'Figma vector assets representing current winds and pressure systems.',
                'assignee_id' => $designer->id,
                'category' => 'design',
                'estimated_effort' => '8h',
                'deadline' => Carbon::now()->addDays(7),
                'status' => 'done'
            ]
        );

        $t16 = Task::firstOrCreate(
            ['project_id' => $projectGlobex->id, 'title' => 'Validation Testing and Simulations'],
            [
                'description' => 'Verify pressure formulas inside simulation sandboxes.',
                'assignee_id' => $dev->id,
                'category' => 'QA',
                'estimated_effort' => '12h',
                'deadline' => Carbon::now()->addDays(22),
                'status' => 'todo'
            ]
        );

        // --- Project Tyrell Tasks ---
        $t17 = Task::firstOrCreate(
            ['project_id' => $projectTyrell->id, 'title' => 'Memory Mapper Layout Blueprint'],
            [
                'description' => 'Construct high-fidelity UI wireframes for mapping neurons.',
                'assignee_id' => $designer->id,
                'category' => 'design',
                'estimated_effort' => '16h',
                'deadline' => Carbon::now()->addDays(15),
                'status' => 'todo'
            ]
        );

        $t18 = Task::firstOrCreate(
            ['project_id' => $projectTyrell->id, 'title' => 'Upload Stream Telemetry API'],
            [
                'description' => 'Write memory package chunk upload routes and buffers.',
                'assignee_id' => $backendUser->id,
                'category' => 'backend',
                'estimated_effort' => '20h',
                'deadline' => Carbon::now()->addDays(35),
                'status' => 'todo'
            ]
        );

        $t19 = Task::firstOrCreate(
            ['project_id' => $projectTyrell->id, 'title' => 'Neuron Map Rendering Engine'],
            [
                'description' => 'Develop Canvas-based interactive web renderer for memory nodes.',
                'assignee_id' => $frontend->id,
                'category' => 'frontend',
                'estimated_effort' => '30h',
                'deadline' => Carbon::now()->addDays(40),
                'status' => 'todo'
            ]
        );

        $t20 = Task::firstOrCreate(
            ['project_id' => $projectTyrell->id, 'title' => 'Upload Stream Recovery Unit Test'],
            [
                'description' => 'Verify chunk uploads fail safely and recover stream coordinates.',
                'assignee_id' => $dev->id,
                'category' => 'QA',
                'estimated_effort' => '10h',
                'deadline' => Carbon::now()->addDays(25),
                'status' => 'todo'
            ]
        );

        // 5. Seed Time Logs
        TimeLog::firstOrCreate(
            ['task_id' => $t3->id, 'user_id' => $dev->id, 'hours_logged' => 3.5],
            [
                'notes' => 'Setup routes, controllers, and Sanctum dependencies.',
                'logged_at' => Carbon::now()->subDay()
            ]
        );

        TimeLog::firstOrCreate(
            ['task_id' => $t6->id, 'user_id' => $designer->id, 'hours_logged' => 4.0],
            [
                'notes' => 'Created layout guidelines, colors, typography mockup in Figma.',
                'logged_at' => Carbon::now()->subDays(2)
            ]
        );

        TimeLog::firstOrCreate(
            ['task_id' => $t13->id, 'user_id' => $frontend->id, 'hours_logged' => 6.5],
            [
                'notes' => 'Integrated atmospheric charts and map components.',
                'logged_at' => Carbon::now()->subDay()
            ]
        );
    }
}
