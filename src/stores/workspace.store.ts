import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { PageTreeNode, Product, Project, Space } from '@/types';
import { useAuthStore } from './auth.store';

const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'prj-core',
    name: 'Core Platform',
    description: 'Product specifications, architecture decisions, and service APIs.',
    ownerName: 'Alex Rivera',
    memberCount: 12,
  },
  {
    id: 'prj-handbook',
    name: 'Company Handbook',
    description: 'Organization-wide policies, onboarding guides, and governance.',
    ownerName: 'Maya Lin',
    memberCount: 48,
  },
];

const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prd-docs',
    projectId: 'prj-core',
    name: 'DocForge Engine',
    description: 'Unified documentation & governance platform.',
  },
  {
    id: 'prd-cli',
    projectId: 'prj-core',
    name: 'DocForge CLI',
    description: 'External workspace import and sync tooling.',
  },
  {
    id: 'prd-people',
    projectId: 'prj-handbook',
    name: 'People & Ops',
    description: 'Company-wide documentation and onboarding.',
  },
];

const DEFAULT_SPACES: Space[] = [
  { id: 'spc-arch', productId: 'prd-docs', name: 'Architecture Specs', key: 'ARCH', isCompanyDoc: false },
  { id: 'spc-api', productId: 'prd-docs', name: 'API Reference', key: 'API', isCompanyDoc: false },
  { id: 'spc-onboard', productId: 'prd-people', name: 'Onboarding', key: 'ONBOARD', isCompanyDoc: true },
];

const DEFAULT_PAGE_TREE: PageTreeNode[] = [
  {
    id: 'pg-overview',
    title: 'Platform Overview',
    spaceId: 'spc-arch',
    children: [
      { id: 'pg-rbac', title: 'Layered RBAC Spec', spaceId: 'spc-arch', children: [] },
      { id: 'pg-audit', title: 'Audit Log Events', spaceId: 'spc-arch', children: [] },
    ],
  },
  {
    id: 'pg-import',
    title: 'External Workspace Import',
    spaceId: 'spc-arch',
    children: [],
  },
];

interface ProjectsApiResponse {
  projects?: Array<Project & { _id?: string }>;
}

interface ProductsApiResponse {
  products?: Array<Product & { _id?: string }>;
}

interface SpacesApiResponse {
  spaces?: Array<Space & { _id?: string }>;
}

interface PageTreeApiResponse {
  nodes?: PageTreeNode[];
  tree?: PageTreeNode[];
}

export const useWorkspaceStore = defineStore('workspace', () => {
  const projects = ref<Project[]>([...DEFAULT_PROJECTS]);
  const products = ref<Product[]>([...DEFAULT_PRODUCTS]);
  const currentProjectId = ref<string>(DEFAULT_PROJECTS[0]?.id ?? 'prj-core');
  const currentProductId = ref<string>(DEFAULT_PRODUCTS[0]?.id ?? 'prd-docs');
  const spaces = ref<Space[]>([...DEFAULT_SPACES]);
  const pageTree = ref<PageTreeNode[]>([...DEFAULT_PAGE_TREE]);
  const loading = ref<boolean>(false);

  async function fetchJson<T>(url: string): Promise<T> {
    const auth = useAuthStore();
    const response = await fetch(url, {
      headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  }

  async function loadProjects(): Promise<Project[]> {
    loading.value = true;
    try {
      const data = await fetchJson<ProjectsApiResponse>('/api/projects');
      if (Array.isArray(data.projects)) {
        projects.value = data.projects.map((p) => ({ ...p, id: p.id || p._id || '' }));
      }
    } catch {
      // Retain default/local projects
    } finally {
      loading.value = false;
    }
    return projects.value;
  }

  async function loadProducts(projectId?: string): Promise<Product[]> {
    loading.value = true;
    try {
      const data = await fetchJson<ProductsApiResponse>('/api/products');
      if (Array.isArray(data.products)) {
        const mapped = data.products.map((p) => ({ ...p, id: p.id || p._id || '' }));
        products.value = projectId
          ? mapped.filter((p) => String(p.projectId) === String(projectId))
          : mapped;
      }
    } catch {
      // Retain local products
    } finally {
      loading.value = false;
    }
    return projectId
      ? products.value.filter((p) => String(p.projectId) === String(projectId))
      : products.value;
  }

  async function loadSpaces(): Promise<Space[]> {
    loading.value = true;
    try {
      const data = await fetchJson<SpacesApiResponse>('/api/spaces');
      if (Array.isArray(data.spaces)) {
        spaces.value = data.spaces.map((s) => ({ ...s, id: s.id || s._id || '' }));
      }
    } catch {
      // Retain local spaces
    } finally {
      loading.value = false;
    }
    return spaces.value;
  }

  async function loadPageTree(spaceId?: string): Promise<PageTreeNode[]> {
    loading.value = true;
    try {
      if (spaceId) {
        const data = await fetchJson<PageTreeApiResponse>(`/api/spaces/${spaceId}/pages/tree`);
        const nodes = data.nodes || data.tree;
        if (Array.isArray(nodes)) {
          pageTree.value = nodes;
        }
      }
    } catch {
      // Retain local page tree
    } finally {
      loading.value = false;
    }
    return pageTree.value;
  }

  function selectProject(projectId: string): void {
    currentProjectId.value = projectId;
  }

  function selectProduct(productId: string): void {
    currentProductId.value = productId;
  }

  function createPage({
    title,
    spaceId = 'spc-arch',
  }: {
    title?: string;
    spaceId?: string;
  }): PageTreeNode {
    const newPage: PageTreeNode = {
      id: `pg-${Date.now()}`,
      title: title || 'Untitled Page',
      spaceId,
      children: [],
    };
    pageTree.value = [...pageTree.value, newPage];
    return newPage;
  }

  function deletePage(pageId: string): void {
    const removeById = (nodes: PageTreeNode[]): PageTreeNode[] =>
      nodes
        .filter((n) => n.id !== pageId)
        .map((n) => ({ ...n, children: removeById(n.children || []) }));

    pageTree.value = removeById(pageTree.value);
  }

  return {
    projects,
    products,
    currentProjectId,
    currentProductId,
    spaces,
    pageTree,
    loading,
    loadProjects,
    loadProducts,
    loadSpaces,
    loadPageTree,
    selectProject,
    selectProduct,
    createPage,
    deletePage,
  };
});
