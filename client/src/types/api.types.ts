// ─────────────────────────────────────────
// mirrors successResponse() on the backend
// ─────────────────────────────────────────
export interface ApiResponse<T = null> {
  success: true;
  message: string;
  data: T | null;
}

// ─────────────────────────────────────────
// mirrors errorResponse() on the backend
// ─────────────────────────────────────────
export interface ApiErrorResponse {
  success: false;
  message: string;
  error: string | null; // only populated in development, null in production
}

// ─────────────────────────────────────────
// union — any response from your backend
// is either success or error
// ─────────────────────────────────────────
export type ApiResult<T = null> = ApiResponse<T> | ApiErrorResponse;