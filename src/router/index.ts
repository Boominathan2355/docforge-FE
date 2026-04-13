import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import AppLayout from '../components/layout/AppLayout.vue';
import HomeView from '../views/Home.vue';
import LoginView from '../views/LoginView.vue';
import PageEditorView from '../views/PageEditor.vue';
import SignupView from '../views/SignupView.vue';
import SpaceView from '../views/SpaceView.vue';
import SettingsView from '../views/SettingsView.vue';
import AccountView from '../views/AccountView.vue';
import { useAuthStore } from '../stores/auth';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { public: true },
  },
  {
    path: '/signup',
    name: 'signup',
    component: SignupView,
    meta: { public: true },
  },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/spaces',
      },
      {
        path: 'spaces',
        name: 'spaces',
        component: HomeView, // Assuming Home lists spaces
      },
      {
        path: 'settings',
        name: 'settings',
        component: SettingsView,
      },
      {
        path: 'account',
        name: 'account',
        component: AccountView,
      },
      {
        path: 'space/:spaceId',
        name: 'space',
        component: SpaceView,
      },
      {
        path: 'space/:spaceId/page/:pageId',
        name: 'page',
        component: PageEditorView, // Keep component but rename route route
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  if (!authStore.isBootstrapped) {
    await authStore.bootstrap();
  }

  const isPublicRoute = Boolean(to.meta.public);
  if (!isPublicRoute && !authStore.isAuthenticated) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
      },
    };
  }

  if (isPublicRoute && authStore.isAuthenticated) {
    return { name: 'spaces' };
  }

  return true;
});

export default router;
