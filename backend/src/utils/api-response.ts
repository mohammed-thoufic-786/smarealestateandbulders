import type { Response } from "express";

export function sendSuccess<T>(
  response: Response,
  data: T,
  requestId: string,
  statusCode = 200,
): void {
  response.status(statusCode).json({ success: true, data, requestId });
}

export function sendPaginated<T>(
  response: Response,
  items: T[],
  pagination: { total: number; page: number; limit: number },
  requestId: string,
): void {
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.limit));
  response.status(200).json({
    success: true,
    data: { items },
    pagination: {
      total: pagination.total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages,
    },
    requestId,
  });
}
