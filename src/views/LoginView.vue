<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const email = ref<string>('alex.rivera@docforge.dev');
const password = ref<string>('demo-password');
const submitting = ref<boolean>(false);
const errorMessage = ref<string>('');

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  if (!email.value.trim() || !password.value.trim()) {
    errorMessage.value = 'Email and password are required.';
    return;
  }

  submitting.value = true;
  try {
    await auth.login({ email: email.value.trim(), password: password.value });
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard';
    await router.push(redirect);
  } catch {
    errorMessage.value = 'Unable to sign in. Please verify your credentials.';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AuthLayout badge="Sign In">
    <form class="login-form" @submit.prevent="handleSubmit">
      <p class="login-form__hint">
        Sign in to access your projects, documentation spaces, and governance controls.
      </p>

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
        <input
          v-model="password"
          type="password"
          class="field-input"
          autocomplete="current-password"
          required
        />
      </label>

      <p v-if="errorMessage" class="login-form__error" role="alert">
        {{ errorMessage }}
      </p>

      <button type="submit" class="btn btn--primary" :disabled="submitting">
        {{ submitting ? 'Signing in...' : 'Sign in to DocForge' }}
      </button>

      <p class="login-form__note">
        Tip: Use <code>super@docforge.dev</code> for SUPER_ADMIN or <code>admin@docforge.dev</code> for ADMIN.
      </p>
    </form>
  </AuthLayout>
</template>

<style scoped>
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

.login-form__note {
  margin: 0;
  font-size: 11.5px;
  color: var(--muted-text);
  line-height: 1.4;
}
</style>
