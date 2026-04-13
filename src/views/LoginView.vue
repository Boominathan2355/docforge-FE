<template>
  <div class="auth-shell flex min-h-screen items-center justify-center px-4 py-6">
    <div class="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--panel-color)] shadow-[0_30px_70px_rgba(24,38,37,0.18)] md:grid-cols-2">
      <section class="space-y-4 bg-[linear-gradient(145deg,#164e63,#0f766e)] p-8 text-white md:p-10">
        <p class="text-xs uppercase tracking-[0.2em] text-teal-100">DocForge Platform</p>
        <h1 class="font-serif-display text-4xl leading-tight">Build a living knowledge base that actually scales.</h1>
        <p class="text-sm text-teal-100/90">
          Spaces, nested pages, robust version history, and collaboration workflows for teams that move fast.
        </p>
      </section>

      <section class="p-8 md:p-10">
        <h2 class="mb-1 text-2xl font-semibold text-[var(--ink-color)]">Welcome back</h2>
        <p class="mb-6 text-sm text-[var(--muted-text)]">Sign in to continue to your documentation spaces.</p>

        <form class="space-y-4" @submit.prevent="submitLogin">
          <label class="block space-y-1">
            <span class="text-sm font-medium text-[var(--ink-color)]">Email</span>
            <input
              v-model="email"
              type="email"
              required
              class="w-full rounded-xl border border-[var(--border-color)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--accent-color)]"
              placeholder="you@company.com"
            />
          </label>

          <label class="block space-y-1">
            <span class="text-sm font-medium text-[var(--ink-color)]">Password</span>
            <input
              v-model="password"
              type="password"
              required
              class="w-full rounded-xl border border-[var(--border-color)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--accent-color)]"
              placeholder="********"
            />
          </label>

          <p v-if="authStore.error" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {{ authStore.error }}
          </p>

          <button
            type="submit"
            class="w-full rounded-xl bg-[var(--accent-color)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-color-strong)] disabled:opacity-70"
            :disabled="authStore.isLoading"
          >
            {{ authStore.isLoading ? 'Signing in...' : 'Sign in' }}
          </button>
        </form>

        <p class="mt-5 text-sm text-[var(--muted-text)]">
          New here?
          <RouterLink to="/signup" class="font-semibold text-[var(--accent-color-strong)] hover:underline">Create an account</RouterLink>
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();
const route = useRoute();
const router = useRouter();

const email = ref('');
const password = ref('');

const submitLogin = async () => {
  await authStore.login({
    email: email.value,
    password: password.value,
  });

  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
  await router.push(redirect);
};
</script>
