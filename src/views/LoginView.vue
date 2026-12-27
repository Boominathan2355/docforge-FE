<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const mode = ref<'login' | 'bootstrap'>('login');
const name = ref<string>('');
const email = ref<string>('');
const password = ref<string>('');
const showPassword = ref<boolean>(false);
const submitting = ref<boolean>(false);
const errorMessage = ref<string>('');

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  if (!email.value.trim() || !password.value.trim()) {
    errorMessage.value = 'Email and password are required.';
    return;
  }

  if (mode.value === 'bootstrap' && !name.value.trim()) {
    errorMessage.value = 'Full name is required to create Super Admin.';
    return;
  }

  submitting.value = true;
  try {
    if (mode.value === 'bootstrap') {
      await auth.bootstrapSuperAdmin({
        name: name.value.trim(),
        email: email.value.trim(),
        password: password.value,
      });
    } else {
      await auth.login({ email: email.value.trim(), password: password.value });
    }
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard';
    await router.push(redirect);
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Authentication failed.';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AuthLayout :badge="mode === 'bootstrap' ? 'Super Admin Setup' : 'Sign In'">
    <div class="login-tabs" role="tablist" aria-label="Authentication mode">
      <button
        type="button"
        role="tab"
        class="login-tabs__btn"
        :class="{ 'login-tabs__btn--active': mode === 'login' }"
        :aria-selected="mode === 'login'"
        @click="mode = 'login'; errorMessage = ''"
      >
        Sign In
      </button>
      <button
        type="button"
        role="tab"
        class="login-tabs__btn"
        :class="{ 'login-tabs__btn--active': mode === 'bootstrap' }"
        :aria-selected="mode === 'bootstrap'"
        @click="mode = 'bootstrap'; errorMessage = ''"
      >
        Create Super Admin
      </button>
    </div>

    <form class="login-form" @submit.prevent="handleSubmit">
      <p class="login-form__hint">
        {{
          mode === 'bootstrap'
            ? 'Initialize the first SUPER_ADMIN account in the backend database.'
            : 'Sign in with your backend account to access projects and governance.'
        }}
      </p>

      <label v-if="mode === 'bootstrap'" class="login-form__field">
        <span>Full Name</span>
        <input
          v-model="name"
          type="text"
          class="field-input"
          autocomplete="name"
          minlength="2"
          required
        />
      </label>

      <label class="login-form__field">
        <span>Work Email</span>
        <input
          v-model="email"
          type="email"
          class="field-input"
          autocomplete="email"
          required
        />
      </label>

      <label class="login-form__field">
        <span>Password</span>
        <div class="login-form__pw-wrap">
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            class="field-input login-form__pw-input"
            autocomplete="current-password"
            minlength="8"
            required
          />
          <button
            type="button"
            class="btn btn--sm login-form__pw-toggle"
            :aria-pressed="showPassword"
            aria-label="Toggle password visibility"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
      </label>

      <p v-if="errorMessage" class="login-form__error" role="alert">
        {{ errorMessage }}
      </p>

      <button type="submit" class="btn btn--primary" :disabled="submitting">
        {{
          submitting
            ? 'Submitting...'
            : mode === 'bootstrap'
              ? 'Create Super Admin'
              : 'Sign in to DocForge'
        }}
      </button>
    </form>
  </AuthLayout>
</template>

<style scoped>
.login-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}

.login-tabs__btn {
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted-text);
  border-radius: var(--radius-sm);
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.login-tabs__btn--active {
  background: var(--panel-color);
  border-color: var(--border-color);
  color: var(--accent-color-strong);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.login-form__hint {
  margin: 0;
  font-size: 13px;
  color: var(--muted-text);
  line-height: 1.5;
}

.login-form__field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-color);
}

.login-form__pw-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.login-form__pw-input {
  flex: 1;
}

.login-form__pw-toggle {
  flex-shrink: 0;
}

.login-form__error {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-color);
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
}
</style>
