<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $member;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create();
        $this->member = User::factory()->create(); // default role is member
    }

    public function test_guests_cannot_access_clients_api(): void
    {
        $this->getJson('/api/clients')->assertStatus(401);
        $this->postJson('/api/clients', [])->assertStatus(401);
    }

    public function test_members_cannot_access_clients_api(): void
    {
        $this->actingAs($this->member)
            ->getJson('/api/clients')
            ->assertStatus(403);

        $this->actingAs($this->member)
            ->postJson('/api/clients', ['name' => 'Acme Corp'])
            ->assertStatus(403);
    }

    public function test_admin_can_list_clients_with_pagination_and_filtering(): void
    {
        Client::factory()->create(['name' => 'Acme Corp', 'company' => 'Acme Co']);
        Client::factory()->create(['name' => 'Stark Inc', 'company' => 'Stark Industries']);

        // List
        $response = $this->actingAs($this->admin)
            ->getJson('/api/clients')
            ->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'contact', 'company', 'created_at', 'updated_at']
                ],
                'links',
                'meta'
            ]);

        $this->assertCount(2, $response->json('data'));

        // Filter by name
        $responseFiltered = $this->actingAs($this->admin)
            ->getJson('/api/clients?name=Acme')
            ->assertStatus(200);
        
        $this->assertCount(1, $responseFiltered->json('data'));
        $this->assertEquals('Acme Corp', $responseFiltered->json('data.0.name'));
    }

    public function test_admin_can_create_client(): void
    {
        $data = [
            'name' => 'Wayne Ent',
            'contact' => 'bruce@wayne.com',
            'company' => 'Wayne Enterprises'
        ];

        $this->actingAs($this->admin)
            ->postJson('/api/clients', $data)
            ->assertStatus(201)
            ->assertJsonFragment(['name' => 'Wayne Ent']);

        $this->assertDatabaseHas('clients', [
            'name' => 'Wayne Ent',
            'contact' => 'bruce@wayne.com'
        ]);
    }

    public function test_admin_cannot_create_client_with_invalid_data(): void
    {
        $this->actingAs($this->admin)
            ->postJson('/api/clients', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
    }

    public function test_admin_can_show_client(): void
    {
        $client = Client::factory()->create();

        $this->actingAs($this->admin)
            ->getJson('/api/clients/' . $client->id)
            ->assertStatus(200)
            ->assertJsonFragment(['name' => $client->name]);
    }

    public function test_admin_can_update_client(): void
    {
        $client = Client::factory()->create(['name' => 'Old Name']);

        $this->actingAs($this->admin)
            ->putJson('/api/clients/' . $client->id, ['name' => 'New Name'])
            ->assertStatus(200)
            ->assertJsonFragment(['name' => 'New Name']);

        $this->assertDatabaseHas('clients', [
            'id' => $client->id,
            'name' => 'New Name'
        ]);
    }

    public function test_admin_can_delete_client(): void
    {
        $client = Client::factory()->create();

        $this->actingAs($this->admin)
            ->deleteJson('/api/clients/' . $client->id)
            ->assertStatus(200);

        $this->assertDatabaseMissing('clients', [
            'id' => $client->id
        ]);
    }
}
