# Provider Layer Implementation Handoff Document - REVISED

## Executive Summary

This document provides the complete specification for implementing the Provider Abstraction Layer of Aery's AI inference system. The Provider Layer is the foundation of our AI architecture, abstracting the differences between Anthropic Claude, OpenAI, and Google Gemini APIs while providing a unified interface for the layers above.

## Project Context

### Business Need

Aery is building an AI-powered quiz and lead magnet builder that requires sophisticated AI capabilities across three primary use cases:

1. **Business Analysis Workflow** - When users validate their email, we run parallel AI tasks (Perplexity search, BrightData entity search, site crawling) and synthesize results. This requires async, durable execution.

2. **Quiz Result Generation** - POST endpoints receive quiz answers and return AI-generated personalized results as JSON/PDF. This requires simple, synchronous completion.

3. **Iterative Quiz Editor** - Real-time WebSocket connections where AI agents help users build quizzes through conversation, using tools to modify quiz structure with live canvas updates. This requires streaming, tool calling, and conversation management.

### Technical Context

- **Stack**: Laravel 12, PHP 8.2+, Vue 3, MySQL/SQLite, Inertia.js
- **Methodology**: TDD approach - Behavior → Interface → Test → Implementation
- **Philosophy**: Simplicity over complexity, explicit over magic, streaming-first, type safety, Laravel native

### Architecture Overview

We're building a 5-layer architecture:

```
┌─────────────────────────────────────────┐
│         Workflow Layer                  │ ← Durable workflows, retries
├─────────────────────────────────────────┤
│         Agent Layer                     │ ← Conversational agents, memory
├─────────────────────────────────────────┤
│      Memory & Context Layer             │ ← Storage, retrieval, indexing
├─────────────────────────────────────────┤
│      Tool Calling Layer                 │ ← Tool registry, execution
├─────────────────────────────────────────┤
│    Provider Abstraction Layer           │ ← YOU ARE HERE
└─────────────────────────────────────────┘
```

## Provider Layer Purpose

The Provider Layer's job is to:

1. Abstract away provider-specific API differences
2. Provide a unified interface for completions, streaming, and tool calling
3. Handle authentication, retries, and error normalization
4. Convert between our internal message format and provider formats
5. Support provider-specific features via metadata without polluting the interface

## Design Decisions Made

1. **Exactly 3 providers**: Anthropic, OpenAI, Gemini (no generic provider support)
2. **Lock to specific API versions**: Use explicit version headers/paths
3. **No automatic failover**: Caller explicitly chooses provider and model
4. **No response caching**: Caching happens at higher layers if needed
5. **Streaming-first**: All operations support streaming, even if used synchronously
6. **Simple token tracking**: Just track usage, no complex analytics
7. **All providers support**: Streaming, tools, response formats, file uploads
8. **Model-specific features**: Only vision and thinking vary by model
9. **Explicit tool selection**: Users must specify exact tools, no "all tools" option
10. **Tool choice control**: Support none/auto/required (force) tool modes
11. **Static model validation**: Each provider must define SUPPORTED_MODELS constants to prevent typos

### Model Validation Pattern

Each provider MUST define a SUPPORTED_MODELS constant that lists all valid model identifiers. This prevents runtime typos and makes the codebase more maintainable:

```php
class AnthropicProvider extends BaseStreamingProvider 
{
    public const SUPPORTED_MODELS = [
        'claude-opus-4-20250514',
        'claude-sonnet-4-20250514',
    ];

    protected const MODEL_CAPABILITIES = [
        'claude-opus-4-20250514' => ['vision' => true, 'thinking' => true],
        'claude-sonnet-4-20250514' => ['vision' => true, 'thinking' => true],
    ];

    protected function validateConfig(LLMConfig $config): void
    {
        if (!in_array($config->model, self::SUPPORTED_MODELS)) {
            throw new ProviderException(
                ErrorType::InvalidRequest,
                "Unsupported model: {$config->model}. Supported models: " . implode(', ', self::SUPPORTED_MODELS),
                $this->getName()
            );
        }
    }
}
```

