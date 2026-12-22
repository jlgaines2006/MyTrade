import { AuthResponse, LoginCredentials, UserProfile } from "../models/user";
import { userApiRequest } from "./apiUserServiceClient.ts";

export interface IAuthService {
  login(credentials: LoginCredentials): Promise<string>;
  getProfile(token: string): Promise<UserProfile>;
}

/**
 * Handles user authentication and profile lookup against trader-service.
 */
export const authService: IAuthService = {
  async login(credentials: LoginCredentials): Promise<string> {
    const result = await userApiRequest<AuthResponse>("/users/authenticate", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    return result.token;
  },

  async getProfile(token: string): Promise<UserProfile> {
    return userApiRequest<UserProfile>("/users", { method: "GET" }, token);
  },
};
