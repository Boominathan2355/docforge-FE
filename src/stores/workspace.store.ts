import { ref } from 'vue';
import { defineStore } from 'pinia';
import type { PageTreeNode, Product, Project, Space } from '@/types';
import { useAuthStore } from './auth.store';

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
  const projects = ref<Project[]>([]);
  const products = ref<Product[]>([]);
  const currentProjectId = ref<string>('');
  const currentProductId = ref<string>('');
  const spaces = ref<Space[]>([]);
  const pageTree = ref<PageTreeNode[]>([]);
  const loading = ref<boolean>(false);
  const error = ref<string>('');

  async function fetchJson<T>(url: string, options: RequestInit = {}): Promise<T> {
    const auth = useAuthStore();
    const headers: Record<string, string> = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    };
    const response = await fetch(url, { ...options, headers });
    const data = (await response.json().catch(() => ({}))) as T & { message?: string };
    if (!response.ok) {
      throw new Error(data.message || `HTTP ${response.status}`);
    }
    return data;
  }

  async function loadProjects(): Promise<Project[]> {
    loading.value = true;
    error.value = '';
    try {
      const data = await fetchJson<ProjectsApiResponse>('/api/projects');
      projects.value = Array.isArray(data.projects)
        ? data.projects.map((p) => ({ ...p, id: p.id || p._id || '' }))
        : [];
      if (!currentProjectId.value && projects.value.length > 0) {
        currentProjectId.value = projects.value[0].id;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load projects';
      projects.value = [];
    } finally {
      loading.value = false;
    }
    return projects.value;
  }

  async function loadProducts(projectId?: string): Promise<Product[]> {
    loading.value = true;
    error.value = '';
    try {
      const data = await fetchJson<ProductsApiResponse>('/api/products');
      const mapped = Array.isArray(data.products)
        ? data.products.map((p) => ({ ...p, id: p.id || p._id || '' }))
        : [];
      products.value = projectId
        ? mapped.filter((p) => String(p.projectId) === String(projectId))
        : mapped;
      if (!currentProductId.value && products.value.length > 0) {
        currentProductId.value = products.value[0].id;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load products';
      products.value = [];
    } finally {
      loading.value = false;
    }
    return products.value;
  }

  async function loadSpaces(): Promise<Space[]> {
    loading.value = true;
    error.value = '';
    try {
      const data = await fetchJson<SpacesApiResponse>('/api/spaces');
      spaces.value = Array.isArray(data.spaces)
        ? data.spaces.map((s) => ({ ...s, id: s.id || s._id || '' }))
        : [];
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load spaces';
      spaces.value = [];
    } finally {
      loading.value = false;
    }
    return spaces.value;
  }

  async function loadPageTree(spaceId?: string): Promise<PageTreeNode[]> {
    loading.value = true;
    error.value = '';
    try {
      const targetSpaceId = spaceId || spaces.value[0]?.id;
      if (!targetSpaceId) {
        pageTree.value = [];
        return pageTree.value;
      }
      const data = await fetchJson<PageTreeApiResponse>(`/api/spaces/${targetSpaceId}/pages/tree`);
      const nodes = data.nodes || data.tree || [];
      pageTree.value = Array.isArray(nodes) ? nodes : [];
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load page tree';
      pageTree.value = [];
    } finally {
      loading.value = false;
    }
    return pageTree.value;
  }

  const pageDocuments = ref<
    Record<
      string,
      {
        title: string;
        markdown: string;
        html: string;
        code: string;
        format: 'markdown' | 'html' | 'code';
        codeLang: string;
        createdBy: string;
        updatedBy: string;
        updatedAt: string;
      }
    >
  >({});

  function getFlatPages(
    nodes: PageTreeNode[] = pageTree.value,
    depth = 0,
  ): Array<{ id: string; title: string; depth: number }> {
    const result: Array<{ id: string; title: string; depth: number }> = [];
    for (const node of nodes) {
      result.push({ id: node.id, title: node.title, depth });
      if (node.children && node.children.length > 0) {
        result.push(...getFlatPages(node.children, depth + 1));
      }
    }
    return result;
  }

  function findPageTitle(id: string, nodes: PageTreeNode[] = pageTree.value): string | null {
    for (const node of nodes) {
      if (node.id === id) return node.title;
      if (node.children?.length) {
        const found = findPageTitle(id, node.children);
        if (found) return found;
      }
    }
    return null;
  }

  function getPageDocument(id: string) {
    return pageDocuments.value[id] || null;
  }

  function savePageDocument(
    id: string,
    doc: {
      title: string;
      markdown: string;
      html: string;
      code: string;
      format: 'markdown' | 'html' | 'code';
      codeLang: string;
      createdBy: string;
      updatedBy: string;
      updatedAt: string;
    },
  ): void {
    pageDocuments.value[id] = { ...doc };
    updatePageTitle(id, doc.title);
  }

  function updatePageTitle(pageId: string, title: string): void {
    const trimmed = title.trim() || 'Untitled Page';
    const patchNodes = (nodes: PageTreeNode[]): PageTreeNode[] =>
      nodes.map((node) => ({
        ...node,
        title: node.id === pageId ? trimmed : node.title,
        children: node.children ? patchNodes(node.children) : [],
      }));
    pageTree.value = patchNodes(pageTree.value);
  }

  function selectProject(projectId: string): void {
    currentProjectId.value = projectId;
  }

  function selectProduct(productId: string): void {
    currentProductId.value = productId;
  }

  async function createPage({
    title,
    spaceId,
    parentId = null,
    createdBy = '',
  }: {
    title?: string;
    spaceId?: string;
    parentId?: string | null;
    createdBy?: string;
  }): Promise<PageTreeNode> {
    const targetSpaceId = spaceId || spaces.value[0]?.id;
    if (!targetSpaceId) {
      throw new Error('No space available to create page');
    }

    const pageTitle = title?.trim() || 'Untitled Page';
    const data = await fetchJson<{ page?: { _id?: string; id?: string; title?: string } }>(
      `/api/spaces/${targetSpaceId}/pages`,
      {
        method: 'POST',
        body: JSON.stringify({
          title: pageTitle,
          content: `# ${pageTitle}\n\n`,
          parentPageId: parentId || undefined,
        }),
      },
    );

    const createdId = data.page?.id || data.page?._id;
    if (!createdId) {
      throw new Error('Backend did not return created page ID');
    }

    const newPage: PageTreeNode = {
      id: createdId,
      title: data.page?.title || pageTitle,
      spaceId: targetSpaceId,
      children: [],
    };

    if (parentId) {
      const appendToParent = (nodes: PageTreeNode[]): PageTreeNode[] =>
        nodes.map((node) => {
          if (node.id === parentId) {
            return { ...node, children: [...(node.children || []), newPage] };
          }
          if (node.children?.length) {
            return { ...node, children: appendToParent(node.children) };
          }
          return node;
        });

      pageTree.value = appendToParent(pageTree.value);
    } else {
      pageTree.value = [...pageTree.value, newPage];
    }

    const now = new Date().toISOString();
    pageDocuments.value[newPage.id] = {
      title: newPage.title,
      markdown: `# ${newPage.title}\n\n`,
      html: `<section>\n  <h1>${newPage.title}</h1>\n  <p></p>\n</section>`,
      code: `// ${newPage.title}\n`,
      format: 'markdown',
      codeLang: 'typescript',
      createdBy,
      updatedBy: createdBy,
      updatedAt: now,
    };

    return newPage;
  }

  async function deletePage(pageId: string): Promise<void> {
    await fetchJson(`/api/pages/${pageId}`, { method: 'DELETE' });
    const removeById = (nodes: PageTreeNode[]): PageTreeNode[] =>
      nodes
        .filter((n) => n.id !== pageId)
        .map((n) => ({ ...n, children: removeById(n.children || []) }));

    pageTree.value = removeById(pageTree.value);
    delete pageDocuments.value[pageId];
  }

  return {
    projects,
    products,
    currentProjectId,
    currentProductId,
    spaces,
    pageTree,
    loading,
    error,
    loadProjects,
    loadProducts,
    loadSpaces,
    loadPageTree,
    selectProject,
    selectProduct,
    getFlatPages,
    findPageTitle,
    getPageDocument,
    savePageDocument,
    updatePageTitle,
    createPage,
    deletePage,
  };
});