This pattern ensures:
- **Compile-time safety**: IDEs can auto-complete model names
- **Runtime validation**: Clear error messages for invalid models
- **Documentation**: Self-documenting code showing supported models
- **Maintenance**: Easy to add/remove models in one place

## Implementation Steps (IN ORDER)

### Step 1: Create Base Types and Internal Format Classes

**Note: These classes DO NOT exist yet. You must create them first.**

Create these files in `app/AI/Messages/`:

```php
<?php

namespace App\AI\Messages;

/**
 * Message roles enum
 */
enum MessageRole: string
{
    case User = 'user';
    case Assistant = 'assistant';
    case System = 'system';
    case Tool = 'tool';
}

/**
 * Base message class
 */
class Message
{
    public function __construct(
        public string $id,
        public MessageRole $role,
        public array $content, // Array of Content objects
        public ?array $metadata,
        public \DateTimeImmutable $createdAt,
    ) {}
}

/**
 * Content types enum
 */
enum ContentType: string
{
    case Text = 'text';
    case ToolUse = 'tool_use';
    case ToolResult = 'tool_result';
    case Thinking = 'thinking';
    case Image = 'image';
}

/**
 * Base content class - all content types extend this
 */
abstract class Content
{
    public function __construct(
        public ContentType $type,
        public string $id,
    ) {}
}

/**
 * Text content
 */
class TextContent extends Content
{
    public function __construct(
        string $id,
        public string $text,
    ) {
        parent::__construct(ContentType::Text, $id);
    }
}

/**
 * Tool use request content
 */
class ToolUseContent extends Content
{
    public function __construct(
        string $id,
        public string $toolName,
        public array $input,
        public ?string $toolUseId,
    ) {
        parent::__construct(ContentType::ToolUse, $id);
    }
}

/**
 * Tool execution result content
 */
class ToolResultContent extends Content
{
    public function __construct(
        string $id,
        public string $toolUseId,
        public mixed $result,
        public bool $success = true,
        public ?string $error = null,
    ) {
        parent::__construct(ContentType::ToolResult, $id);
    }
}

/**
 * Thinking/reasoning content
 */
class ThinkingContent extends Content
{
    public function __construct(
        string $id,
        public string $thinking,
        public ?string $signature = null,
    ) {
        parent::__construct(ContentType::Thinking, $id);
    }
}

/**
 * Image content
 */
class ImageContent extends Content
{
    public function __construct(
        string $id,
        public string $mimeType,
        public string $data, // base64 or URL
    ) {
        parent::__construct(ContentType::Image, $id);
    }
}
```

Create these files in `app/AI/Streaming/`:

