import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import type { GlobalRole } from '@/types';
import { useAuthStore } from '@/stores/auth.store';
import LoginView from '@/views/LoginView.vue';
import DashboardView from '@/views/DashboardView.vue';
import ProjectView from '@/views/ProjectView.vue';
import ProductView from '@/views/ProductView.vue';
import PageEditorView from '@/views/PageEditorView.vue';
import AdminOverviewView from '@/views/AdminOverviewView.vue';
import UsersView from '@/views/UsersView.vue';
import PermissionsView from '@/views/PermissionsView.vue';
import AuditLogView from '@/views/AuditLogView.vue';
import NotFoundView from '@/views/NotFoundView.vue';

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean;
    role?: GlobalRole;
    roles?: GlobalRole[];
  }
}

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/dashboard' },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { public: true },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: DashboardView,
  },
  {
    path: '/projects/:projectId',
    name: 'project',
    component: ProjectView,
  },
  {
    path: '/projects/:projectId/products/:productId',
    name: 'product',
    component: ProductView,
  },
  {
    path: '/projects/:projectId/products/:productId/pages/:pageId',
    name: 'page-editor',
    component: PageEditorView,
  },
  {
    path: '/admin',
    name: 'admin-overview',
    component: AdminOverviewView,
    meta: { role: 'SUPER_ADMIN' },
  },
  {
    path: '/admin/users',
    name: 'admin-users',
    component: UsersView,
    meta: { role: 'SUPER_ADMIN' },
  },
  {
    path: '/admin/permissions',
    name: 'admin-permissions',
    component: PermissionsView,
    meta: { roles: ['SUPER_ADMIN', 'ADMIN'] },
  },
  {
    path: '/admin/audit',
    name: 'admin-audit',
    component: AuditLogView,
    meta: { role: 'SUPER_ADMIN' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundView,
    meta: { public: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to) => {
  const auth = useAuthStore();

  if (!to.meta.public && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.name === 'login' && auth.isAuthenticated) {
    return { name: 'dashboard' };
  }

  if (to.meta.role && auth.role !== to.meta.role) {
    return { name: 'dashboard' };
  }

  if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
    return { name: 'dashboard' };
  }

  return true;
});

export default router;
