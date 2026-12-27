import type { ResourceRole, ResourceType } from './domain';

export type PermissionAction =
  | 'view'
  | 'read'
  | 'edit'
  | 'write'
  | 'delete'
  | 'manage'
  | 'admin';

export interface HierarchyNode {
  type: ResourceType;
  id: string;
}

export interface PermissionResource {
  type: ResourceType;
  id: string;
  action?: PermissionAction;
  chain?: HierarchyNode[];
}

export type PermissionResolutionReason =
  | 'UNAUTHENTICATED'
  | 'SUPER_ADMIN_BYPASS'
  | 'EXPLICIT_DENY'
  | 'EXPLICIT_GRANT'
  | 'INHERITED_GRANT'
  | 'INSUFFICIENT_ROLE'
  | 'NO_MATCHING_GRANT';

export interface PermissionResolution {
  allowed: boolean;
  effectiveRole: ResourceRole | null;
  reason: PermissionResolutionReason;
  matchedLevel?: ResourceType;
}
