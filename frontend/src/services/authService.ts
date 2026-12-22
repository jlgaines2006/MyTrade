import { AuthResponse, LoginCredentials, UserProfile } from "../models/user";
import { apiRequest } from "./apiClient";

export interface IAuthService {
  login(credentials: LoginCredentials): Promise<string>;
  getProfile(token: string): Promise<UserProfile>;
}

/**
 * Handles user authentication and profile lookup against trader-service.
 */
export const authService: IAuthService = {
  async login(credentials: LoginCredentials): Promise<string> {
    const result = await apiRequest<AuthResponse>("/users/authenticate", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    return result.token;
  },

  async getProfile(token: string): Promise<UserProfile> {
    return apiRequest<UserProfile>("/users", { method: "GET" }, token);
  },
};
