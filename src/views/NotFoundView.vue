<script setup lang="ts">
import AuthLayout from '@/layouts/AuthLayout.vue';
</script>

<template>
  <AuthLayout badge="404">
    <div class="not-found">
      <h1 class="not-found__title">Page not found</h1>
      <p class="not-found__desc">
        The requested workspace route does not exist or has been moved.
      </p>
      <RouterLink to="/dashboard" class="btn btn--primary">
        Return to Dashboard
      </RouterLink>
    </div>
  </AuthLayout>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.not-found__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 20px;
}

.not-found__desc {
  margin: 0;
  font-size: 13.5px;
  color: var(--muted-text);
  line-height: 1.5;
}
</style>
