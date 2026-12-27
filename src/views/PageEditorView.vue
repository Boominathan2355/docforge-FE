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
import CommentPane from '@/components/comments/CommentPane.vue';
import AttachmentTray from '@/components/attachments/AttachmentTray.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useEditorStore } from '@/stores/editor.store';
import { usePermissionsStore } from '@/stores/permissions.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { useEditorState } from '@/composables/useEditorState';
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts';
import { useToast } from '@/composables/useToast';
import { computeDocumentStats } from '@/utils/document-stats';
import {
  copyActiveSource,
  exportDocumentAsHtml,
  exportDocumentAsMarkdown,
} from '@/utils/editor-export';
import {
  SAMPLE_CODE,
  SAMPLE_HTML,
  SAMPLE_MARKDOWN,
  SAMPLE_TITLE,
} from '@/demo/sample-content';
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
const pageId = computed<string>(() => String(route.params.pageId || 'pg-rbac'));

const isEditing = ref<boolean>(false);
const mode = ref<EditorMode>('preview');
const sources = reactive<Required<EditorSources>>({
  markdown: SAMPLE_MARKDOWN,
  html: SAMPLE_HTML,
  code: SAMPLE_CODE,
});

const splitPaneRef = ref<InstanceType<typeof MarkdownSplitPane> | null>(null);
const permDrawerOpen = ref<boolean>(false);
const showComments = ref<boolean>(false);
const showAttachments = ref<boolean>(false);
const pendingDeletePageId = ref<string | null>(null);

const comments = ref<Comment[]>([
  {
    id: 'cmt-1',
    page: 'pg-rbac',
    space: 'spc-arch',
    parentComment: null,
    body: 'Confirmed that explicit deny takes precedence over inherited space grants.',
    createdBy: 'Maya Lin',
    createdAt: new Date().toISOString(),
  },
]);

const attachments = ref<Attachment[]>([
  {
    id: 'att-1',
    pageId: 'pg-rbac',
    fileName: 'rbac-precedence-matrix.pdf',
    fileUrl: '#',
    fileSize: 245760,
    uploadedBy: 'Alex Rivera',
  },
]);

const editorState = useEditorState(
  {
    title: SAMPLE_TITLE,
    content: SAMPLE_MARKDOWN,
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

function syncEditorForPage(id: string): void {
  const nodeTitle =
    workspace.pageTree.flatMap((n) => [n, ...(n.children || [])]).find((n) => n.id === id)?.title ||
    SAMPLE_TITLE;
  editorState.title.value = nodeTitle;
  editorStore.loadPage({
    id,
    title: nodeTitle,
    content: activeContent.value,
    format: editorState.format.value,
    codeLang: editorState.codeLang.value,
    createdBy: editorStore.createdBy || auth.user?.name || 'Alex Rivera',
    updatedBy: auth.user?.name || editorStore.updatedBy || 'Alex Rivera',
  });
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
  }
}

function handleSourceUpdate(nextFormat: ContentFormat, nextValue: string): void {
  sources[nextFormat] = nextValue;
  editorState.updateContent(nextValue);
}

function handleCodeLangUpdate(nextLang: CodeLanguage): void {
  editorState.setCodeLang(nextLang);
}

function handleInsertSnippet(snippet: MarkdownSnippet): void {
  splitPaneRef.value?.insertSnippet(snippet);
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
  isEditing.value = true;
  mode.value = editorState.format.value;
}

function cancelEdit(): void {
  isEditing.value = false;
  mode.value = 'preview';
}

async function handleUpdate(): Promise<void> {
  const actorName = auth.user?.name || 'Alex Rivera';
  await editorStore.persistDraft({
    content: activeContent.value,
    format: editorState.format.value,
    codeLang: editorState.codeLang.value,
    actorName,
  });
  await editorStore.publishPage(actorName);
  emit('change', {
    content: activeContent.value,
    format: editorState.format.value,
    codeLang: editorState.codeLang.value,
  });
  isEditing.value = false;
  mode.value = 'preview';
  toast.push('Page updated', 'success');
}

function handleSelectPage(targetId: string): void {
  void router.push(`/projects/${projectId.value}/products/${productId.value}/pages/${targetId}`);
}

function handleCreatePage(): void {
  const created = workspace.createPage({ title: 'Untitled Page', spaceId: 'spc-arch' });
  sources.markdown = `# ${created.title}\n\n`;
  editorState.updateContent(sources.markdown);
  isEditing.value = true;
  mode.value = 'markdown';
  toast.push(`Created "${created.title}"`, 'success');
  handleSelectPage(created.id);
}

function confirmDeletePage(): void {
  if (!pendingDeletePageId.value) return;
  workspace.deletePage(pendingDeletePageId.value);
  toast.push('Page removed from tree', 'info');
  pendingDeletePageId.value = null;
}

function handleCreateComment(payload: { body: string; parentId?: string | null }): void {
  comments.value = [
    ...comments.value,
    {
      id: `cmt-${Date.now()}`,
      page: pageId.value,
      space: 'spc-arch',
      parentComment: payload.parentId ?? null,
      body: payload.body,
      createdBy: auth.user?.name || 'Alex Rivera',
      createdAt: new Date().toISOString(),
    },
  ];
}

function handleDeleteComment(commentId: string): void {
  comments.value = comments.value.filter((c) => c.id !== commentId);
}

function handleUploadAttachments(files: File[]): void {
  const added: Attachment[] = files.map((file, idx) => ({
    id: `att-${Date.now()}-${idx}`,
    pageId: pageId.value,
    fileName: file.name,
    fileUrl: '#',
    fileSize: file.size,
    uploadedBy: auth.user?.name || 'Alex Rivera',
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
      { label: projectId, to: `/projects/${projectId}` },
      { label: productId, to: `/projects/${projectId}/products/${productId}` },
      { label: editorState.title.value || pageId },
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
        @update:title="(val) => (editorState.title.value = val)"
        @open-permissions="permDrawerOpen = true"
        @toggle-comments="showComments = !showComments"
        @toggle-attachments="showAttachments = !showAttachments"
        @start-edit="startEdit"
        @cancel-edit="cancelEdit"
        @update="handleUpdate"
        @add-page="handleCreatePage"
      />

      <div v-if="isEditing" class="editor-shell__bar">
        <EditorModeTabs
          :model-value="mode"
          :can-edit="canEdit"
          @update:model-value="handleModeChange"
        />
      </div>

      <MarkdownToolbar
        v-if="isEditing && mode === 'markdown'"
        :disabled="!canEdit"
        @insert="handleInsertSnippet"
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
          :can-comment="canEdit"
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
</style>
