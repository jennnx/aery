# LLM Abstraction and API Design Patterns: Comprehensive Framework Analysis

## Executive Summary

This comprehensive research analyzes 12+ leading AI agent frameworks and their approaches to abstracting LLM functionality. The analysis covers architectural patterns, API designs, and PHP adaptation strategies specifically tailored for applications involving lead scoring, web scraping, quiz generation, and dynamic content creation.

## Framework Comparison Matrix

| Framework | Language | Agent Type | Production Ready | Key Strength | PHP Compatibility |
|-----------|----------|------------|-----------------|--------------|-------------------|
| **Mastra AI** | TypeScript | Multi-agent | ✓ | Unified primitives, MCP integration | Via API |
| **Cloudflare Agents** | JavaScript | Edge-native | ✓ | Durable Objects, global deployment | Via API |
| **Google ADK** | Python/Java | Enterprise | ✓ | Google Cloud integration, A2A protocol | Via API |
| **Convex Agents** | TypeScript | Reactive | ✓ | Transactional guarantees, time-travel | Via API |
| **LangChain/LangGraph** | Python/JS | Graph-based | ✓ | Mature ecosystem, flexible workflows | Via API |
| **Microsoft AutoGen** | Python/.NET | Multi-agent | ✓ | Research-backed, async architecture | Via API |
| **Semantic Kernel** | C#/Python/Java | Enterprise | ✓ | Microsoft ecosystem, stable APIs | Via API |
| **CrewAI** | Python | Role-based | ✓ | High performance, simple abstractions | Via API |
| **LlamaIndex** | Python | RAG-focused | ✓ | Document processing, vector search | Via API |
| **LLPhant** | PHP | Native PHP | ✓ | PHP-native, multi-provider | Direct |
| **php-llm/llm-chain** | PHP | Chain-based | Beta | Modern PHP patterns, Symfony | Direct |

## Core Abstraction Patterns Across Frameworks

### 1. API Call Abstractions

**Unified Provider Interface Pattern** (Common across all frameworks):
```typescript
// Mastra AI
const model = openai("gpt-4o-mini");
// or anthropic("claude-3-5-sonnet");

// Cloudflare Agents
streamText({
  model: openai("gpt-4o"),
  messages: this.messages,
});

// Google ADK
agent = Agent(model="gemini-2.0-flash")
# or LiteLlm(model="anthropic/claude-3-sonnet")
```

**PHP Adaptation**:
```php
// LLPhant approach
$chat = new OpenAIChat();
$chat = new AnthropicChat(); // Easy switching

// php-llm/llm-chain approach
$platform = new OpenAIPlatform($apiKey);
$llm = $platform->completions('gpt-4o');
```

### 2. Agent Abstractions

**Hierarchical Agent Architecture**:

**TypeScript/JavaScript Pattern** (Mastra, Cloudflare, Convex):
```typescript
// Mastra
export const weatherAgent = new Agent({
  name: "Weather Agent",
  instructions: `You are a helpful weather assistant...`,
  model: openai("gpt-4o-mini"),
  tools: { weatherTool },
  memory: new Memory({
    options: { lastMessages: 20 }
  })
});

// Cloudflare
export class DialogueAgent extends AIChatAgent {
  async onChatMessage(onFinish) {
    return streamText({
      model: openai("gpt-4o"),
      messages: this.messages,
      onFinish,
    });
  }
}
```

**Python Pattern** (Google ADK, CrewAI):
```python
# Google ADK
coordinator = LlmAgent(
    name="Coordinator",
    model="gemini-2.0-flash",
    sub_agents=[greeter_agent, task_executor, billing_agent]
)

# CrewAI
crew = Crew(
    agents=[researcher, writer, critic],
    tasks=[research_task, write_task, edit_task],
    process=Process.sequential
)
```

**PHP Adaptation**:
```php
class Agent {
    private string $name;
    private array $tools;
    private LLMProviderInterface $llm;
    private MemoryInterface $memory;
    
    public function execute(string $task): Result {
        $context = $this->memory->getContext();
        $toolResults = $this->executeTools($task);
        return $this->llm->generateResponse($task, $context, $toolResults);
    }
}
```

### 3. Prompt Management Abstractions

**Dynamic Prompt Templates**:

```typescript
// Mastra - Dynamic instructions
const agent = new Agent({
  instructions: ({ runtimeContext }) => {
    return `You are a ${runtimeContext.userRole} assistant`;
  }
});

// Convex - Context-aware prompts
async generateSystemPrompt() {
  const userPreferences = await this.getUserPreferences();
  return `You are a helpful assistant for ${userPreferences.name}...`;
}
```

**PHP Implementation**:
```php
interface PromptTemplateInterface {
    public function render(array $context): string;
}

class DynamicPromptTemplate implements PromptTemplateInterface {
    private string $template;
    
    public function render(array $context): string {
        return strtr($this->template, [
            '{{role}}' => $context['userRole'],
            '{{task}}' => $context['currentTask']
        ]);
    }
}
```

### 4. Tool/Function Integration Patterns

**Declarative Tool Definition** (Common Pattern):