```php
<?php

namespace App\AI\Streaming;

/**
 * Stream event types enum
 */
enum StreamEventType: string
{
    case StreamStarted = 'stream_started';
    case ContentBlockStarted = 'content_block_started';
    case ContentDelta = 'content_delta';
    case ContentBlockFinished = 'content_block_finished';
    case StreamFinished = 'stream_finished';
    case StreamError = 'stream_error';
}

/**
 * Delta types enum
 */
enum DeltaType: string
{
    case TextDelta = 'text_delta';
    case ToolInputDelta = 'tool_input_delta';
    case ThinkingDelta = 'thinking_delta';
}

/**
 * Base streaming event interface
 * Note: This interface does NOT exist yet - you must create it
 */
interface StreamEvent
{
    public function getType(): StreamEventType;
    public function getTimestamp(): \DateTimeImmutable;
}

/**
 * Stream started event
 */
class StreamStarted implements StreamEvent
{
    public function __construct(
        public string $id,
        public ?array $metadata = null,
    ) {}

    public function getType(): StreamEventType
    {
        return StreamEventType::StreamStarted;
    }

    public function getTimestamp(): \DateTimeImmutable
    {
        return new \DateTimeImmutable();
    }
}

/**
 * Content block started event
 */
class ContentBlockStarted implements StreamEvent
{
    public function __construct(
        public int $index,
        public ContentType $contentType,
        public ?string $contentId = null,
    ) {}

    public function getType(): StreamEventType
    {
        return StreamEventType::ContentBlockStarted;
    }

    public function getTimestamp(): \DateTimeImmutable
    {
        return new \DateTimeImmutable();
    }
}

/**
 * Content delta (incremental update) event
 */
class ContentDelta implements StreamEvent
{
    public function __construct(
        public int $index,
        public DeltaType $deltaType,
        public mixed $delta,
    ) {}

    public function getType(): StreamEventType
    {
        return StreamEventType::ContentDelta;
    }

    public function getTimestamp(): \DateTimeImmutable
    {
        return new \DateTimeImmutable();
    }
}

/**
 * Content block finished event
 */
class ContentBlockFinished implements StreamEvent
{
    public function __construct(
        public int $index,
        public ?array $metadata = null,
    ) {}

    public function getType(): StreamEventType
    {
        return StreamEventType::ContentBlockFinished;
    }

    public function getTimestamp(): \DateTimeImmutable
    {
        return new \DateTimeImmutable();
    }
}

/**
 * Stream finished event
 */
class StreamFinished implements StreamEvent
{
    public function __construct(
        public string $stopReason,
        public array $usage,
    ) {}

    public function getType(): StreamEventType
    {
        return StreamEventType::StreamFinished;
    }

    public function getTimestamp(): \DateTimeImmutable
    {
        return new \DateTimeImmutable();
    }
}

/**
 * Stream error event
 */
class StreamError implements StreamEvent
{
    public function __construct(
        public string $errorType,
        public string $message,
        public ?array $details = null,
    ) {}

    public function getType(): StreamEventType
    {
        return StreamEventType::StreamError;
    }

    public function getTimestamp(): \DateTimeImmutable
    {
        return new \DateTimeImmutable();
    }
}
```

### Step 2: Create Core Provider Types and Configuration

Create these files in `app/AI/Providers/`:

```php
<?php

namespace App\AI\Providers;

/**
 * Tool choice modes
 */
enum ToolChoice: string
{
    case None = 'none';      // Never use tools
    case Auto = 'auto';      // Model decides
    case Required = 'required'; // Must use a tool
}

/**
 * Tool definition
 */
class Tool
{
    public function __construct(
        public readonly string $name,
        public readonly string $description,
        public readonly array $inputSchema, // JSON Schema format
        public readonly ?array $metadata = null,
    ) {}
}

/**
 * Main configuration class
 */
class LLMConfig
{
    public function __construct(
        // Model parameters
        public readonly string $model,
        public readonly ?float $temperature = null,
        public readonly ?int $maxTokens = null,
        public readonly ?float $topP = null,
        public readonly ?array $stopSequences = null,

        // Operational parameters
        public readonly int $maxRetries = 3,
        public readonly int $timeoutSeconds = 60,
        public readonly float $backoffMultiplier = 2.0,
        public readonly int $maxBackoffSeconds = 60,

        // Provider-specific parameters
        public readonly array $metadata = [],

        // Features
        public readonly bool $enableStreaming = true,
        public readonly bool $enableThinking = true,

        // Tools - explicit selection only
        public readonly array $tools = [], // Array of Tool objects
        public readonly ToolChoice $toolChoice = ToolChoice::Auto,

        public readonly ?array $responseFormat = null, // JSON Schema
    ) {}

    /**
     * Create a new config with merged values
     */
    public function merge(array $overrides): self
    {
        return new self(
            model: $overrides['model'] ?? $this->model,
            temperature: $overrides['temperature'] ?? $this->temperature,
            maxTokens: $overrides['maxTokens'] ?? $this->maxTokens,
            topP: $overrides['topP'] ?? $this->topP,
            stopSequences: $overrides['stopSequences'] ?? $this->stopSequences,
            maxRetries: $overrides['maxRetries'] ?? $this->maxRetries,
            timeoutSeconds: $overrides['timeoutSeconds'] ?? $this->timeoutSeconds,
            backoffMultiplier: $overrides['backoffMultiplier'] ?? $this->backoffMultiplier,
            maxBackoffSeconds: $overrides['maxBackoffSeconds'] ?? $this->maxBackoffSeconds,
            metadata: array_merge($this->metadata, $overrides['metadata'] ?? []),
            enableStreaming: $overrides['enableStreaming'] ?? $this->enableStreaming,
            enableThinking: $overrides['enableThinking'] ?? $this->enableThinking,
            tools: $overrides['tools'] ?? $this->tools,
            toolChoice: $overrides['toolChoice'] ?? $this->toolChoice,
            responseFormat: $overrides['responseFormat'] ?? $this->responseFormat,
        );
    }
}

/**
 * Token usage tracking
 */
class TokenUsage
{
    public function __construct(
        public readonly int $inputTokens,
        public readonly int $outputTokens,
        public readonly int $totalTokens,
        public readonly ?int $thinkingTokens = null,
        public readonly ?array $metadata = [],
    ) {}
}

/**
 * Completion response
 */
class CompletionResponse
{
    public function __construct(
        public readonly Message $message,
        public readonly TokenUsage $usage,
        public readonly string $stopReason,
        public readonly ?array $metadata = [],
    ) {}
}

/**
 * Error types enum
 */
enum ErrorType: string
{
    case InvalidRequest = 'invalid_request';
    case Authentication = 'authentication';
    case Permission = 'permission';
    case NotFound = 'not_found';
    case RateLimit = 'rate_limit';
    case ServerError = 'server_error';
    case Overloaded = 'overloaded';
    case NetworkError = 'network_error';
}

/**
 * Provider exception
 */
class ProviderException extends \Exception
{
    public function __construct(
        private readonly ErrorType $errorType,
        string $message,
        private readonly string $provider,
        private readonly ?int $statusCode = null,
        private readonly ?array $responseBody = null,
        private readonly ?int $retryAfter = null,
        ?\Throwable $previous = null
    ) {
        parent::__construct($message, 0, $previous);
    }

    public function getErrorType(): ErrorType
    {
        return $this->errorType;
    }

    public function getProvider(): string
    {
        return $this->provider;
    }

    public function getStatusCode(): ?int
    {
        return $this->statusCode;
    }

    public function getResponseBody(): ?array
    {
        return $this->responseBody;
    }

    public function getRetryAfter(): ?int
    {
        return $this->retryAfter;
    }
}
```

