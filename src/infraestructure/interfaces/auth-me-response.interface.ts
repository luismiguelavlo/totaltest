/** Respuestas del endpoint /api/auth/me */

export interface AuthMeUserData {
  id: string;
  email: string;
  name: string;
  role?: string;
  phone?: string;
  avatar?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthMeSuccessResponse {
  success: true;
  data: AuthMeUserData;
  message?: string;
}

export interface AuthMeErrorResponse {
  success: false;
  error: string;
  code?: string;
}

export type AuthMeResponse = AuthMeSuccessResponse | AuthMeErrorResponse;

export const isAuthMeSuccessResponse = (
  response: AuthMeResponse
): response is AuthMeSuccessResponse => response.success === true && 'data' in response;


