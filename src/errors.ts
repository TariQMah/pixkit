export class PixkitError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'PixkitError';
    this.code = code;
  }
}

export function isPixkitError(error: unknown): error is PixkitError {
  return error instanceof PixkitError;
}
