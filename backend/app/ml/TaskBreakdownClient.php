<?php

namespace App\Ml;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Exception;

class TaskBreakdownClient
{
    /**
     * Generate suggested tasks from a project brief.
     *
     * @param string $brief
     * @return array
     */
    public static function generate(string $brief): array
    {
        $provider = env('LLM_PROVIDER', 'openai');
        $apiKey = env('LLM_API_KEY', 'change-me');
        $model = env('LLM_MODEL', 'gpt-4o-mini');
        $timeoutMs = (int) env('LLM_TIMEOUT_MS', 10000);
        $timeoutSeconds = $timeoutMs / 1000;

        // If API key is not configured, trigger fallback immediately
        if (empty($apiKey) || $apiKey === 'change-me') {
            Log::warning('LLM API key not configured. Using fallback task breakdown.');
            return self::getFallbackTasks($brief);
        }

        try {
            if ($provider === 'gemini') {
                return self::callGemini($brief, $apiKey, $model, $timeoutSeconds);
            } else {
                return self::callOpenAI($brief, $apiKey, $model, $timeoutSeconds);
            }
        } catch (Exception $e) {
            Log::error('LLM task breakdown failed: ' . $e->getMessage());
            return self::getFallbackTasks($brief);
        }
    }

    /**
     * Call OpenAI API.
     */
    protected static function callOpenAI(string $brief, string $apiKey, string $model, float $timeout): array
    {
        $prompt = self::getSystemPrompt() . "\n\nClient Brief:\n" . $brief;

        $response = Http::withHeaders([
            'Authorization' => 'Bearer ' . $apiKey,
            'Content-Type' => 'application/json',
        ])->timeout($timeout)->post('https://api.openai.com/v1/chat/completions', [
            'model' => $model,
            'messages' => [
                ['role' => 'user', 'content' => $prompt]
            ],
            'response_format' => ['type' => 'json_object'],
            'temperature' => 0.2,
        ]);

        if ($response->failed()) {
            throw new Exception('OpenAI API request failed: Status ' . $response->status() . ' - ' . $response->body());
        }

        $data = $response->json();
        $content = $data['choices'][0]['message']['content'] ?? '{}';
        
        return self::parseJsonResult($content);
    }

