<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import SkeletonLoader from '@/components/common/SkeletonLoader.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Space } from '@/types';

const router = useRouter();
const auth = useAuthStore();
const workspace = useWorkspaceStore();
const toast = useToast();

const canCreateProject = computed<boolean>(
  () => auth.role === 'SUPER_ADMIN' || auth.role === 'ADMIN',
);

const showProjectForm = ref<boolean>(false);
const newProjectName = ref<string>('');
const newProjectDesc = ref<string>('');
const creatingProject = ref<boolean>(false);

async function submitCreateProject(): Promise<void> {
  if (!newProjectName.value.trim()) {
    toast.push('Project name is required', 'error');
    return;
  }
  creatingProject.value = true;
  try {
    const created = await workspace.createProject({
      name: newProjectName.value,
      description: newProjectDesc.value,
    });
    newProjectName.value = '';
    newProjectDesc.value = '';
    showProjectForm.value = false;
    toast.push(`Project "${created.name}" created`, 'success');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to create project', 'error');
  } finally {
    creatingProject.value = false;
  }
}

async function openSpace(space: Space): Promise<void> {
  try {
    const nodes = await workspace.loadPageTree(space.id);
    const projId = workspace.currentProjectId || workspace.projects[0]?.id || 'default';
    const prodId = space.productId || workspace.currentProductId || workspace.products[0]?.id || 'default';
    if (nodes.length > 0) {
      await router.push(`/projects/${projId}/products/${prodId}/pages/${nodes[0].id}`);
      return;
    }
    if (canCreateProject.value) {
      const created = await workspace.createPage({
        title: `${space.name} Overview`,
        spaceId: space.id,
        createdBy: auth.user?.name || auth.user?.username || 'User',
      });
      await router.push(`/projects/${projId}/products/${prodId}/pages/${created.id}`);
      return;
    }
    toast.push('No pages in this space yet', 'info');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Unable to open space', 'error');
  }
}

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
          <div class="dashboard__section-title">
            <h2 class="dashboard__heading">Projects</h2>
            <span class="chip">{{ workspace.projects.length }} active</span>
          </div>
          <button
            v-if="canCreateProject"
            type="button"
            class="btn btn--primary btn--sm"
            @click="showProjectForm = !showProjectForm"
          >
            {{ showProjectForm ? 'Cancel' : '+ New Project' }}
          </button>
        </div>

        <form
          v-if="showProjectForm && canCreateProject"
          class="dashboard__create-form card"
          @submit.prevent="submitCreateProject"
        >
          <input
            v-model="newProjectName"
            type="text"
            class="input"
            placeholder="Project name"
            required
          />
          <input
            v-model="newProjectDesc"
            type="text"
            class="input"
            placeholder="Description (optional)"
          />
          <button type="submit" class="btn btn--primary btn--sm" :disabled="creatingProject">
            {{ creatingProject ? 'Creating…' : 'Create Project' }}
          </button>
        </form>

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

        <EmptyState
          v-if="workspace.spaces.length === 0"
          title="No spaces yet"
          description="Open a project and product to create a documentation space."
        />

        <div v-else class="dashboard__grid">
          <button
            v-for="space in workspace.spaces"
            :key="space.id"
            type="button"
            class="dashboard__card dashboard__card-btn card"
            @click="openSpace(space)"
          >
            <div class="dashboard__card-top">
              <strong>{{ space.name }}</strong>
              <span class="chip chip--accent">{{ space.key }}</span>
            </div>
            <p class="dashboard__card-desc">
              {{ space.isCompanyDoc ? 'Organization-wide governance space' : 'Product documentation space' }}
            </p>
          </button>
        </div>
      </section>
    </div>
  </AppLayout>
</template>

<style scoped>
.dashboard {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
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

.dashboard__section-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dashboard__create-form {
  display: grid;
  grid-template-columns: 1fr 1.4fr auto;
  gap: 10px;
  padding: 14px;
  align-items: center;
}

.dashboard__card-btn {
  text-align: left;
  cursor: pointer;
  background: var(--surface-color);
  font: inherit;
}

@media (max-width: 720px) {
  .dashboard__create-form {
    grid-template-columns: 1fr;
  }
}
</style>
