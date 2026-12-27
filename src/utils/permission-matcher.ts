import type {
  HierarchyNode,
  PermissionGrant,
  PermissionResolution,
  PermissionResource,
  ResourceRole,
  User,
} from '@/types';

const ROLE_WEIGHT: Record<ResourceRole, number> = {
  VIEWER: 1,
  EDITOR: 2,
  ADMIN: 3,
};

function normalizeRole(role?: string | null): ResourceRole {
  const upper = String(role || 'VIEWER').toUpperCase();
  if (upper === 'ADMIN' || upper === 'EDITOR' || upper === 'VIEWER') {
    return upper;
  }
  return 'VIEWER';
}

function actionToRequiredRole(action?: string | null): ResourceRole {
  const lower = String(action || 'view').toLowerCase();
  if (lower === 'view' || lower === 'read' || lower === 'viewer') return 'VIEWER';
  if (lower === 'edit' || lower === 'write' || lower === 'editor') return 'EDITOR';
  return 'ADMIN';
}

/**
 * Precedence: SUPER_ADMIN > explicit deny > nearest ancestor grant > global role default > deny
 */
export function resolveEffectivePermission(
  user: User | null | undefined,
  resource: PermissionResource | null | undefined,
  grants: PermissionGrant[] = [],
): PermissionResolution {
  if (!user) {
    return { allowed: false, effectiveRole: null, reason: 'UNAUTHENTICATED' };
  }

  if (String(user.role).toUpperCase() === 'SUPER_ADMIN') {
    return { allowed: true, effectiveRole: 'ADMIN', reason: 'SUPER_ADMIN_BYPASS' };
  }

  const requiredRole = actionToRequiredRole(resource?.action || 'view');
  const chain: HierarchyNode[] = Array.isArray(resource?.chain)
    ? resource.chain
    : [{ type: resource?.type || 'page', id: resource?.id ?? '' }];

  const userGroups = new Set((user.groupIds || []).map(String));
  const matchesSubject = (g: PermissionGrant): boolean =>
    g.subjectType === 'user'
      ? String(g.subjectId) === String(user.id)
      : userGroups.has(String(g.subjectId));

  for (const node of chain) {
    const levelGrants = grants
      .filter(
        (g) => g.resourceType === node.type && String(g.resourceId) === String(node.id),
      )
      .filter(matchesSubject);

    if (levelGrants.length === 0) continue;

    const blockingDeny = levelGrants.find(
      (g) =>
        g.effect === 'deny' &&
        ROLE_WEIGHT[requiredRole] >= ROLE_WEIGHT[normalizeRole(g.role)],
    );

    if (blockingDeny) {
      return {
        allowed: false,
        effectiveRole: null,
        reason: 'EXPLICIT_DENY',
        matchedLevel: node.type,
      };
    }

    const allows = levelGrants.filter((g) => g.effect === 'allow');
    if (allows.length === 0) continue;

    let highestRole: ResourceRole = 'VIEWER';
    let maxWeight = 0;
    for (const grant of allows) {
      const normalized = normalizeRole(grant.role);
      if (ROLE_WEIGHT[normalized] > maxWeight) {
        maxWeight = ROLE_WEIGHT[normalized];
        highestRole = normalized;
      }
    }

    if (ROLE_WEIGHT[highestRole] >= ROLE_WEIGHT[requiredRole]) {
      return {
        allowed: true,
        effectiveRole: highestRole,
        reason: node.type === chain[0]?.type ? 'EXPLICIT_GRANT' : 'INHERITED_GRANT',
        matchedLevel: node.type,
      };
    }

    return {
      allowed: false,
      effectiveRole: highestRole,
      reason: 'INSUFFICIENT_ROLE',
      matchedLevel: node.type,
    };
  }

  return { allowed: false, effectiveRole: null, reason: 'NO_MATCHING_GRANT' };
}
