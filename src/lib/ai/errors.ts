export type AIErrorCode =
  | "MISSING_KEY"
  | "RATE_LIMITED"
  | "UNAUTHORIZED"
  | "TIMEOUT"
  | "INVALID_JSON"
  | "PROVIDER_DOWN";

export class AIProviderError extends Error {
  public readonly code: AIErrorCode;
  public readonly status?: number;

  constructor(code: AIErrorCode, message: string, status?: number) {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
    this.status = status;
  }
}
