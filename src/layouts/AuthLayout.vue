<script setup lang="ts">
withDefaults(
  defineProps<{
    badge?: string;
  }>(),
  {
    badge: 'Governance',
  },
);
</script>

<template>
  <div class="auth-layout">
    <div class="auth-layout__card">
      <div class="auth-layout__brand">
        <span class="auth-layout__title">§ DocForge</span>
        <span class="chip chip--accent">{{ badge }}</span>
      </div>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg-color);
}

.auth-layout__card {
  width: 100%;
  max-width: 420px;
  background: var(--panel-color);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.auth-layout__brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.auth-layout__title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
}
</style>