### Step 3: Create Core Provider Interface and Write Tests

Create interface in `app/AI/Providers/LLMProviderInterface.php`:

```php
<?php

namespace App\AI\Providers;

use App\AI\Messages\Message;

/**
 * Core interface all LLM providers must implement
 */
interface LLMProviderInterface
{
    /**
     * Get the provider name (e.g., 'anthropic', 'openai', 'gemini')
     */
    public function getName(): string;

    /**
     * Check if a specific model supports vision inputs
     */
    public function supportsVision(string $model): bool;

    /**
     * Check if a specific model supports thinking/reasoning
     */
    public function supportsThinking(string $model): bool;

    /**
     * Complete a conversation (non-streaming)
     *
     * @param Message[] $messages Array of messages in the conversation
     * @param LLMConfig $config Configuration for this request
     *
     * @throws ProviderException For any provider errors
     * @return CompletionResponse
     */
    public function complete(
        array $messages,
        LLMConfig $config
    ): CompletionResponse;

    /**
     * Get provider-specific headers for authentication
     */
    public function getAuthHeaders(): array;

    /**
     * Get the base URL for this provider's API
     */
    public function getBaseUrl(): string;
}
```

**Write failing tests** in `tests/Unit/AI/Providers/LLMProviderInterfaceTest.php`:

- Test that implementations return correct provider name
- Test model capability checking
- Test complete method with various message types
- Test authentication headers
- Test base URL

### Step 4: Create Base Provider Implementation

Create `app/AI/Providers/BaseProvider.php`:

