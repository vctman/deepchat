export interface CliBackend {
  readonly name: string;
  invoke(prompt: string, options?: CliInvokeOptions): Promise<string>;
  isAvailable(): Promise<boolean>;
}

export interface CliInvokeOptions {
  systemPrompt?: string;
  model?: string;
  timeout?: number;
}
