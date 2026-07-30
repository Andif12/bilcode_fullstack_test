<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Notification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Carbon\Carbon;
use Tests\TestCase;

class BackendEndpointsTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $member;
    protected Client $client;
    protected Project $project;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create();
        $this->member = User::factory()->create(); // member role by default
        $this->client = Client::factory()->create();
        $this->project = Project::factory()->create([
            'client_id' => $this->client->id,
            'brief' => 'Build a backend API with testing.',
            'status' => 'active'
        ]);
    }

    // --- Project Endpoint Tests ---

    public function test_admin_can_crud_projects(): void
    {
        // 1. Create Project
        $postData = [
            'client_id' => $this->client->id,
            'name' => 'New Project',
            'deadline' => Carbon::now()->addDays(15)->toDateString(),
            'status' => 'pending',
            'brief' => 'Test project brief'
        ];

        $response = $this->actingAs($this->admin)
            ->postJson('/api/projects', $postData)
            ->assertStatus(201)
            ->assertJsonFragment(['name' => 'New Project']);

        $projectId = $response->json('data.id');

        // 2. Read Project
        $this->actingAs($this->admin)
            ->getJson('/api/projects/' . $projectId)
            ->assertStatus(200)
            ->assertJsonFragment(['name' => 'New Project']);

        // 3. Update Project
        $this->actingAs($this->admin)
            ->putJson('/api/projects/' . $projectId, ['name' => 'Updated Project', 'status' => 'active'])
            ->assertStatus(200)
            ->assertJsonFragment(['name' => 'Updated Project', 'status' => 'active']);

        // 4. Delete Project
        $this->actingAs($this->admin)
            ->deleteJson('/api/projects/' . $projectId)
            ->assertStatus(200);

        $this->assertDatabaseMissing('projects', ['id' => $projectId]);
    }

    public function test_member_cannot_crud_projects(): void
    {
        $this->actingAs($this->member)
            ->postJson('/api/projects', ['name' => 'Unauthorized Project'])
            ->assertStatus(403);
    }

    // --- Task Endpoint Tests ---

    public function test_admin_can_create_and_assign_task_to_member(): void
    {
        $taskData = [
            'title' => 'Implement Auth Endpoint',
            'description' => 'Write Sanctum auth routes',
            'assignee_id' => $this->member->id,
            'category' => 'backend',
            'estimated_effort' => '8h',
            'deadline' => Carbon::now()->addDays(5)->toDateString(),
            'status' => 'todo'
        ];

        $this->actingAs($this->admin)
            ->postJson("/api/projects/{$this->project->id}/tasks", $taskData)
            ->assertStatus(201)
            ->assertJsonFragment(['title' => 'Implement Auth Endpoint'])
            ->assertJsonFragment(['assignee_id' => $this->member->id]);
    }

    public function test_member_can_update_task_status(): void
    {
        $task = Task::factory()->create([
            'project_id' => $this->project->id,
            'title' => 'Figma Wireframes',
            'assignee_id' => $this->member->id,
            'status' => 'todo'
        ]);

        $this->actingAs($this->member)
            ->patchJson("/api/tasks/{$task->id}/status", ['status' => 'in_progress'])
            ->assertStatus(200)
            ->assertJsonFragment(['status' => 'in_progress']);

        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'status' => 'in_progress'
        ]);
    }

    // --- Time Logging Tests ---

    public function test_member_can_log_time_on_task(): void
    {
        $task = Task::factory()->create([
            'project_id' => $this->project->id,
            'title' => 'Write Feature Tests'
        ]);

        $logData = [
            'hours_logged' => 3.5,
            'notes' => 'Setup boilerplate tests and route assertions.',
            'logged_at' => Carbon::now()->toDateString()
        ];

        $this->actingAs($this->member)
            ->postJson("/api/tasks/{$task->id}/time-logs", $logData)
            ->assertStatus(201)
            ->assertJsonFragment(['notes' => 'Setup boilerplate tests and route assertions.']);

        $this->assertDatabaseHas('time_logs', [
            'task_id' => $task->id,
            'user_id' => $this->member->id,
            'hours_logged' => 3.5
        ]);
    }

    // --- AI Task Breakdown Tests ---

    public function test_generate_tasks_ai_breakdown_fallback(): void
    {
        // Even without API keys, it should fall back cleanly
        $this->actingAs($this->admin)
            ->postJson("/api/projects/{$this->project->id}/tasks/generate")
            ->assertStatus(200)
            ->assertJsonStructure(['tasks']);
    }

    // --- Dashboard Summary Tests ---

    public function test_admin_can_access_dashboard_summary(): void
    {
        // Create an active project
        Project::factory()->create(['status' => 'active']);

        // Create an overdue task
        Task::factory()->create([
            'project_id' => $this->project->id,
            'status' => 'todo',
            'deadline' => Carbon::yesterday()
        ]);

        // Create member user with workload
        $memberWithWork = User::factory()->create();
        Task::factory()->create([
            'project_id' => $this->project->id,
            'assignee_id' => $memberWithWork->id,
            'status' => 'in_progress'
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson('/api/dashboard/summary')
            ->assertStatus(200)
            ->assertJsonStructure([
                'active_projects_count',
                'overdue_tasks_count',
                'workload_per_member'
            ]);

        $this->assertGreaterThanOrEqual(1, $response->json('active_projects_count'));
        $this->assertGreaterThanOrEqual(1, $response->json('overdue_tasks_count'));
    }

    public function test_member_cannot_access_dashboard_summary(): void
    {
        $this->actingAs($this->member)
            ->getJson('/api/dashboard/summary')
            ->assertStatus(403);
    }

    public function test_admin_can_view_any_task(): void
    {
        $otherMember = User::factory()->create();
        $task = Task::factory()->create([
            'project_id' => $this->project->id,
            'assignee_id' => $otherMember->id
        ]);

        $this->actingAs($this->admin)
            ->getJson("/api/tasks/{$task->id}")
            ->assertStatus(200)
            ->assertJsonFragment(['id' => $task->id]);
    }

    public function test_member_can_view_own_task(): void
    {
        $task = Task::factory()->create([
            'project_id' => $this->project->id,
            'assignee_id' => $this->member->id
        ]);

        $this->actingAs($this->member)
            ->getJson("/api/tasks/{$task->id}")
            ->assertStatus(200)
            ->assertJsonFragment(['id' => $task->id]);
    }

    public function test_member_cannot_view_others_task(): void
    {
        $otherMember = User::factory()->create();
        $task = Task::factory()->create([
            'project_id' => $this->project->id,
            'assignee_id' => $otherMember->id
        ]);

        $this->actingAs($this->member)
            ->getJson("/api/tasks/{$task->id}")
            ->assertStatus(403);
    }

    public function test_user_can_get_notifications(): void
    {
        Notification::create([
            'user_id' => $this->member->id,
            'title' => 'Test Notification',
            'content' => 'Notification content detail',
            'is_read' => false
        ]);

        $this->actingAs($this->member)
            ->getJson('/api/notifications')
            ->assertStatus(200)
            ->assertJsonCount(1)
            ->assertJsonFragment(['title' => 'Test Notification']);
    }

    public function test_user_can_mark_notification_as_read(): void
    {
        $notification = Notification::create([
            'user_id' => $this->member->id,
            'title' => 'Test Notification',
            'content' => 'Notification content detail',
            'is_read' => false
        ]);

        $this->actingAs($this->member)
            ->postJson("/api/notifications/{$notification->id}/read")
            ->assertStatus(200);

        $this->assertDatabaseHas('notifications', [
            'id' => $notification->id,
            'is_read' => true
        ]);
    }

    public function test_user_cannot_mark_others_notification_as_read(): void
    {
        $otherUser = User::factory()->create();
        $notification = Notification::create([
            'user_id' => $otherUser->id,
            'title' => 'Test Notification',
            'content' => 'Notification content detail',
            'is_read' => false
        ]);

        $this->actingAs($this->member)
            ->postJson("/api/notifications/{$notification->id}/read")
            ->assertStatus(403);
    }
}
