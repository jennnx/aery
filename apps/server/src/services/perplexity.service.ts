import type { Env } from '$/core/infrastructure/env';
import { InternalError } from '$/core/infrastructure/errors';
import { safe } from '$/core/infrastructure/safe';
import type { Logger } from 'pino';

export interface PerplexityMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface PerplexityRequest {
  model: string;
  messages: PerplexityMessage[];
  search_mode?: 'academic' | 'web';
  reasoning_effort?: 'low' | 'medium' | 'high';
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  search_domain_filter?: string[];
  return_images?: boolean;
  return_related_questions?: boolean;
  search_recency_filter?: string;
  search_after_date_filter?: string;
  search_before_date_filter?: string;
  top_k?: number;
  stream?: boolean;
  presence_penalty?: number;
  frequency_penalty?: number;
}

export interface PerplexityUsage {
  completion_tokens: number;
  prompt_tokens: number;
  search_context_size: string;
  total_tokens: number;
}

export interface PerplexityChoice {
  delta: {
    content: string;
    role: string;
  };
  finish_reason: string;
  index: number;
  message: {
    content: string;
    role: string;
  };
}

export interface PerplexitySearchResult {
  date: string | null;
  title: string;
  url: string;
}

export interface PerplexityResponse {
  choices: PerplexityChoice[];
  citations: string[];
  created: number;
  id: string;
  model: string;
  object: string;
  search_results: PerplexitySearchResult[];
  usage: PerplexityUsage;
}

export class PerplexityService {
  private readonly apiUrl = 'https://api.perplexity.ai/chat/completions';
  private readonly apiKey: string;

  constructor(
    private env: Env,
    private logger: Logger
  ) {
    this.apiKey = env.PERPLEXITY_API_KEY;
  }

  async chatCompletion(
    request: PerplexityRequest
  ): Promise<PerplexityResponse> {
    this.logger.debug(
      {
        model: request.model,
        messageCount: request.messages.length,
        search_mode: request.search_mode,
      },
      'Making Perplexity API request'
    );

    const [ok, response] = await safe(
      fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      })
    );

    if (!ok) {
      this.logger.error(
        { error: response.message },
        'Failed to make request to Perplexity API'
      );
      throw new InternalError('Failed to connect to Perplexity API');
    }

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(
        {
          status: response.status,
          statusText: response.statusText,
          error: errorText,
        },
        'Perplexity API returned error'
      );
      throw new InternalError(
        `Perplexity API error: ${response.status} ${response.statusText}`
      );
    }

    const [parseOk, data] = await safe(
      response.json() as Promise<PerplexityResponse>
    );

    if (!parseOk) {
      this.logger.error(
        { error: data.message },
        'Failed to parse Perplexity API response'
      );
      throw new InternalError('Invalid response from Perplexity API');
    }

    this.logger.info(
      {
        id: data.id,
        model: data.model,
        tokens: data.usage.total_tokens,
        citations: data.citations.length,
        searchResults: data.search_results.length,
      },
      'Perplexity API request completed successfully'
    );

    return data;
  }

  async performResearch(
    prompt: string,
    options: {
      model?: string;
      search_mode?: 'academic' | 'web';
      reasoning_effort?: 'low' | 'medium' | 'high';
      max_tokens?: number;
      temperature?: number;
    } = {}
  ): Promise<{
    content: string;
    thinking: string;
    citations: string[];
    searchResults: PerplexitySearchResult[];
  }> {
    const request: PerplexityRequest = {
      model: options.model || 'sonar-reasoning',
      messages: [
        {
          role: 'system',
          content:
            'Be precise and comprehensive in your research. Provide detailed, well-sourced information.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      search_mode: options.search_mode || 'web',
      reasoning_effort: options.reasoning_effort || 'medium',
      max_tokens: options.max_tokens,
      temperature: options.temperature || 0.2,
      return_images: false,
      return_related_questions: false,
    };

    const response = await this.chatCompletion(request);

    if (!response.choices || response.choices.length === 0) {
      throw new InternalError('No response from Perplexity API');
    }

    const choice = response.choices[0];
    if (!choice.message || !choice.message.content) {
      throw new InternalError('Empty response from Perplexity API');
    }

    // Parse thinking blocks
    const rawContent = choice.message.content;
    const thinkingMatch = rawContent.match(/<think>([\s\S]*?)<\/think>\n*/);

    let content = rawContent;
    let thinking = '';

    if (thinkingMatch) {
      thinking = thinkingMatch[1].trim();
      // Remove the thinking block from the content
      content = rawContent.replace(thinkingMatch[0], '').trim();
    }

    return {
      content,
      thinking,
      citations: response.citations || [],
      searchResults: response.search_results || [],
    };
  }
}

export function createPerplexityService(
  env: Env,
  logger: Logger
): PerplexityService {
  return new PerplexityService(env, logger);
}