    /**
     * Call Gemini API.
     */
    protected static function callGemini(string $brief, string $apiKey, string $model, float $timeout): array
    {
        $prompt = self::getSystemPrompt() . "\n\nClient Brief:\n" . $brief;

        // Translate typical OpenAI model to Gemini default if needed
        if (str_contains($model, 'gpt')) {
            $model = 'gemini-1.5-flash';
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

        $response = Http::withHeaders([
            'Content-Type' => 'application/json',
        ])->timeout($timeout)->post($url, [
            'contents' => [
                [
                    'parts' => [
                        ['text' => $prompt]
                    ]
                ]
            ],
            'generationConfig' => [
                'responseMimeType' => 'application/json',
                'temperature' => 0.2,
            ]
        ]);

        if ($response->failed()) {
            throw new Exception('Gemini API request failed: Status ' . $response->status() . ' - ' . $response->body());
        }

        $data = $response->json();
        $content = $data['candidates'][0]['content']['parts'][0]['text'] ?? '{}';

        return self::parseJsonResult($content);
    }

    /**
     * Parse the JSON string from the LLM response.
     */
    protected static function parseJsonResult(string $jsonString): array
    {
        $parsed = json_decode($jsonString, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new Exception('Failed to parse JSON response from LLM.');
        }

        // Standardize structure: we expect an array of tasks.
        // If wrapped in { "tasks": [...] }, unwrap it.
        if (isset($parsed['tasks']) && is_array($parsed['tasks'])) {
            return $parsed['tasks'];
        }

        if (is_array($parsed)) {
            return $parsed;
        }

        return [];
    }

    /**
     * Get system prompt detailing formatting rules.
     */
    protected static function getSystemPrompt(): string
    {
        return "You are an expert Project Manager. Break down the given client project brief into a list of specific, actionable developer tasks. " .
               "Return ONLY a JSON array of objects. Do not include markdown wraps like ```json. " .
               "Each object in the array MUST contain exactly these keys:\n" .
               "- 'title': (string) Short title of the task\n" .
               "- 'category': (string) Must be one of: 'frontend', 'backend', 'design', or 'QA'\n" .
               "- 'estimated_effort': (string) Rough time estimate (e.g., '4h', '8h', '16h', '2d')\n" .
               "- 'description': (string) Brief task description\n\n" .
               "Example output format:\n" .
               "[\n" .
               "  {\n" .
               "    \"title\": \"Setup database tables\",\n" .
               "    \"category\": \"backend\",\n" .
               "    \"estimated_effort\": \"6h\",\n" .
               "    \"description\": \"Create migrations and seeders for core entities.\"\n" .
               "  }\n" .
               "]";
    }

    /**
     * Fallback task list when API is unavailable or fails.
     */
    protected static function getFallbackTasks(string $brief): array
    {
        // Simple heuristics based on keywords in the brief
        $tasks = [];
        $lowerBrief = strtolower($brief);

        $tasks[] = [
            'title' => 'Analyze Requirements and Brief',
            'category' => 'design',
            'estimated_effort' => '4h',
            'description' => 'Review the client project requirements and outline specifications.',
        ];

        if (str_contains($lowerBrief, 'design') || str_contains($lowerBrief, 'mock') || str_contains($lowerBrief, 'figma') || str_contains($lowerBrief, 'ui') || str_contains($lowerBrief, 'ux')) {
            $tasks[] = [
                'title' => 'Design User Interface Screens',
                'category' => 'design',
                'estimated_effort' => '12h',
                'description' => 'Create Figma wireframes and design system according to brief.',
            ];
        }

        if (str_contains($lowerBrief, 'database') || str_contains($lowerBrief, 'api') || str_contains($lowerBrief, 'backend') || str_contains($lowerBrief, 'auth') || str_contains($lowerBrief, 'user')) {
            $tasks[] = [
                'title' => 'Configure Database and API endpoints',
                'category' => 'backend',
                'estimated_effort' => '8h',
                'description' => 'Create tables, migrations, models, and write REST controller routes.',
            ];
        }

        if (str_contains($lowerBrief, 'frontend') || str_contains($lowerBrief, 'web') || str_contains($lowerBrief, 'dashboard') || str_contains($lowerBrief, 'integration')) {
            $tasks[] = [
                'title' => 'Implement Frontend Components and Views',
                'category' => 'frontend',
                'estimated_effort' => '16h',
                'description' => 'Build React/Next.js UI views and integrate with backend APIs.',
            ];
        }

        if (str_contains($lowerBrief, 'test') || str_contains($lowerBrief, 'qa') || str_contains($lowerBrief, 'validation')) {
            $tasks[] = [
                'title' => 'Quality Assurance and Testing',
                'category' => 'QA',
                'estimated_effort' => '8h',
                'description' => 'Write automated tests and verify user acceptance criteria.',
            ];
        }

        // Generic fallback task if no keywords matched
        if (count($tasks) <= 1) {
            $tasks[] = [
                'title' => 'Backend API Development',
                'category' => 'backend',
                'estimated_effort' => '8h',
                'description' => 'Develop core API routes, logic, and validation schema.',
            ];
            $tasks[] = [
                'title' => 'Frontend UI Construction',
                'category' => 'frontend',
                'estimated_effort' => '12h',
                'description' => 'Implement layouts and connect logic with the backend services.',
            ];
            $tasks[] = [
                'title' => 'Pre-release QA Testing',
                'category' => 'QA',
                'estimated_effort' => '6h',
                'description' => 'Run validation testing and perform manual user flow checks.',
            ];
        }

        return $tasks;
    }
}
