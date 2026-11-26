import { fromUnknownError, t, type AppError } from "@society/contract";

export function mapRpcError(err: unknown, requestId?: string): AppError {
  return fromUnknownError(err, requestId);
}

export function errorMessage(
  error: AppError,
  labels?: Partial<Record<string, string>> | null,
) {
  return t(labels, error.message_key);
}
