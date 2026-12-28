<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppLayout from '@/layouts/AppLayout.vue';
import PageTree from '@/components/shell/PageTree.vue';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import ToastHost from '@/components/common/ToastHost.vue';
import DocumentMetaRow from '@/components/editor/DocumentMetaRow.vue';
import EditorModeTabs from '@/components/editor/EditorModeTabs.vue';
import MarkdownToolbar, { type MarkdownSnippet } from '@/components/editor/MarkdownToolbar.vue';
import MarkdownSplitPane from '@/components/editor/MarkdownSplitPane.vue';
import CodeEditorPane from '@/components/editor/CodeEditorPane.vue';
import HtmlPreviewPane from '@/components/editor/HtmlPreviewPane.vue';
import DocumentPreviewPane from '@/components/editor/DocumentPreviewPane.vue';
import EditorStatusBar from '@/components/editor/EditorStatusBar.vue';
import PermissionDrawer from '@/components/permissions/PermissionDrawer.vue';
import VersionHistoryDrawer from '@/components/editor/VersionHistoryDrawer.vue';
import CommentPane from '@/components/comments/CommentPane.vue';
import AttachmentTray from '@/components/attachments/AttachmentTray.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useEditorStore } from '@/stores/editor.store';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { useEditorState } from '@/composables/useEditorState';
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts';
import { useToast } from '@/composables/useToast';
import { apiFetch } from '@/utils/api-client';
import { computeDocumentStats } from '@/utils/document-stats';
import {
  copyActiveSource,
  exportDocumentAsHtml,
  exportDocumentAsMarkdown,
} from '@/utils/editor-export';
import type {
  Attachment,
  CodeLanguage,
  Comment,
  ContentFormat,
  EditorChangePayload,
  EditorMode,
  EditorSources,
} from '@/types';

const emit = defineEmits<{
  (e: 'change', payload: EditorChangePayload): void;
}>();

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const workspace = useWorkspaceStore();
const editorStore = useEditorStore();
const permissions = usePermissionsStore();
const toast = useToast();

const projectId = computed<string>(() => String(route.params.projectId || workspace.currentProjectId));
const productId = computed<string>(() => String(route.params.productId || workspace.currentProductId));
const pageId = computed<string>(() => String(route.params.pageId || ''));

const isEditing = ref<boolean>(false);
const mode = ref<EditorMode>('preview');
const sources = reactive<Required<EditorSources>>({
  markdown: '',
  html: '',
  code: '',
});

const splitPaneRef = ref<InstanceType<typeof MarkdownSplitPane> | null>(null);
const permDrawerOpen = ref<boolean>(false);
const historyDrawerOpen = ref<boolean>(false);
const showComments = ref<boolean>(false);
const showAttachments = ref<boolean>(false);
const pendingDeletePageId = ref<string | null>(null);

const comments = ref<Comment[]>([]);
const attachments = ref<Attachment[]>([]);

const editorState = useEditorState(
  {
    title: '',
    content: '',
    format: 'markdown',
    codeLang: 'typescript',
  },
  (payload) => {
    void editorStore.persistDraft(payload);
    emit('change', {
      content: payload.content,
      format: payload.format,
      codeLang: payload.codeLang,
    });
  },
);

const effective = computed(() =>
  permissions.resolveEffective(pageId.value, [
    { type: 'page', id: pageId.value },
    { type: 'space', id: 'spc-arch' },
    { type: 'product', id: productId.value },
    { type: 'project', id: projectId.value },
  ]),
);

const canView = computed<boolean>(
  () => auth.role === 'SUPER_ADMIN' || effective.value.allowed,
);

const canEdit = computed<boolean>(
  () =>
    auth.role === 'SUPER_ADMIN' ||
    effective.value.role === 'EDITOR' ||
    effective.value.role === 'ADMIN',
);

const canManage = computed<boolean>(
  () => auth.role === 'SUPER_ADMIN' || effective.value.role === 'ADMIN',
);

const activeContent = computed<string>(() => {
  if (editorState.format.value === 'html') return sources.html;
  if (editorState.format.value === 'code') return sources.code;
  return sources.markdown;
});

