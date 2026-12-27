import { reactive } from 'vue';
import { defineStore } from 'pinia';
import type { HierarchyNode, PermissionGrant, ResourceRole } from '@/types';
import { usePermissionResolver } from '@/composables/usePermissionResolver';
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

  function loadGrants(
    resourceId: string,
    initialGrants: PermissionGrant[] = [],
  ): PermissionGrant[] {
    if (!grantsByResource[resourceId]) {
      grantsByResource[resourceId] = initialGrants.length ? [...initialGrants] : [];
    }
    return grantsByResource[resourceId];
  }

  async function addGrant(
    resourceId: string,
    grant: NewPermissionGrant,
  ): Promise<PermissionGrant> {
    const auth = useAuthStore();
    const response = await fetch('/api/admin/grants', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
      },
      body: JSON.stringify({
        subjectType: grant.subjectType,
        subjectId: grant.subjectId,
        resourceType: grant.resourceType,
        resourceId,
        role: grant.role.toLowerCase(),
        effect: grant.effect,
      }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      grant?: PermissionGrant & { _id?: string };
      message?: string;
    };
    if (!response.ok || !data.grant) {
      throw new Error(data.message || 'Failed to add permission grant');
    }

    const created: PermissionGrant = {
      ...data.grant,
      id: data.grant.id || String(data.grant._id || ''),
    };
    const list = grantsByResource[resourceId] || (grantsByResource[resourceId] = []);
    list.push(created);
    return created;
  }

  async function removeGrant(resourceId: string, grantId: string): Promise<void> {
    const auth = useAuthStore();
    const response = await fetch(`/api/admin/grants/${grantId}`, {
      method: 'DELETE',
      headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      throw new Error(data.message || 'Failed to revoke permission grant');
    }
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
