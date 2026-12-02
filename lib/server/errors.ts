import type { ErrorCode } from '@/lib/types';

export class ApiError extends Error {
  constructor(public code: ErrorCode, public status: number, message: string) {
    super(message);
  }
}