const stats = computed(() => computeDocumentStats(activeContent.value));

interface TempDraft {
  title: string;
  markdown: string;
  html: string;
  code: string;
  format: ContentFormat;
  codeLang: CodeLanguage;
  savedAt: string;
}

const DRAFT_STORAGE_PREFIX = 'docforge_temp_draft_';

const savedSnapshot = ref<TempDraft>({
  title: '',
  markdown: '',
  html: '',
  code: '',
  format: 'markdown',
  codeLang: 'typescript',
  savedAt: '',
});

function saveTempDraft(id: string): void {
  if (!id) return;
  try {
    const draft: TempDraft = {
      title: editorState.title.value,
      markdown: sources.markdown,
      html: sources.html,
      code: sources.code,
      format: editorState.format.value,
      codeLang: editorState.codeLang.value,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${DRAFT_STORAGE_PREFIX}${id}`, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function loadTempDraft(id: string): TempDraft | null {
  if (!id) return null;
  try {
    const raw = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${id}`);
    return raw ? (JSON.parse(raw) as TempDraft) : null;
  } catch {
    return null;
  }
}

function clearTempDraft(id: string): void {
  if (!id) return;
  try {
    localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${id}`);
  } catch {
    // Ignore storage errors
  }
}

const flatPages = computed(() => workspace.getFlatPages());

interface RemoteCommentNode {
  _id?: string;
  id?: string;
  body: string;
  parentComment?: string | null;
  createdAt?: string;
  createdBy?: { name?: string; username?: string } | string | null;
  replies?: RemoteCommentNode[];
}

function flattenCommentTree(nodes: RemoteCommentNode[], parentId: string | null = null): Comment[] {
  const result: Comment[] = [];
  for (const node of nodes) {
    const id = node.id || String(node._id || '');
    const author =
      typeof node.createdBy === 'string'
        ? node.createdBy
        : node.createdBy?.name || node.createdBy?.username || 'User';
    result.push({
      id,
      page: pageId.value,
      space: '',
      parentComment: node.parentComment ?? parentId,
      body: node.body,
      createdBy: author,
      createdAt: node.createdAt || '',
    });
    if (Array.isArray(node.replies) && node.replies.length > 0) {
      result.push(...flattenCommentTree(node.replies, id));
    }
  }
  return result;
}

async function fetchRemoteComments(id: string): Promise<void> {
  if (!id) return;
  try {
    const data = await apiFetch<{ comments?: RemoteCommentNode[] }>(
      `/api/pages/${id}/comments`,
      { silentAuthRedirect: true },
    );
    if (Array.isArray(data.comments)) {
      comments.value = flattenCommentTree(data.comments);
    }
  } catch {
    // Keep existing comments if offline
  }
}

async function fetchRemotePage(id: string): Promise<void> {
  if (!id) return;
  void fetchRemoteComments(id);
  try {
    const headers: Record<string, string> = auth.token
      ? { Authorization: `Bearer ${auth.token}` }
      : {};
    const response = await fetch(`/api/pages/${id}`, { headers });
    if (!response.ok) return;
    const data = (await response.json()) as {
      page?: {
        title?: string;
        content?: string;
        createdBy?: { name?: string } | string;
        updatedBy?: { name?: string } | string;
        updatedAt?: string;
      };
    };
    const remote = data.page;
    if (!remote) return;

    const creator =
      typeof remote.createdBy === 'string' ? remote.createdBy : remote.createdBy?.name || '';
    const updater =
      typeof remote.updatedBy === 'string' ? remote.updatedBy : remote.updatedBy?.name || creator;
    const remoteTitle = remote.title || 'Untitled Page';
    const remoteContent = remote.content || '';

    workspace.savePageDocument(id, {
      title: remoteTitle,
      markdown: remoteContent,
      html: sources.html,
      code: sources.code,
      format: 'markdown',
      codeLang: editorState.codeLang.value,
      createdBy: creator,
      updatedBy: updater,
      updatedAt: remote.updatedAt || '',
    });

    if (!loadTempDraft(id)) {
      editorState.title.value = remoteTitle;
      sources.markdown = remoteContent;
      editorStore.loadPage({
        id,
        title: remoteTitle,
        content: remoteContent,
        format: 'markdown',
        codeLang: editorState.codeLang.value,
        createdBy: creator,
        updatedBy: updater,
        updatedAt: remote.updatedAt || '',
      });
    }
  } catch {
    // Retain local state when offline
  }
}

function syncEditorForPage(id: string): void {
  const storedDoc = workspace.getPageDocument(id);
  const nodeTitle = storedDoc?.title || workspace.findPageTitle(id) || 'Untitled Page';

  const baseMarkdown = storedDoc?.markdown ?? '';
  const baseHtml = storedDoc?.html ?? '';
  const baseCode = storedDoc?.code ?? '';
  const baseFormat = storedDoc?.format ?? 'markdown';
  const baseCodeLang = (storedDoc?.codeLang as CodeLanguage) ?? 'typescript';

  savedSnapshot.value = {
    title: nodeTitle,
    markdown: baseMarkdown,
    html: baseHtml,
    code: baseCode,
    format: baseFormat,
    codeLang: baseCodeLang,
    savedAt: storedDoc?.updatedAt || '',
  };

  const draft = loadTempDraft(id);
  if (draft) {
    editorState.title.value = draft.title;
    sources.markdown = draft.markdown;
    sources.html = draft.html;
    sources.code = draft.code;
    editorState.setFormat(draft.format);
    editorState.setCodeLang(draft.codeLang);
    toast.push('Restored unsaved local draft', 'info');
  } else {
    editorState.title.value = nodeTitle;
    sources.markdown = baseMarkdown;
    sources.html = baseHtml;
    sources.code = baseCode;
    editorState.setFormat(baseFormat);
    editorState.setCodeLang(baseCodeLang);
  }

  editorStore.loadPage({
    id,
    title: editorState.title.value,
    content: activeContent.value,
    format: editorState.format.value,
    codeLang: editorState.codeLang.value,
    createdBy: storedDoc?.createdBy || auth.user?.name || '',
    updatedBy: storedDoc?.updatedBy || auth.user?.name || '',
    updatedAt: storedDoc?.updatedAt || '',
  });

  void fetchRemotePage(id);
}

onMounted(() => {
  permissions.loadGrants(pageId.value);
  void workspace.loadPageTree('spc-arch');
  syncEditorForPage(pageId.value);
});

watch(pageId, (nextId) => {
  permissions.loadGrants(nextId);
  syncEditorForPage(nextId);
});

function handleModeChange(nextMode: EditorMode): void {
  mode.value = nextMode;
  if (nextMode !== 'preview') {
    const nextFormat: ContentFormat = nextMode;
    editorState.setFormat(nextFormat);
    editorState.updateContent(sources[nextFormat]);
    saveTempDraft(pageId.value);
  }
}

function handleSourceUpdate(nextFormat: ContentFormat, nextValue: string): void {
  sources[nextFormat] = nextValue;
  editorState.updateContent(nextValue);
  saveTempDraft(pageId.value);
}

function handleCodeLangUpdate(nextLang: CodeLanguage): void {
  editorState.setCodeLang(nextLang);
  saveTempDraft(pageId.value);
}

function handleInsertSnippet(snippet: MarkdownSnippet): void {
  splitPaneRef.value?.insertSnippet(snippet);
}

function handleLinkPage(target: { id: string; title: string }): void {
  const url = `/projects/${projectId.value}/products/${productId.value}/pages/${target.id}`;
  splitPaneRef.value?.insertSnippet({
    before: `[${target.title}](${url})`,
    after: '',
    placeholder: '',
  });
}

async function handleCopy(): Promise<void> {
  await copyActiveSource(mode.value, sources);
  toast.push('Copied source to clipboard', 'success');
}

function handleExportMd(): void {
  exportDocumentAsMarkdown({
    title: editorState.title.value,
    content: sources.markdown,
    format: 'markdown',
  });
  toast.push('Exported Markdown file', 'info');
}

function handleExportHtml(): void {
  exportDocumentAsHtml({
    title: editorState.title.value,
    content: activeContent.value,
    format: editorState.format.value,
  });
  toast.push('Exported HTML file', 'info');
}

function startEdit(): void {
  savedSnapshot.value = {
    title: editorState.title.value,
    markdown: sources.markdown,
    html: sources.html,
    code: sources.code,
    format: editorState.format.value,
    codeLang: editorState.codeLang.value,
    savedAt: new Date().toISOString(),
  };
  isEditing.value = true;
  mode.value = editorState.format.value;
}

function cancelEdit(): void {
  editorState.title.value = savedSnapshot.value.title;
  sources.markdown = savedSnapshot.value.markdown;
  sources.html = savedSnapshot.value.html;
  sources.code = savedSnapshot.value.code;
  editorState.setFormat(savedSnapshot.value.format);
  editorState.setCodeLang(savedSnapshot.value.codeLang);
  clearTempDraft(pageId.value);
  isEditing.value = false;
  mode.value = 'preview';
  toast.push('Discarded unsaved changes', 'info');
}

async function handleUpdate(): Promise<void> {
  const actorName = auth.user?.name || '';
  const now = new Date().toISOString();

  try {
    if (pageId.value) {
      const response = await fetch(`/api/pages/${pageId.value}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
        },
        body: JSON.stringify({
          title: editorState.title.value,
          content: activeContent.value,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string };
        toast.push(data.message || 'Failed to save page to backend', 'error');
        return;
      }
    }

    await editorStore.persistDraft({
      content: activeContent.value,
      format: editorState.format.value,
      codeLang: editorState.codeLang.value,
      actorName,
    });
    await editorStore.publishPage(actorName);
    workspace.savePageDocument(pageId.value, {
      title: editorState.title.value,
      markdown: sources.markdown,
      html: sources.html,
      code: sources.code,
      format: editorState.format.value,
      codeLang: editorState.codeLang.value,
      createdBy: editorStore.createdBy,
      updatedBy: actorName,
      updatedAt: now,
    });
    savedSnapshot.value = {
      title: editorState.title.value,
      markdown: sources.markdown,
      html: sources.html,
      code: sources.code,
      format: editorState.format.value,
      codeLang: editorState.codeLang.value,
      savedAt: now,
    };
    clearTempDraft(pageId.value);
    emit('change', {
      content: activeContent.value,
      format: editorState.format.value,
      codeLang: editorState.codeLang.value,
    });
    isEditing.value = false;
    mode.value = 'preview';
    toast.push('Page updated', 'success');
  } catch {
    toast.push('Unable to reach backend — local draft kept safely', 'error');
  }
}

