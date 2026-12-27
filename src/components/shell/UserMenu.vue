<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import RoleBadge from './RoleBadge.vue';

const auth = useAuthStore();
const router = useRouter();
const menuOpen = ref<boolean>(false);

const initials = computed<string>(() => {
  const name = auth.user?.name || 'User';
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
});

function handleLogout(): void {
  menuOpen.value = false;
  auth.logout();
  void router.push({ name: 'login' });
}
</script>

<template>
  <div class="user-menu">
    <button
      type="button"
      class="user-menu__trigger"
      :aria-expanded="menuOpen"
      aria-haspopup="menu"
      @click="menuOpen = !menuOpen"
    >
      <span class="user-menu__avatar" aria-hidden="true">{{ initials }}</span>
      <span class="user-menu__name">{{ auth.user?.name || 'Guest' }}</span>
      <RoleBadge :role="auth.role" />
      <span class="symbol-glyph" aria-hidden="true">▾</span>
    </button>

    <div v-if="menuOpen" class="user-menu__dropdown card" role="menu">
      <div class="user-menu__meta">
        <div class="user-menu__meta-name">{{ auth.user?.name || 'Guest' }}</div>
        <div class="user-menu__meta-email">{{ auth.user?.email || 'signed-out' }}</div>
      </div>
      <div class="user-menu__divider" />
      <button type="button" class="user-menu__item" role="menuitem" @click="handleLogout">
        Sign out
      </button>
    </div>
  </div>
</template>

<style scoped>
.user-menu {
  position: relative;
}

.user-menu__trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--border-color);
  background: var(--panel-color);
  border-radius: var(--radius-sm);
  padding: 4px 8px;
  cursor: pointer;
  font-size: 12.5px;
}

.user-menu__trigger:hover {
  border-color: var(--accent-color);
}

.user-menu__avatar {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-color-strong);
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.user-menu__name {
  font-weight: 600;
  color: var(--ink-color);
}

.user-menu__dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  min-width: 210px;
  padding: 8px;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.user-menu__meta {
  padding: 4px 6px;
}

.user-menu__meta-name {
  font-size: 13px;
  font-weight: 700;
}

.user-menu__meta-email {
  font-size: 12px;
  color: var(--muted-text);
}

.user-menu__divider {
  height: 1px;
  background: var(--border-color);
}

.user-menu__item {
  width: 100%;
  text-align: left;
  border: none;
  background: transparent;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.user-menu__item:hover {
  background: var(--surface-subtle);
}
</style>
