<?php

namespace Database\Factories;

use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'project_id' => \App\Models\Project::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'assignee_id' => null,
            'category' => fake()->randomElement(['frontend', 'backend', 'design', 'QA']),
            'estimated_effort' => fake()->randomElement(['4h', '8h', '12h', '16h', '2d']),
            'deadline' => fake()->dateTimeBetween('+1 day', '+1 month'),
            'status' => fake()->randomElement(['todo', 'in_progress', 'review', 'done']),
        ];
    }
}
