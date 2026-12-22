import type {
  User,
  UserProfile,
} from "../../../backend/backend-models/user.model";

export type { User, UserProfile };

export type LoginCredentials = Pick<User, "emailAddress" | "password">;

export interface AuthResponse {
  token: string;
}
