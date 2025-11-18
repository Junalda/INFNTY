export class AppError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function assertCondition(condition: unknown, message: string, statusCode = 400) {
  if (!condition) {
    throw new AppError(message, statusCode);
  }
}
