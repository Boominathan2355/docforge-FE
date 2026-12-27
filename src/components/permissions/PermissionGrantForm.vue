<script setup lang="ts">
import { ref } from 'vue';
import type { GrantEffect, ResourceRole, ResourceType, SubjectType } from '@/types';
import type { NewPermissionGrant } from '@/stores/permissions.store';

const props = withDefaults(
  defineProps<{
    resourceType: ResourceType;
  }>(),
  {},
);

const emit = defineEmits<{
  (e: 'submit', grant: NewPermissionGrant): void;
}>();

const subjectType = ref<SubjectType>('user');
const subjectId = ref<string>('');
const role = ref<ResourceRole>('EDITOR');
const effect = ref<GrantEffect>('allow');

function handleSubmit(): void {
  const trimmed = subjectId.value.trim();
  if (!trimmed) return;

  emit('submit', {
    subjectType: subjectType.value,
    subjectId: trimmed,
    resourceType: props.resourceType,
    role: role.value,
    effect: effect.value,
  });

  subjectId.value = '';
}
</script>

<template>
  <form class="grant-form card" @submit.prevent="handleSubmit">
    <div class="grant-form__row">
      <label class="grant-form__field">
        <span>Subject Type</span>
        <select v-model="subjectType" class="field-select">
          <option value="user">User</option>
          <option value="group">Group</option>
        </select>
      </label>

      <label class="grant-form__field">
        <span>Subject ID</span>
        <input
          v-model="subjectId"
          type="text"
          class="field-input"
          placeholder="usr-1 or grp-engineering"
          required
        />
      </label>
    </div>

    <div class="grant-form__row">
      <label class="grant-form__field">
        <span>Role</span>
        <select v-model="role" class="field-select">
          <option value="VIEWER">VIEWER</option>
          <option value="EDITOR">EDITOR</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </label>

      <label class="grant-form__field">
        <span>Effect</span>
        <select v-model="effect" class="field-select">
          <option value="allow">Allow</option>
          <option value="deny">Deny</option>
        </select>
      </label>
    </div>

    <div class="grant-form__actions">
      <button type="submit" class="btn btn--primary btn--sm">Add Grant</button>
    </div>
  </form>
</template>

<style scoped>
.grant-form {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.grant-form__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.grant-form__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted-text);
}

.grant-form__actions {
  display: flex;
  justify-content: flex-end;
}
</style>
