import type { UserProfile } from "../types";

/**
 * Client-side UI guard for Command Center visibility and navigation.
 * Note: This does NOT replace backend RBAC on /api/v1/* endpoints, which
 * independently verify Bearer tokens and user roles on the server.
 */
export function isAuthorizedCommandCenterUser(
  user?: Partial<UserProfile> | null
): boolean {
  if (!user || user.isLoggedIn !== true) {
    return false;
  }
  return user.role === "official" || user.role === "admin";
}

export function resolveSafeAdminRole(
  user?: Partial<UserProfile> | null
): "official" | "admin" | "citizen" {
  if (!isAuthorizedCommandCenterUser(user)) {
    return "citizen";
  }
  return user!.role === "admin" ? "admin" : "official";
}
