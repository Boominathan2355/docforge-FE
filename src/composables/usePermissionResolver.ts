import { ref } from 'vue';
import type {
  PermissionAction,
  PermissionGrant,
  PermissionResolution,
  PermissionResource,
  ResourceRole,
  User,
} from '@/types';
import { resolveEffectivePermission } from '@/utils/permission-matcher';

export interface PermissionError extends Error {
  code: 'FORBIDDEN';
}

export function usePermissionResolver(grantsSource: PermissionGrant[] = []) {
  const effectiveRole = ref<ResourceRole | null>(null);

  function can(
    user: User | null | undefined,
    action: PermissionAction,
    resource: PermissionResource,
    grants: PermissionGrant[] = grantsSource,
  ): boolean {
    const res = resolveEffectivePermission(user, { ...resource, action }, grants);
    effectiveRole.value = res.effectiveRole;
    return res.allowed;
  }

  function assertCan(
    user: User | null | undefined,
    action: PermissionAction,
    resource: PermissionResource,
    grants: PermissionGrant[] = grantsSource,
  ): PermissionResolution {
    const res = resolveEffectivePermission(user, { ...resource, action }, grants);
    effectiveRole.value = res.effectiveRole;
    if (!res.allowed) {
      const error = new Error(
        `Insufficient permissions for ${action} on ${resource?.type || 'resource'}`,
      ) as PermissionError;
      error.code = 'FORBIDDEN';
      throw error;
    }
    return res;
  }

  return {
    can,
    assertCan,
    effectiveRole,
  };
}
