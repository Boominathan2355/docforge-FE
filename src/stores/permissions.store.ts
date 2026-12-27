import { reactive } from 'vue';
import { defineStore } from 'pinia';
import type { HierarchyNode, PermissionGrant, ResourceRole } from '@/types';
import { usePermissionResolver } from '@/composables/usePermissionResolver';
import { apiFetch } from '@/utils/api-client';
import { useAuthStore } from './auth.store';

export interface EffectivePermissionSummary {
  allowed: boolean;
  role: ResourceRole;
}

export type NewPermissionGrant = Omit<PermissionGrant, 'id' | 'resourceId'> & {
  resourceId?: string;
};

export const usePermissionsStore = defineStore('permissions', () => {
  const grantsByResource = reactive<Record<string, PermissionGrant[]>>({});
  const effectiveByPage = reactive<Record<string, EffectivePermissionSummary>>({});
  const resolver = usePermissionResolver();

  async function loadGrants(
    resourceId: string,
    resourceType?: PermissionGrant['resourceType'],
  ): Promise<PermissionGrant[]> {
    if (!resourceId) return [];
    if (resourceType) {
      const data = await apiFetch<{ grants?: Array<PermissionGrant & { _id?: string }> }>(
        `/api/admin/grants?resourceType=${encodeURIComponent(resourceType)}&resourceId=${encodeURIComponent(resourceId)}`,
      );
      grantsByResource[resourceId] = Array.isArray(data.grants)
        ? data.grants.map((g) => ({
            ...g,
            id: g.id || String(g._id || ''),
            role: String(g.role || 'VIEWER').toUpperCase() as ResourceRole,
          }))
        : [];
    } else if (!grantsByResource[resourceId]) {
      grantsByResource[resourceId] = [];
    }
    return grantsByResource[resourceId];
  }

  async function addGrant(
    resourceId: string,
    grant: NewPermissionGrant,
  ): Promise<PermissionGrant> {
    const data = await apiFetch<{ grant?: PermissionGrant & { _id?: string } }>(
      '/api/admin/grants',
      {
        method: 'POST',
        body: JSON.stringify({
          subjectType: grant.subjectType,
          subjectId: grant.subjectId,
          resourceType: grant.resourceType,
          resourceId,
          role: grant.role.toLowerCase(),
          effect: grant.effect,
        }),
      },
    );
    if (!data.grant) {
      throw new Error('Failed to save permission grant');
    }

    const created: PermissionGrant = {
      ...data.grant,
      id: data.grant.id || String(data.grant._id || ''),
      role: String(data.grant.role || grant.role).toUpperCase() as ResourceRole,
    };
    const list = grantsByResource[resourceId] || (grantsByResource[resourceId] = []);
    const existingIdx = list.findIndex(
      (item) =>
        item.id === created.id ||
        (item.subjectType === created.subjectType &&
          item.subjectId === created.subjectId &&
          item.resourceType === created.resourceType),
    );
    if (existingIdx >= 0) {
      list[existingIdx] = created;
    } else {
      list.unshift(created);
    }
    return created;
  }

  async function removeGrant(resourceId: string, grantId: string): Promise<void> {
    await apiFetch(`/api/admin/grants/${grantId}`, { method: 'DELETE' });
    const list = grantsByResource[resourceId];
    if (!list) return;
    grantsByResource[resourceId] = list.filter((g) => g.id !== grantId);
  }

  function resolveEffective(
    pageId: string,
    chain?: HierarchyNode[],
  ): EffectivePermissionSummary {
    const auth = useAuthStore();
    const allGrants = Object.values(grantsByResource).flat();
    const allowed = resolver.can(
      auth.user,
      'view',
      { type: 'page', id: pageId, chain },
      allGrants,
    );
    effectiveByPage[pageId] = {
      allowed,
      role: resolver.effectiveRole.value || 'VIEWER',
    };
    return effectiveByPage[pageId];
  }

  return {
    grantsByResource,
    effectiveByPage,
    loadGrants,
    addGrant,
    removeGrant,
    resolveEffective,
  };
});
