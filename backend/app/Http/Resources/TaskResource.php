<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'project' => new ProjectResource($this->whenLoaded('project')),
            'title' => $this->title,
            'description' => $this->description,
            'assignee_id' => $this->assignee_id,
            'assignee' => $this->assignee ? [
                'id' => $this->assignee->id,
                'name' => $this->assignee->name,
                'email' => $this->assignee->email,
                'role' => $this->assignee->role,
            ] : null,
            'category' => $this->category,
            'estimated_effort' => $this->estimated_effort,
            'deadline' => $this->deadline?->toDateString(),
            'status' => $this->status,
            'time_logs' => $this->timeLogs ? $this->timeLogs->map(function ($log) {
                return [
                    'id' => $log->id,
                    'hours_logged' => $log->hours_logged,
                    'notes' => $log->notes,
                    'logged_at' => $log->logged_at?->toDateString() ?? $log->created_at?->toDateString(),
                ];
            }) : [],
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
