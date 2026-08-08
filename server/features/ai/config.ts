export interface AiConfig { baseUrl: string; apiKey: string; model: string }

let runtimeConfig: Partial<AiConfig> = {};

export function getAiConfig(): AiConfig {
  return {
    baseUrl: runtimeConfig.baseUrl ?? process.env.LLM_BASE_URL ?? '',
    apiKey: runtimeConfig.apiKey ?? process.env.LLM_API_KEY ?? '',
    model: runtimeConfig.model ?? process.env.LLM_MODEL ?? '',
  };
}

export function setAiConfig(config: AiConfig) { runtimeConfig = config; }
