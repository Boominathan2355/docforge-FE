<script setup lang="ts">
import { computed } from 'vue';
import type { GlobalRole, ResourceRole } from '@/types';

const props = defineProps<{
  role: GlobalRole | ResourceRole | string;
}>();

const normalizedRole = computed<string>(() => String(props.role || 'VIEWER').toUpperCase());

const isElevated = computed<boolean>(
  () => normalizedRole.value === 'SUPER_ADMIN' || normalizedRole.value === 'ADMIN',
);
</script>

<template>
  <span class="chip" :class="{ 'chip--accent': isElevated }">
    {{ normalizedRole.replace('_', ' ') }}
  </span>
</template>