function handleVersionRestored(restored: {
  title: string;
  content: string;
  updatedAt?: string;
  updatedBy?: string;
}): void {
  const actorName = restored.updatedBy || auth.user?.name || '';
  const now = restored.updatedAt || new Date().toISOString();
  editorState.title.value = restored.title;
  sources.markdown = restored.content;
  editorState.setFormat('markdown');
  workspace.updatePageTitle(pageId.value, restored.title);
  workspace.savePageDocument(pageId.value, {
    title: restored.title,
    markdown: restored.content,
    html: sources.html,
    code: sources.code,
    format: 'markdown',
    codeLang: editorState.codeLang.value,
    createdBy: editorStore.createdBy,
    updatedBy: actorName,
    updatedAt: now,
  });
  editorStore.loadPage({
    id: pageId.value,
    title: restored.title,
    content: restored.content,
    format: 'markdown',
    codeLang: editorState.codeLang.value,
    createdBy: editorStore.createdBy,
    updatedBy: actorName,
    updatedAt: now,
  });
  savedSnapshot.value = {
    title: restored.title,
    markdown: restored.content,
    html: sources.html,
    code: sources.code,
    format: 'markdown',
    codeLang: editorState.codeLang.value,
    savedAt: now,
  };
  clearTempDraft(pageId.value);
  isEditing.value = false;
  mode.value = 'preview';
}

