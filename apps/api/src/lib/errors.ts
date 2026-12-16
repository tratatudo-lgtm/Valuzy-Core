export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const unauthorized = (message = 'Sessão inválida ou expirada') =>
  new AppError(401, 'UNAUTHORIZED', message);

export const forbidden = (message = 'Sem permissão para esta operação') =>
  new AppError(403, 'FORBIDDEN', message);

export const notFound = (message = 'Recurso não encontrado') =>
  new AppError(404, 'NOT_FOUND', message);