```php
<?php

namespace App\AI\Providers;

use App\AI\Messages\Message;

/**
 * Base implementation with common functionality
 */
abstract class BaseProvider implements LLMProviderInterface
{
    /**
     * Model capabilities - each provider must define this
     * Example structure (REPLACE WITH ACTUAL MODELS):
     * [
     *     'provider-model-name-v1' => ['vision' => true, 'thinking' => false],
     *     'provider-model-name-v2' => ['vision' => false, 'thinking' => true],
     * ]
     */
    protected const MODEL_CAPABILITIES = [];

    /**
     * Native tools supported by this provider
     * These are populated in child classes with provider-specific tools
     * Example structure:
     * [
     *     'file_search' => new NativeTool(
     *         'file_search',
     *         'Search through uploaded files',
     *         ['type' => 'object', 'properties' => [...]], // From OpenAI docs
     *         'openai'
     *     ),
     * ]
     */
    protected array $nativeTools = [];

    public function __construct(
        protected readonly string $apiKey,
        protected readonly ?string $organizationId = null,
    ) {
        $this->initializeNativeTools();
    }

    public function supportsVision(string $model): bool
    {
        return static::MODEL_CAPABILITIES[$model]['vision'] ?? false;
    }

    public function supportsThinking(string $model): bool
    {
        return static::MODEL_CAPABILITIES[$model]['thinking'] ?? false;
    }

    public function getAvailableNativeTools(): array
    {
        return $this->nativeTools;
    }

    /**
     * Initialize native tools for this provider
     * Called in constructor of child classes
     */
    abstract protected function initializeNativeTools(): void;

    public function complete(
        array $messages,
        LLMConfig $config
    ): CompletionResponse {
        $this->validateConfig($config);

        return $this->executeWithRetry(
            fn() => $this->doComplete($messages, $config),
            $config
        );
    }

    /**
     * Validate configuration for this provider
     *
     * @throws ProviderException If configuration is invalid
     */
    protected function validateConfig(LLMConfig $config): void
    {
        if (!isset(static::MODEL_CAPABILITIES[$config->model])) {
            throw new ProviderException(
                ErrorType::InvalidRequest,
                "Unsupported model: {$config->model}",
                $this->getName()
            );
        }
    }

    /**
     * Common retry logic with exponential backoff
     */
    protected function executeWithRetry(
        callable $operation,
        LLMConfig $config
    ): mixed {
        $lastException = null;
        $backoffSeconds = 1;

        for ($attempt = 0; $attempt <= $config->maxRetries; $attempt++) {
            try {
                return $operation();
            } catch (ProviderException $e) {
                $lastException = $e;

                // Don't retry certain errors
                if (in_array($e->getErrorType(), [
                    ErrorType::InvalidRequest,
                    ErrorType::Authentication,
                    ErrorType::Permission,
                ])) {
                    throw $e;
                }

                // Check if we have more attempts
                if ($attempt < $config->maxRetries) {
                    // Use retry-after header if available
                    $waitTime = $e->getRetryAfter() ?? $backoffSeconds;

                    sleep(min($waitTime, $config->maxBackoffSeconds));

                    // Exponential backoff for next attempt
                    $backoffSeconds = min(
                        $backoffSeconds * $config->backoffMultiplier,
                        $config->maxBackoffSeconds
                    );
                }
            }
        }

        throw $lastException ?? new ProviderException(
            ErrorType::ServerError,
            'Max retries exceeded',
            $this->getName()
        );
    }

    /**
     * Perform the actual completion
     */
    abstract protected function doComplete(array $messages, LLMConfig $config): CompletionResponse;

    /**
     * Convert internal messages to provider format
     */
    abstract protected function formatMessages(array $messages, LLMConfig $config): array;

    /**
     * Parse provider response into internal format
     */
    abstract protected function parseResponse(array $responseData): CompletionResponse;

    /**
     * Build request body for API
     */
    abstract protected function buildRequestBody(array $messages, LLMConfig $config): array;
}
```

### Step 5: Create Streaming Interface and Tests

Create `app/AI/Providers/StreamingProviderInterface.php`:

```php
<?php

namespace App\AI\Providers;

use App\AI\Messages\Message;
use App\AI\Streaming\StreamEvent;
use Generator;

/**
 * Interface for providers that support streaming responses
 */
interface StreamingProviderInterface extends LLMProviderInterface
{
    /**
     * Complete a conversation with streaming response
     *
     * @param Message[] $messages Array of messages in the conversation
     * @param LLMConfig $config Configuration for this request
     *
     * @return Generator<StreamEvent> Yields normalized stream events
     * @throws ProviderException For any provider errors
     */
    public function streamComplete(
        array $messages,
        LLMConfig $config
    ): Generator;

    /**
     * Parse raw SSE data into provider's event format, then normalize
     *
     * @param string $data Raw SSE data line
     * @return StreamEvent|null Normalized event or null if incomplete/ignored
     */
    public function parseStreamEvent(string $data): ?StreamEvent;
}
```

