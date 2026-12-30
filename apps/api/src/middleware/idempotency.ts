import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export function idempotency(req: Request, _res: Response, next: NextFunction) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const provided = req.header('Idempotency-Key');
    req.idempotencyKey = provided || randomUUID();
  }
  next();
}