```typescript
// Mastra
export const githubRepoTool = createTool({
  id: "get-github-repo-info",
  description: "Fetch GitHub repository information",
  inputSchema: z.object({
    owner: z.string(),
    repo: z.string()
  }),
  execute: async ({ context }) => {
    // Implementation
  }
});

// Google ADK
def get_weather(city: str) -> dict:
    """Retrieves current weather for a city."""
    return {"temperature": "25°C"}
```

**PHP Tool Pattern**:
```php
#[AsTool('lead_scorer', 'Score a lead based on criteria')]
class LeadScoringTool {
    public function __invoke(
        string $companyName,
        string $websiteContent,
        array $criteria
    ): LeadScore {
        // Scoring implementation
        return new LeadScore($score, $reasons);
    }
}
```

### 5. Workflow Orchestration Patterns

**Graph-Based Workflows** (LangGraph, Mastra):
```typescript
const workflow = createWorkflow({
  id: "content-creation",
  steps: [copywriterStep, editorStep]
})
.then(copywriterStep)
.then(editorStep);
```

**Sequential/Parallel Patterns** (Google ADK, CrewAI):
```python
# Sequential
sequential_workflow = SequentialAgent(
    name="research_pipeline",
    sub_agents=[data_collector, analyzer, summarizer]
)

# Parallel
parallel_workflow = ParallelAgent(
    name="multi_source_search",
    sub_agents=[web_searcher, database_querier, doc_retriever]
)
```

**PHP Workflow Implementation**:
```php
class WorkflowEngine {
    private array $steps = [];
    
    public function sequential(array $steps): self {
        $this->steps = array_merge($this->steps, $steps);
        return $this;
    }
    
    public function parallel(array $steps): self {
        $results = [];
        $promises = [];
        
        foreach ($steps as $step) {
            $promises[] = async(fn() => $step->execute());
        }
        
        return await(all($promises));
    }
}
```

## PHP-Specific Implementation Strategy

### Recommended Architecture for PHP Applications

Based on the research, here's a comprehensive PHP architecture that incorporates best practices from all frameworks:

```php
// 1. Provider Abstraction Layer
interface LLMProviderInterface {
    public function chat(MessageBag $messages, array $options = []): Response;
    public function embed(string $text): array;
    public function stream(MessageBag $messages): Generator;
}

// 2. Agent System
class Agent {
    private string $id;
    private string $name;
    private string $instructions;
    private LLMProviderInterface $llm;
    private ToolRegistry $tools;
    private MemoryInterface $memory;
    private StateManager $state;
    
    public function __construct(array $config) {
        $this->id = $config['id'];
        $this->name = $config['name'];
        $this->instructions = $config['instructions'];
        $this->llm = ProviderFactory::create($config['model']);
        $this->tools = new ToolRegistry($config['tools'] ?? []);
        $this->memory = new ConversationMemory($config['memory'] ?? []);
        $this->state = new StateManager();
    }
    
    public function process(string $input, array $context = []): AgentResponse {
        // Add to memory
        $this->memory->addUserMessage($input);
        
        // Get relevant context
        $relevantContext = $this->memory->getRelevantContext($input);
        
        // Prepare messages
        $messages = $this->prepareMessages($input, $relevantContext, $context);
        
        // Execute with tools if needed
        $response = $this->executeWithTools($messages);
        
        // Update memory
        $this->memory->addAssistantMessage($response->content);
        
        return $response;
    }
}

// 3. Tool System
#[Attribute]
class AsTool {
    public function __construct(
        public string $name,
        public string $description,
        public array $parameters = []
    ) {}
}

class ToolRegistry {
    private array $tools = [];
    
    public function register(object $toolInstance): void {
        $reflection = new ReflectionClass($toolInstance);
        
        foreach ($reflection->getMethods() as $method) {
            $attributes = $method->getAttributes(AsTool::class);
            
            if (!empty($attributes)) {
                $toolAttr = $attributes[0]->newInstance();
                $this->tools[$toolAttr->name] = [
                    'instance' => $toolInstance,
                    'method' => $method->getName(),
                    'description' => $toolAttr->description,
                    'parameters' => $toolAttr->parameters
                ];
            }
        }
    }
}

// 4. Workflow Engine
class Workflow {
    private array $steps = [];
    private EventDispatcher $dispatcher;
    
    public function addStep(WorkflowStep $step): self {
        $this->steps[] = $step;
        return $this;
    }
    
    public function execute(array $input): WorkflowResult {
        $context = new WorkflowContext($input);
        
        foreach ($this->steps as $step) {
            $this->dispatcher->dispatch(new StepStartedEvent($step, $context));
            
            try {
                $result = $step->execute($context);
                $context->addResult($step->getId(), $result);
                
                $this->dispatcher->dispatch(new StepCompletedEvent($step, $result));
            } catch (Exception $e) {
                $this->dispatcher->dispatch(new StepFailedEvent($step, $e));
                throw $e;
            }
        }
        
        return new WorkflowResult($context);
    }
}

// 5. Memory/Context Management
class ConversationMemory implements MemoryInterface {
    private array $messages = [];
    private VectorStoreInterface $vectorStore;
    private EmbeddingService $embeddings;
    
    public function addUserMessage(string $content): void {
        $message = new Message('user', $content, time());
        $this->messages[] = $message;
        
        // Store embeddings for semantic search
        $embedding = $this->embeddings->embed($content);
        $this->vectorStore->store($message->id, $embedding, [
            'content' => $content,
            'timestamp' => $message->timestamp
        ]);
    }
    
    public function getRelevantContext(string $query, int $k = 5): array {
        // Combine recent messages with semantic search
        $recent = array_slice($this->messages, -10);
        $semantic = $this->vectorStore->search(
            $this->embeddings->embed($query), 
            $k
        );
        
        return array_merge($recent, $semantic);
    }
}
```

