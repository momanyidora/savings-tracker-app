export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        displayCurrency: string;
      };
      idempotencyKey?: string;
    }
  }
}
