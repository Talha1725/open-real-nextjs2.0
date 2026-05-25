import type { ReactNode } from "react";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResendVerificationPayload {
  email: string;
}

export interface ResetPasswordPayload {
  password: string;
  confirmPassword: string;
  token: string;
}

export type AuthRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

export type ApiErrorPayload = {
  message?: string | string[];
  reasons?: string[];
  error?: string;
  statusCode?: number;
  timestamp?: string;
  failedRules?: Array<{
    rule: string;
    reason: string;
  }>;
  checks?: Record<string, { passed: boolean; message: string }>;
};

export type AuthFormState = "idle" | "loading" | "success" | "error";

export type EmailVerificationState = "loading" | "success" | "error" | "no_token";



export type UserRole =
  | "VISITOR"
  | "REGISTERED"
  | "VERIFIED"
  | "ISSUER"
  | "ADMIN"
  | "SUPER_ADMIN";

export interface SafeUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  emailVerified: boolean;
  mfaEnabled: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type MfaChallenge = {
  requiresMfa: true;
  mfaToken: string;
  message?: string;
};

export type PendingMfaLogin = {
  mfaToken: string;
  message?: string;
};

export type LoginResponse =
  | { user: SafeUser }
  | MfaChallenge;

export interface RegisterResponse extends AuthTokens {
  user: SafeUser;
}

export interface MessageResponse {
  message: string;
}

export interface AuthContextType {
  user: SafeUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isVerified: boolean;
  isIssuer: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  login: (user: SafeUser) => void;
  updateUser: (updater: (prevUser: SafeUser | null) => SafeUser | null) => void;
  logout: () => Promise<void>;
}

export interface RoleGateProps {
  children: ReactNode;
  requiredRole?: UserRole | UserRole[];
  requiredFeature?: string;
  fallback?: ReactNode;
}

export interface RouteGuardProps {
  children: ReactNode;
  requiredRole?: UserRole | UserRole[];
  requiredFeature?: string;
  redirectUrl?: string;
}