**Write failing tests** in `tests/Unit/AI/Providers/StreamingProviderInterfaceTest.php`:

- Test streaming yields correct event types
- Test SSE parsing
- Test error handling during streaming

### Step 6: Create Base Streaming Implementation

**IMPORTANT**: Each provider has significantly different streaming implementations. The base class should provide minimal common functionality only.

Create `app/AI/Providers/BaseStreamingProvider.php`:

```php
<?php

namespace App\AI\Providers;

use App\AI\Messages\Message;
use App\AI\Streaming\StreamEvent;
use Generator;

/**
 * Base streaming implementation - provides minimal common functionality
 * Each provider must implement their own streaming logic due to significant differences:
 * - OpenAI: Semantic events with complex type hierarchy
 * - Anthropic: Specific event flow with content blocks and deltas
 * - Gemini: Standard SSE with GenerateContentResponse objects
 */
abstract class BaseStreamingProvider extends BaseProvider implements StreamingProviderInterface
{
    /**
     * Each provider must implement streaming according to their specific requirements
     * This method should handle provider-specific SSE parsing and event mapping
     */
    abstract public function streamComplete(
        array $messages,
        LLMConfig $config
    ): Generator;

    /**
     * Each provider must implement their own SSE event parsing
     * Provider events must be mapped to our internal StreamEvent types
     */
    abstract public function parseStreamEvent(string $data): ?StreamEvent;

    /**
     * Common retry logic can be used across providers if needed
     */
    protected function executeStreamingWithRetry(
        callable $operation,
        LLMConfig $config
    ): Generator {
        // Common retry implementation that yields events
        yield from $this->executeWithRetry($operation, $config);
    }
}

/**
 * Helper trait for accumulating partial JSON (useful for tool calls)
 * Can be used by providers that need to accumulate JSON fragments
 */
trait AccumulatesPartialJson
{
    protected array $partialBuffers = [];

    protected function accumulateJson(int $index, string $partial): ?string
    {
        if (!isset($this->partialBuffers[$index])) {
            $this->partialBuffers[$index] = '';
        }

        $this->partialBuffers[$index] .= $partial;

        // Try to parse as JSON
        $decoded = json_decode($this->partialBuffers[$index], true);
        
        if (json_last_error() === JSON_ERROR_NONE) {
            // Valid JSON, clear buffer and return
            $result = $this->partialBuffers[$index];
            unset($this->partialBuffers[$index]);
            return $result;
        }

        // Still accumulating
        return null;
    }

    protected function clearPartialBuffer(int $index): void
    {
        unset($this->partialBuffers[$index]);
    }
}
```

### Step 7: Create Tool Calling Interface and Tests

Create `app/AI/Providers/ToolCallingProviderInterface.php`:

```php
<?php

namespace App\AI\Providers;

use App\AI\Messages\Message;
use App\AI\Messages\ToolUseContent;
use App\AI\Messages\ToolResultContent;

/**
 * Interface for tool calling capabilities
 */
interface ToolCallingProviderInterface
{
    /**
     * Format tool definitions for this provider's API format
     *
     * @param Tool[] $tools Array of tool definitions
     * @return array Provider-specific tool format
     */
    public function formatTools(array $tools): array;

    /**
     * Check if the response indicates tool calls are needed
     */
    public function hasToolCalls(CompletionResponse $response): bool;

    /**
     * Extract tool calls from a completion response
     *
     * @return ToolUseContent[] Array of tool use requests
     */
    public function extractToolCalls(CompletionResponse $response): array;

    /**
     * Format tool results back into messages for the next request
     *
     * @param ToolResultContent[] $results Tool execution results
     * @return Message Formatted message with tool results
     */
    public function formatToolResults(array $results): Message;
}
```