### Implementation Strategy for Specific Use Cases

#### 1. Lead Scoring System
```php
class LeadScoringAgent extends Agent {
    protected function setupTools(): void {
        $this->tools->register(new WebScraperTool());
        $this->tools->register(new CompanyAnalyzerTool());
        $this->tools->register(new ScoringCalculatorTool());
    }
    
    public function scoreCompany(string $companyName, string $websiteUrl): LeadScore {
        $workflow = new Workflow();
        
        $workflow
            ->addStep(new WebScrapingStep($websiteUrl))
            ->addStep(new ContentAnalysisStep())
            ->addStep(new BusinessUnderstandingStep())
            ->addStep(new ScoringStep($this->scoringCriteria));
        
        $result = $workflow->execute([
            'company' => $companyName,
            'website' => $websiteUrl
        ]);
        
        return $result->getLeadScore();
    }
}
```

#### 2. Quiz Generation System
```php
class QuizGenerationAgent extends Agent {
    public function generateQuiz(string $topic, array $options): Quiz {
        $pipeline = new Pipeline();
        
        $pipeline
            ->add(new IdeaGenerationStage($this->llm))
            ->add(new QuestionFormulationStage())
            ->add(new AnswerGenerationStage())
            ->add(new CodeGenerationStage())
            ->add(new ValidationStage());
        
        return $pipeline->process([
            'topic' => $topic,
            'difficulty' => $options['difficulty'],
            'questionCount' => $options['count']
        ]);
    }
}
```

### Queue-Based Architecture for PHP
```php
// Using Laravel Queues for async processing
class ProcessLeadScoringJob implements ShouldQueue {
    use Dispatchable, InteractsWithQueue, Queueable;
    
    public function __construct(
        private string $companyName,
        private string $websiteUrl,
        private string $userId
    ) {}
    
    public function handle(LeadScoringAgent $agent): void {
        $score = $agent->scoreCompany($this->companyName, $this->websiteUrl);
        
        event(new LeadScoredEvent($this->userId, $score));
    }
}
```

## Best Practices and Design Patterns

### 1. Provider Abstraction
- Use adapter pattern for provider normalization
- Implement circuit breakers for API reliability
- Cache responses with semantic similarity matching

### 2. Agent Architecture
- State machine pattern for agent lifecycle
- Observer pattern for multi-agent communication
- Registry pattern for tool management

### 3. Memory Management
- Hybrid approach: recent + semantic search
- Vector embeddings for long-term memory
- Conversation threading for context isolation

### 4. Error Handling
- Exponential backoff for retries
- Graceful degradation strategies
- Comprehensive logging and monitoring

### 5. Performance Optimization
- Multi-layer caching (APCu, Redis, Database)
- Async processing with ReactPHP or queues
- Connection pooling for API calls

## Recommendations

### For Your Use Case

**Primary Framework Choice**: 
- **Development**: Use **LLPhant** or **php-llm/llm-chain** for direct PHP integration
- **Production**: Consider API-based integration with **LangChain**, **Google ADK**, or **Cloudflare Agents**

**Architecture Recommendations**:
1. **Hybrid Approach**: Use PHP libraries for basic operations, API-based frameworks for complex workflows
2. **Queue-Based Processing**: Essential for lead scoring and web scraping tasks
3. **Caching Strategy**: Implement semantic caching for quiz generation
4. **Tool Registry**: Create reusable tools for common operations

**Specific Implementation Path**:
1. Start with **openai-php/client** for basic LLM integration
2. Add **LLPhant** for vector search and RAG capabilities
3. Implement custom agent layer following patterns from enterprise frameworks
4. Use Laravel Queues or ReactPHP for async operations
5. Deploy monitoring with structured logging

### Technology Stack
```yaml
Core:
  - PHP 8.1+
  - openai-php/client or LLPhant
  - Laravel/Symfony (optional)
  
Storage:
  - Redis (caching, queues)
  - PostgreSQL with pgvector (vector storage)
  - Elasticsearch (optional, for advanced search)
  
Infrastructure:
  - Docker for containerization
  - Kubernetes for orchestration (if needed)
  - API Gateway for external framework integration
```

This comprehensive analysis provides a clear path forward for implementing AI agent capabilities in PHP while leveraging the best practices from leading frameworks in the ecosystem.