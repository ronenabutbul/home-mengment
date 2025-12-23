import { remult } from 'remult';
import { UserRole } from '../entities/User';

export function isAdmin(): boolean {
  // If no user context, allow (for service-level operations)
  if (!remult.user) return true;
  return remult.user?.roles?.includes(UserRole.SuperAdmin) || false;
}

export function isCommitteeMember(): boolean {
  return (
    remult.user?.roles?.includes(UserRole.CommitteeMember) ||
    remult.user?.roles?.includes(UserRole.Treasurer) ||
    remult.user?.roles?.includes(UserRole.SuperAdmin) ||
    false
  );
}

export function isTreasurer(): boolean {
  return (
    remult.user?.roles?.includes(UserRole.Treasurer) ||
    remult.user?.roles?.includes(UserRole.SuperAdmin) ||
    false
  );
}

export function isOwner(): boolean {
  return remult.user?.roles?.includes(UserRole.Owner) || false;
}

export function hasRole(role: UserRole): boolean {
  return remult.user?.roles?.includes(role) || false;
}

export function isAuthenticated(): boolean {
  return !!remult.user;
}

/**
 * Get the committee ID of the current user
 * @returns The committee ID or undefined if user is not a committee member
 */
export function getUserCommitteeId(): string | undefined {
  if (!remult.user) {
    return undefined;
  }
  const committeeId = (remult.user as any).committeeId;
  return committeeId;
}

/**
 * Check if the current user belongs to a specific committee
 * @param committeeId The committee ID to check
 * @returns True if user belongs to the committee or is admin
 */
export function belongsToCommittee(committeeId: string): boolean {
  if (!committeeId) return false;
  if (isAdmin()) return true;
  const userCommitteeId = getUserCommitteeId();
  return userCommitteeId === committeeId;
}