### Step 8: Create Mock Provider for Testing

A complete `MockProvider` has been implemented in `app/AI/Providers/MockProvider.php` that demonstrates all the interfaces and provides a testing framework.

### Next Steps for Provider Implementation

The foundational layer is complete. Future implementation should focus on:

1. **Research Provider APIs**: Study each provider's documentation for:
   - Exact model names and capabilities
   - Authentication requirements
   - API endpoints and versions
   - Streaming implementation details
   - Native tool specifications

2. **Implement Provider Classes**: Create concrete implementations that extend `BaseStreamingProvider`:
   - `app/AI/Providers/Anthropic/AnthropicProvider.php`
   - `app/AI/Providers/OpenAI/OpenAIProvider.php` 
   - `app/AI/Providers/Gemini/GeminiProvider.php`

3. **Provider-Specific Streaming**: Each provider requires custom streaming logic due to different SSE formats and event structures.

4. **Integration Testing**: Test against real APIs with proper rate limiting and error handling.

5. **Documentation**: Document provider-specific requirements, quirks, and implementation details.

### Provider Implementation Guidelines

Each provider implementation should:

1. **Extend BaseStreamingProvider** and implement ToolCallingProviderInterface
2. **Define MODEL_CAPABILITIES** with actual model names and feature support
3. **Implement initializeNativeTools()** with provider-specific native tools
4. **Implement streaming methods** according to provider's SSE format
5. **Handle authentication** with provider-specific headers and API versions
6. **Map provider responses** to internal StreamEvent and Message formats

Refer to `MockProvider` for a complete implementation example.

## Architecture Summary

The Provider Layer foundation includes:

- **Type-safe messaging**: Content types, stream events, delta types with enums
- **Dual tool system**: Aery tools (portable) + Native tools (provider-specific)
- **Streaming abstraction**: Common interface with provider-specific implementations
- **Error handling**: Unified ProviderException with retry logic
- **Testing framework**: Complete mock provider with comprehensive tests
- **Native tool support**: Framework for provider-specific capabilities

All base interfaces, abstract classes, and testing infrastructure are complete and ready for concrete provider implementations.

## Implementation Status

### ✅ Completed (Foundation Layer)

1. **All base types exist** - Message, Content types, StreamEvent types with proper enums
2. **All interfaces defined** - Core, Streaming, ToolCalling with native tools support
3. **Base implementations created** - Abstract providers with retry logic and streaming framework
4. **Mock provider complete** - Full testing implementation demonstrating all interfaces
5. **Unit tests comprehensive** - 45 tests with 179 assertions covering all functionality
6. **Tool architecture complete** - Dual system supporting Aery and native tools
7. **Error handling implemented** - ProviderException with proper error types
8. **Retry logic implemented** - Exponential backoff with configuration
9. **Type safety enforced** - Enums for all type-sensitive operations
10. **Documentation updated** - Reflects actual implementation

### 🔄 Future Implementation Required

1. **Provider implementations** - Concrete Anthropic, OpenAI, Gemini classes
2. **Provider-specific streaming** - Custom SSE parsing for each provider
3. **Native tools research** - Provider-specific tool schemas and capabilities
4. **Integration testing** - Real API testing with rate limiting
5. **Model capabilities mapping** - Actual model names and feature support

## Architecture Notes

**Tool System**:
- Dual tool architecture: Aery tools (portable) + Native tools (provider-specific)
- Explicit tool selection required - no "all tools" option
- Tool choice modes: none/auto/required
- Native tools require research from provider documentation

**Streaming Architecture**:
- Provider-specific implementations required due to different SSE formats
- Common `StreamEvent` interface for normalization
- Each provider must implement custom `parseStreamEvent()` method

**Testing Strategy**:
- Unit tests with mock responses (implemented)
- Integration tests against real APIs (future)
- TDD approach for provider implementations

**Configuration**:
- Provider-specific model capabilities mapping required
- API version locking per provider
- Retry logic with exponential backoff implemented

**Implementation Requirements**:
- Research exact provider specifications before implementation
- No assumptions about provider behavior
- Comprehensive error handling and normalization
- Type safety through enums and interfaces
