import { remult } from 'remult';
import { BusinessRole } from '../entities/BusinessRole';
import { CommitteeRole } from '../entities/CommitteeRole';
import { pool } from '../remult.config';

export function isAdmin(): boolean {
  // If no user context, allow (for service-level operations)
  if (!remult.user) return true;
  // Check if user has SuperAdmin role in any business or committee
  // For now, we'll check via database query if needed
  return false; // Will be implemented based on user_businesses and user_committees
}

export function isCommitteeMember(): boolean {
  if (!remult.user) return false;
  const userCommitteeId = getUserCommitteeId();
  return !!userCommitteeId;
}

export function isTreasurer(): boolean {
  if (!remult.user) return false;
  const userCommitteeId = getUserCommitteeId();
  if (!userCommitteeId) return false;
  // Check if user has Treasurer role in current committee
  return hasCommitteeRole(userCommitteeId, CommitteeRole.Treasurer) || hasCommitteeRole(userCommitteeId, CommitteeRole.Admin);
}

export function isOwner(): boolean {
  if (!remult.user) return false;
  const userCommitteeId = getUserCommitteeId();
  if (!userCommitteeId) return false;
  return hasCommitteeRole(userCommitteeId, CommitteeRole.Owner);
}

/**
 * Check if user has a specific role in a committee
 */
export async function hasCommitteeRole(committeeId: string, role: CommitteeRole): Promise<boolean> {
  if (!remult.user || !committeeId) return false;
  if (isAdmin()) return true;
  
  try {
    const result = await pool.query(
      'SELECT role FROM user_committees WHERE user_id = $1 AND committee_id = $2 AND is_active = true',
      [remult.user.id, committeeId]
    );
    if (result.rows.length === 0) return false;
    const userRole = result.rows[0].role;
    if (role === CommitteeRole.Admin) return userRole === CommitteeRole.Admin;
    if (role === CommitteeRole.Treasurer) return userRole === CommitteeRole.Treasurer || userRole === CommitteeRole.Admin;
    if (role === CommitteeRole.CommitteeMember) return [CommitteeRole.CommitteeMember, CommitteeRole.Treasurer, CommitteeRole.Admin].includes(userRole as CommitteeRole);
    return userRole === role;
  } catch (error) {
    console.error('Error checking committee role:', error);
    return false;
  }
}

/**
 * Check if user has a specific role in a business
 */
export async function hasBusinessRole(businessId: string, role: BusinessRole): Promise<boolean> {
  if (!remult.user || !businessId) return false;
  if (isAdmin()) return true;
  
  try {
    const result = await pool.query(
      'SELECT role FROM user_businesses WHERE user_id = $1 AND business_id = $2 AND is_active = true',
      [remult.user.id, businessId]
    );
    if (result.rows.length === 0) return false;
    const userRole = result.rows[0].role;
    if (role === BusinessRole.Owner) return userRole === BusinessRole.Owner;
    if (role === BusinessRole.Accountant) return [BusinessRole.Accountant, BusinessRole.Manager, BusinessRole.Owner].includes(userRole as BusinessRole);
    if (role === BusinessRole.Manager) return [BusinessRole.Manager, BusinessRole.Owner].includes(userRole as BusinessRole);
    return userRole === role;
  } catch (error) {
    console.error('Error checking business role:', error);
    return false;
  }
}

export function isBusinessOwner(businessId: string): boolean {
  if (!remult.user || !businessId) return false;
  if (isAdmin()) return true;
  // Check if user is admin of the business
  return false; // Will be checked via database
}

export function isBusinessMember(businessId: string, user?: any): boolean {
  // Use provided user or fallback to remult.user
  const currentUser = user || remult.user;
  if (!currentUser || !businessId) return false;
  if (isAdmin()) return true;
  const userBusinessId = (currentUser as any).currentBusinessId;
  // Check if user's current business matches, or if businessId is empty string (for insert checks)
  if (businessId === '') return !!userBusinessId;
  return userBusinessId === businessId;
}

export function isBusinessAccountant(businessId: string): boolean {
  if (!remult.user || !businessId) return false;
  if (isAdmin()) return true;
  // Will be checked via hasBusinessRole
  return false;
}

export function isAuthenticated(): boolean {
  const isAuth = !!remult.user;
  if (process.env.NODE_ENV === 'development') {
    console.log('[isAuthenticated] remult.user exists:', isAuth, 'remult.user:', remult.user ? JSON.stringify(remult.user, null, 2) : 'null');
  }
  return isAuth;
}

/**
 * Get the business ID of the current user (from current_business_id)
 * @returns The business ID or undefined if user has no current business
 */
export function getUserBusinessId(): string | undefined {
  if (!remult.user) {
    if (process.env.NODE_ENV === 'development') {
      console.log('[getUserBusinessId] No remult.user');
    }
    return undefined;
  }
  const businessId = (remult.user as any).currentBusinessId;
  if (process.env.NODE_ENV === 'development') {
    console.log('[getUserBusinessId] remult.user exists, currentBusinessId:', businessId, 'remult.user keys:', Object.keys(remult.user || {}));
  }
  return businessId || undefined; // Convert null to undefined
}

/**
 * Get the committee ID of the current user (from current_committee_id)
 * @returns The committee ID or undefined if user has no current committee
 */
export function getUserCommitteeId(): string | undefined {
  if (!remult.user) {
    return undefined;
  }
  const committeeId = (remult.user as any).currentCommitteeId;
  return committeeId;
}

/**
 * Check if the current user belongs to a specific business (sync version for Remult)
 * Note: This only checks current_business_id. For full check, use custom routes.
 * @param businessId The business ID to check
 * @returns True if user belongs to the business or is admin
 */
export function belongsToBusiness(businessId: string): boolean {
  if (!businessId) return false;
  if (isAdmin()) return true;
  const userBusinessId = getUserBusinessId();
  return userBusinessId === businessId;
}

/**
 * Check if the current user belongs to a specific committee (sync version for Remult)
 * Note: This only checks current_committee_id. For full check, use custom routes.
 * @param committeeId The committee ID to check
 * @returns True if user belongs to the committee or is admin
 */
export function belongsToCommittee(committeeId: string): boolean {
  if (!committeeId) return false;
  if (isAdmin()) return true;
  const userCommitteeId = getUserCommitteeId();
  return userCommitteeId === committeeId;
}

