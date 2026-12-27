<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthLayout from '@/layouts/AuthLayout.vue';
import { useAuthStore } from '@/stores/auth.store';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const username = ref<string>('');
const password = ref<string>('');
const showPassword = ref<boolean>(false);
const submitting = ref<boolean>(false);
const errorMessage = ref<string>('');

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  if (!username.value.trim() || !password.value.trim()) {
    errorMessage.value = 'Username and password are required.';
    return;
  }
  if (/\s/.test(username.value) || /\s/.test(password.value)) {
    errorMessage.value = 'Username and password cannot contain spaces.';
    return;
  }

  submitting.value = true;
  try {
    await auth.login({ username: username.value.trim(), password: password.value });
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
  <AuthLayout badge="Sign In">
    <form class="login-form" @submit.prevent="handleSubmit">
      <p class="login-form__hint">
        Sign in with your username and password.
      </p>

      <label class="login-form__field">
        <span>Username</span>
        <input
          v-model="username"
          type="text"
          class="field-input"
          autocomplete="username"
          minlength="2"
          required
          @input="username = username.replace(/\s+/g, '')"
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
            @input="password = password.replace(/\s+/g, '')"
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
        {{ submitting ? 'Signing in...' : 'Sign in to DocForge' }}
      </button>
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
