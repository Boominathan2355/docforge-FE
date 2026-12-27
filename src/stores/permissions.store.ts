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
      const auth = useAuthStore();
      grantsByResource[resourceId] = initialGrants.length
        ? [...initialGrants]
        : [
            {
              id: 'gr-1',
              subjectType: 'user',
              subjectId: auth.user?.id || 'usr-1',
              resourceType: 'page',
              resourceId,
              role: 'EDITOR',
              effect: 'allow',
            },
          ];
    }
    return grantsByResource[resourceId];
  }

  function addGrant(resourceId: string, grant: NewPermissionGrant): PermissionGrant {
    const list = grantsByResource[resourceId] || (grantsByResource[resourceId] = []);
    const created: PermissionGrant = {
      id: `gr-${Date.now()}`,
      resourceId,
      ...grant,
    };
    list.push(created);
    return created;
  }

  function removeGrant(resourceId: string, grantId: string): void {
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
