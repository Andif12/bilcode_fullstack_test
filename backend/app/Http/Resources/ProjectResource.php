<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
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
            'client_id' => $this->client_id,
            'client' => new ClientResource($this->whenLoaded('client')),
            'name' => $this->name,
            'deadline' => $this->deadline?->toDateString(),
            'status' => $this->status,
            'brief' => $this->brief,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
