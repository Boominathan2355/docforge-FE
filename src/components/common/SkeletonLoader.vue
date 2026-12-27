<script setup lang="ts">
withDefaults(
  defineProps<{
    lines?: number;
    height?: string;
  }>(),
  {
    lines: 3,
    height: '14px',
  },
);
</script>

<template>
  <div class="skeleton-loader" role="status" aria-label="Loading content">
    <span
      v-for="idx in lines"
      :key="idx"
      class="skeleton-loader__bar"
      :style="{
        height,
        width: idx === lines ? '68%' : '100%',
      }"
    />
  </div>
</template>

<style scoped>
.skeleton-loader {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skeleton-loader__bar {
  display: block;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
  animation: skeleton-pulse 1.4s ease-in-out infinite;
}

@keyframes skeleton-pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}
</style>
