export class AppError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function badRequest(message: string) {
  return new AppError(400, message);
}

export function unauthorized(message: string) {
  return new AppError(401, message);
}

export function forbidden(message: string) {
  return new AppError(403, message);
}

export function notFound(message: string) {
  return new AppError(404, message);
}
