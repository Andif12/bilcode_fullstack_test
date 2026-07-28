<?php

namespace Tests\Feature;

use App\Ml\TaskBreakdownClient;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TaskBreakdownClientTest extends TestCase
{
    protected string $originalProvider;
    protected string $originalApiKey;
    protected string $originalModel;

    protected function setUp(): void
    {
        parent::setUp();

        // Save original env values
        $this->originalProvider = env('LLM_PROVIDER') ?: 'openai';
        $this->originalApiKey = env('LLM_API_KEY') ?: 'change-me';
        $this->originalModel = env('LLM_MODEL') ?: 'gpt-4o-mini';

        // Setup test env variables via putenv, $_ENV, and $_SERVER
        putenv('LLM_PROVIDER=gemini');
        putenv('LLM_API_KEY=mock-api-key');
        putenv('LLM_MODEL=gemini-1.5-flash');

        $_ENV['LLM_PROVIDER'] = 'gemini';
        $_ENV['LLM_API_KEY'] = 'mock-api-key';
        $_ENV['LLM_MODEL'] = 'gemini-1.5-flash';

        $_SERVER['LLM_PROVIDER'] = 'gemini';
        $_SERVER['LLM_API_KEY'] = 'mock-api-key';
        $_SERVER['LLM_MODEL'] = 'gemini-1.5-flash';
    }

    protected function tearDown(): void
    {
        // Restore original env values
        putenv("LLM_PROVIDER={$this->originalProvider}");
        putenv("LLM_API_KEY={$this->originalApiKey}");
        putenv("LLM_MODEL={$this->originalModel}");

        $_ENV['LLM_PROVIDER'] = $this->originalProvider;
        $_ENV['LLM_API_KEY'] = $this->originalApiKey;
        $_ENV['LLM_MODEL'] = $this->originalModel;

        $_SERVER['LLM_PROVIDER'] = $this->originalProvider;
        $_SERVER['LLM_API_KEY'] = $this->originalApiKey;
        $_SERVER['LLM_MODEL'] = $this->originalModel;

        parent::tearDown();
    }

    public function test_gemini_integration_success(): void
    {
        $mockTasks = [
            [
                'title' => 'Mock Gemini Task 1',
                'category' => 'frontend',
                'estimated_effort' => '4h',
                'description' => 'Gemini successfully generated this task.'
            ]
        ];

        // Fake the Gemini API request
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                [
                                    'text' => json_encode($mockTasks)
                                ]
                            ]
                        ]
                    ]
                ]
            ], 200)
        ]);

        $tasks = TaskBreakdownClient::generate('Develop landing page.');

        $this->assertCount(1, $tasks);
        $this->assertEquals('Mock Gemini Task 1', $tasks[0]['title']);
        $this->assertEquals('frontend', $tasks[0]['category']);

        // Assert that the correct URL was called
        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'generativelanguage.googleapis.com') &&
                   str_contains($request->url(), 'key=mock-api-key') &&
                   $request->method() === 'POST';
        });
    }

    public function test_gemini_integration_timeout_falls_back_gracefully(): void
    {
        // Fake a timeout/connection exception
        Http::fake([
            'generativelanguage.googleapis.com/*' => function () {
                throw new \Illuminate\Http\Client\ConnectionException('Connection timed out after 10000ms');
            }
        ]);

        $tasks = TaskBreakdownClient::generate('Develop database and landing page.');

        // Should fall back and return fallback tasks (more than 1 task)
        $this->assertNotEmpty($tasks);
        // Fallback tasks should include generic designs/development/database categories based on the brief keywords
        $categories = collect($tasks)->pluck('category')->toArray();
        $this->assertTrue(in_array('backend', $categories) || in_array('design', $categories) || in_array('frontend', $categories));
    }

    public function test_gemini_integration_error_falls_back_gracefully(): void
    {
        // Fake a 500 internal server error
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response('Server Error', 500)
        ]);

        $tasks = TaskBreakdownClient::generate('Perform testing.');

        $this->assertNotEmpty($tasks);
        $titles = collect($tasks)->pluck('title')->toArray();
        // Since the brief has "testing", fallback task list should generate QA tasks
        $this->assertTrue(in_array('Quality Assurance and Testing', $titles) || in_array('Pre-release QA Testing', $titles));
    }

    public function test_missing_api_key_skips_call_and_returns_fallback(): void
    {
        putenv('LLM_API_KEY=change-me');
        $_ENV['LLM_API_KEY'] = 'change-me';
        $_SERVER['LLM_API_KEY'] = 'change-me';

        Http::fake(); // Empty fake (should not be called at all)

        $tasks = TaskBreakdownClient::generate('Standard project brief');

        $this->assertNotEmpty($tasks);
        
        // Assert that no request was made
        Http::assertNothingSent();
    }
}