function handleSelectPage(targetId: string): void {
  void router.push(`/projects/${projectId.value}/products/${productId.value}/pages/${targetId}`);
}

async function handleCreatePage(parentId?: string): Promise<void> {
  const actorName = auth.user?.name || '';
  const count = flatPages.value.length + 1;
  try {
    const created = await workspace.createPage({
      title: parentId ? `Sub-page ${count}` : `Untitled Page ${count}`,
      parentId: parentId || null,
      createdBy: actorName,
    });
    isEditing.value = true;
    mode.value = 'markdown';
    toast.push(`Created "${created.title}"`, 'success');
    handleSelectPage(created.id);
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to create page', 'error');
  }
}

async function confirmDeletePage(): Promise<void> {
  if (!pendingDeletePageId.value) return;
  try {
    await workspace.deletePage(pendingDeletePageId.value);
    toast.push('Page deleted', 'info');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to delete page', 'error');
  } finally {
    pendingDeletePageId.value = null;
  }
}

async function handleCreateComment(payload: { body: string; parentId?: string | null }): Promise<void> {
  try {
    const data = await apiFetch<{ comment?: RemoteCommentNode }>(
      `/api/pages/${pageId.value}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({
          body: payload.body,
          parentCommentId: payload.parentId ?? undefined,
        }),
      },
    );
    if (!data.comment) {
      toast.push('Failed to add comment', 'error');
      return;
    }
    const created = flattenCommentTree([data.comment], payload.parentId ?? null)[0];
    if (created) {
      comments.value = [...comments.value, created];
    }
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to add comment', 'error');
  }
}

async function handleDeleteComment(commentId: string): Promise<void> {
  try {
    await apiFetch(`/api/comments/${commentId}`, { method: 'DELETE' });
    comments.value = comments.value.filter((c) => c.id !== commentId);
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to delete comment', 'error');
  }
}

function handleUploadAttachments(files: File[]): void {
  const added: Attachment[] = files.map((file, idx) => ({
    id: `att-${Date.now()}-${idx}`,
    pageId: pageId.value,
    fileName: file.name,
    fileUrl: '#',
    fileSize: file.size,
    uploadedBy: auth.user?.name || '',
  }));
  attachments.value = [...attachments.value, ...added];
  toast.push(`Attached ${added.length} file(s)`, 'success');
}

function handleRemoveAttachment(attachmentId: string): void {
  attachments.value = attachments.value.filter((a) => a.id !== attachmentId);
}

useKeyboardShortcuts({
  'mod+s': () => {
    void handleUpdate();
  },
  'mod+b': () => {
    if (mode.value === 'markdown') {
      handleInsertSnippet({ before: '**', after: '**', placeholder: 'bold text' });
    }
  },
  'mod+i': () => {
    if (mode.value === 'markdown') {
      handleInsertSnippet({ before: '*', after: '*', placeholder: 'italic text' });
    }
  },
});
</script>

<template>
  <AppLayout
    :show-tree="true"
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      {
        label: workspace.projects.find((p) => p.id === projectId)?.name || 'Project',
        to: `/projects/${projectId}`,
      },
      {
        label: workspace.products.find((p) => p.id === productId)?.name || 'Product',
        to: `/projects/${projectId}/products/${productId}`,
      },
      { label: editorState.title.value || 'Document' },
    ]"
  >
    <template #tree>
      <PageTree
        :nodes="workspace.pageTree"
        :active-page-id="pageId"
        :can-edit="canEdit"
        @select="handleSelectPage"
        @create="handleCreatePage"
        @delete="(id) => (pendingDeletePageId = id)"
      />
    </template>

    <EmptyState
      v-if="!canView"
      symbol="⚠"
      title="Access Denied"
      description="You do not have permission to view this page."
    />

    <div v-else class="editor-shell">
      <DocumentMetaRow
        :title="editorState.title.value"
        :format="editorState.format.value"
        :effective-role="effective.role"
        :can-edit="canEdit"
        :can-manage="canManage"
        :is-editing="isEditing"
        :created-by="editorStore.createdBy"
        :updated-by="editorStore.updatedBy"
        :updated-at="editorStore.updatedAt"
        :comment-count="comments.length"
        :attachment-count="attachments.length"
        @update:title="
          (val: string) => {
            editorState.title.value = val;
            saveTempDraft(pageId);
          }
        "
        @open-permissions="permDrawerOpen = true"
        @open-history="historyDrawerOpen = true"
        @toggle-comments="showComments = !showComments"
        @toggle-attachments="showAttachments = !showAttachments"
        @start-edit="startEdit"
        @cancel-edit="cancelEdit"
        @update="handleUpdate"
        @add-page="handleCreatePage()"
        @add-subpage="handleCreatePage(pageId)"
      />

      <div v-if="isEditing" class="editor-shell__bar">
        <EditorModeTabs
          :model-value="mode"
          :active-format="editorState.format.value"
          :can-edit="canEdit"
          @update:model-value="handleModeChange"
          @update:format="(fmt) => handleModeChange(fmt)"
        />
      </div>

      <MarkdownToolbar
        v-if="isEditing && mode === 'markdown'"
        :disabled="!canEdit"
        :pages="flatPages"
        @insert="handleInsertSnippet"
        @link-page="handleLinkPage"
        @copy="handleCopy"
        @export-md="handleExportMd"
        @export-html="handleExportHtml"
      />

      <div class="editor-shell__workspace">
        <div class="editor-shell__main">
          <MarkdownSplitPane
            v-if="mode === 'markdown'"
            ref="splitPaneRef"
            :model-value="sources.markdown"
            :readonly="!canEdit"
            @update:model-value="(val) => handleSourceUpdate('markdown', val)"
          />
          <HtmlPreviewPane
            v-else-if="mode === 'html'"
            :model-value="sources.html"
            :readonly="!canEdit"
            @update:model-value="(val) => handleSourceUpdate('html', val)"
          />
          <CodeEditorPane
            v-else-if="mode === 'code'"
            :model-value="sources.code"
            :language="editorState.codeLang.value"
            :readonly="!canEdit"
            @update:model-value="(val) => handleSourceUpdate('code', val)"
            @update:language="handleCodeLangUpdate"
          />
          <DocumentPreviewPane
            v-else
            :title="editorState.title.value"
            :content="activeContent"
            :format="editorState.format.value"
            :code-lang="editorState.codeLang.value"
          />
        </div>

        <CommentPane
          v-if="showComments"
          :comments="comments"
          :can-comment="canView"
          @create="handleCreateComment"
          @delete="handleDeleteComment"
        />

        <AttachmentTray
          v-if="showAttachments"
          :attachments="attachments"
          :can-edit="canEdit"
          @upload="handleUploadAttachments"
          @remove="handleRemoveAttachment"
        />
      </div>

      <div v-if="isEditing && canEdit" class="editor-shell__footer-actions">
        <button type="button" class="btn btn--sm" @click="cancelEdit">
          Cancel
        </button>
        <button type="button" class="btn btn--primary btn--sm" @click="handleUpdate">
          Update Document
        </button>
      </div>

      <EditorStatusBar
        :save-state="editorState.saveState.value"
        :stats="stats"
        :format="editorState.format.value"
        :last-saved-at="editorStore.lastSavedAt"
      />
    </div>

    <PermissionDrawer
      v-if="canManage"
      :open="permDrawerOpen"
      :resource-id="pageId"
      resource-type="page"
      :chain="[
        { type: 'page', id: pageId },
        { type: 'space', id: 'spc-arch' },
        { type: 'product', id: productId },
        { type: 'project', id: projectId },
      ]"
      @close="permDrawerOpen = false"
    />

    <VersionHistoryDrawer
      :open="historyDrawerOpen"
      :page-id="pageId"
      :current-title="editorState.title.value"
      :current-content="activeContent"
      :can-edit="canEdit"
      @close="historyDrawerOpen = false"
      @restored="handleVersionRestored"
    />

    <ConfirmDialog
      :open="Boolean(pendingDeletePageId)"
      title="Delete Page"
      message="Remove this page from the space tree? This action cannot be undone."
      confirm-label="Delete"
      :danger="true"
      @confirm="confirmDeletePage"
      @cancel="pendingDeletePageId = null"
    />

    <ToastHost />
  </AppLayout>
</template>

<style scoped>
.editor-shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.editor-shell__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: var(--panel-color);
  border-bottom: 1px solid var(--border-color);
}

.editor-shell__workspace {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.editor-shell__main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.editor-shell__footer-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 10px 16px;
  background: var(--panel-color);
  border-top: 1px solid var(--border-color);
}
</style>
