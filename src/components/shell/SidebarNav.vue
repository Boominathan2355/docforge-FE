<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

const auth = useAuthStore();
const workspace = useWorkspaceStore();

const isSuperAdmin = computed<boolean>(() => auth.role === 'SUPER_ADMIN');
const isAdminOrAbove = computed<boolean>(
  () => auth.role === 'SUPER_ADMIN' || auth.role === 'ADMIN',
);

onMounted(() => {
  if (auth.isAuthenticated && workspace.projects.length === 0) {
    void workspace.loadProjects();
  }
});
</script>

<template>
  <nav class="sidebar-nav" aria-label="Primary navigation">
    <div class="sidebar-nav__brand">
      <span class="sidebar-nav__logo" aria-hidden="true">§</span>
      <span class="sidebar-nav__title">DocForge</span>
    </div>

    <div class="sidebar-nav__section">
      <div class="sidebar-nav__heading">Workspace</div>
      <RouterLink to="/dashboard" class="sidebar-nav__link">Dashboard</RouterLink>
    </div>

    <div class="sidebar-nav__section">
      <div class="sidebar-nav__heading">Projects</div>
      <RouterLink
        v-for="project in workspace.projects"
        :key="project.id"
        :to="`/projects/${project.id}`"
        class="sidebar-nav__link"
        @click="workspace.selectProject(project.id)"
      >
        <span class="symbol-glyph" aria-hidden="true">▸</span>
        <span>{{ project.name }}</span>
      </RouterLink>
    </div>

    <div v-if="isAdminOrAbove" class="sidebar-nav__section">
      <div class="sidebar-nav__heading">Administration</div>
      <RouterLink v-if="isSuperAdmin" to="/admin" class="sidebar-nav__link">Admin Overview</RouterLink>
      <RouterLink v-if="isSuperAdmin" to="/admin/users" class="sidebar-nav__link">Users &amp; Roles</RouterLink>
      <RouterLink to="/admin/permissions" class="sidebar-nav__link">Permissions</RouterLink>
      <RouterLink v-if="isSuperAdmin" to="/admin/audit" class="sidebar-nav__link">Audit Log</RouterLink>
    </div>
  </nav>
</template>

<style scoped>
.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 14px 12px;
}

.sidebar-nav__brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
}

.sidebar-nav__logo {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  color: var(--accent-color-strong);
}

.sidebar-nav__title {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  color: var(--ink-color);
}

.sidebar-nav__section {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-nav__heading {
  padding: 0 8px 4px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted-text);
}

.sidebar-nav__link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-color);
  text-decoration: none;
}

.sidebar-nav__link:hover,
.sidebar-nav__link.router-link-active {
  background: var(--accent-soft);
  color: var(--accent-color-strong);
  font-weight: 600;
}
</style>
