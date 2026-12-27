<script setup lang="ts">
import { onMounted } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import SkeletonLoader from '@/components/common/SkeletonLoader.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

const auth = useAuthStore();
const workspace = useWorkspaceStore();

onMounted(() => {
  void workspace.loadProjects();
  void workspace.loadProducts();
  void workspace.loadSpaces();
});
</script>

<template>
  <AppLayout :breadcrumbs="[{ label: 'DocForge' }, { label: 'Dashboard' }]">
    <div class="dashboard">
      <header class="dashboard__hero card">
        <div>
          <h1 class="dashboard__title">Welcome back, {{ auth.user?.name || 'Member' }}</h1>
          <p class="dashboard__subtitle">
            Structured documentation across projects, products, and governed spaces.
          </p>
        </div>
        <RoleBadge :role="auth.role" />
      </header>

      <section class="dashboard__section">
        <div class="dashboard__section-head">
          <h2 class="dashboard__heading">Projects</h2>
          <span class="chip">{{ workspace.projects.length }} active</span>
        </div>

        <SkeletonLoader v-if="workspace.loading" :lines="3" />

        <EmptyState
          v-else-if="workspace.projects.length === 0"
          title="No projects available"
          description="Projects assigned to your account or groups will appear here."
        />

        <div v-else class="dashboard__grid">
          <RouterLink
            v-for="project in workspace.projects"
            :key="project.id"
            :to="`/projects/${project.id}`"
            class="dashboard__card card"
            @click="workspace.selectProject(project.id)"
          >
            <div class="dashboard__card-top">
              <strong>{{ project.name }}</strong>
              <span class="chip">{{ project.memberCount ?? 1 }} members</span>
            </div>
            <p class="dashboard__card-desc">{{ project.description || 'No description provided.' }}</p>
            <span class="dashboard__card-meta">Owner: {{ project.ownerName || 'Platform Team' }}</span>
          </RouterLink>
        </div>
      </section>

      <section class="dashboard__section">
        <div class="dashboard__section-head">
          <h2 class="dashboard__heading">Recent Spaces</h2>
        </div>

        <div class="dashboard__grid">
          <RouterLink
            v-for="space in workspace.spaces"
            :key="space.id"
            :to="`/projects/${workspace.currentProjectId}/products/${space.productId || workspace.currentProductId}/pages/pg-rbac`"
            class="dashboard__card card"
          >
            <div class="dashboard__card-top">
              <strong>{{ space.name }}</strong>
              <span class="chip chip--accent">{{ space.key }}</span>
            </div>
            <p class="dashboard__card-desc">
              {{ space.isCompanyDoc ? 'Organization-wide governance space' : 'Product documentation space' }}
            </p>
          </RouterLink>
        </div>
      </section>
    </div>
  </AppLayout>
</template>

<style scoped>
.dashboard {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1120px;
}

.dashboard__hero {
  padding: 20px 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.dashboard__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
}

.dashboard__subtitle {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--muted-text);
}

.dashboard__section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dashboard__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dashboard__heading {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.dashboard__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.dashboard__card {
  padding: 16px;
  text-decoration: none;
  color: var(--ink-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.12s ease;
}

.dashboard__card:hover {
  border-color: var(--accent-color);
}

.dashboard__card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dashboard__card-desc {
  margin: 0;
  font-size: 13px;
  color: var(--muted-text);
  line-height: 1.5;
}

.dashboard__card-meta {
  font-size: 11.5px;
  color: var(--muted-text);
}
</style>
