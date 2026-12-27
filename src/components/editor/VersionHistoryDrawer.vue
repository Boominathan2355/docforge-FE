<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import SkeletonLoader from '@/components/common/SkeletonLoader.vue';
import { useToast } from '@/composables/useToast';
import { apiFetch } from '@/utils/api-client';

export interface PageVersionItem {
  _id?: string;
  versionNumber: number;
  title: string;
  content: string;
  changeNote?: string;
  changedBy?: {
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
  } | null;
  createdAt: string;
}

interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

const props = withDefaults(
  defineProps<{
    open: boolean;
    pageId: string;
    currentTitle: string;
    currentContent: string;
    canEdit?: boolean;
  }>(),
  {
    canEdit: false,
  },
);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'restored', page: { title: string; content: string; updatedAt?: string; updatedBy?: string }): void;
}>();

const toast = useToast();
const loading = ref<boolean>(false);
const restoring = ref<boolean>(false);
const versions = ref<PageVersionItem[]>([]);
const selectedVersion = ref<PageVersionItem | null>(null);
const viewTab = ref<'diff' | 'source'>('diff');
const pendingRestoreVersion = ref<number | null>(null);

async function loadVersions(): Promise<void> {
  if (!props.pageId) return;
  loading.value = true;
  try {
    const data = await apiFetch<{ versions?: PageVersionItem[] }>(
      `/api/pages/${props.pageId}/versions`,
    );
    versions.value = Array.isArray(data.versions) ? data.versions : [];
    selectedVersion.value = versions.value[0] || null;
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to load version history', 'error');
    versions.value = [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => [props.open, props.pageId] as const,
  ([isOpen]) => {
    if (isOpen) {
      void loadVersions();
    }
  },
  { immediate: true },
);

function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText.replace(/\r\n/g, '\n').split('\n');
  const newLines = newText.replace(/\r\n/g, '\n').split('\n');
  const maxLen = Math.max(oldLines.length, newLines.length);
  const result: DiffLine[] = [];

  for (let i = 0; i < maxLen; i += 1) {
    const o = oldLines[i];
    const n = newLines[i];
    if (o === n && o !== undefined) {
      result.push({ type: 'same', text: o });
    } else {
      if (o !== undefined) {
        result.push({ type: 'removed', text: o });
      }
      if (n !== undefined) {
        result.push({ type: 'added', text: n });
      }
    }
  }
  return result;
}

const diffLines = computed<DiffLine[]>(() => {
  if (!selectedVersion.value) return [];
  return computeLineDiff(selectedVersion.value.content || '', props.currentContent || '');
});

async function confirmRestore(): Promise<void> {
  if (pendingRestoreVersion.value === null) return;
  const targetVersion = pendingRestoreVersion.value;
  pendingRestoreVersion.value = null;
  restoring.value = true;
  try {
    const data = await apiFetch<{
      page?: {
        title?: string;
        content?: string;
        updatedAt?: string;
        updatedBy?: { name?: string } | string;
      };
    }>(`/api/pages/${props.pageId}/versions/${targetVersion}/restore`, {
      method: 'POST',
    });
    const restoredTitle = data.page?.title ?? selectedVersion.value?.title ?? props.currentTitle;
    const restoredContent = data.page?.content ?? selectedVersion.value?.content ?? '';
    const updatedBy =
      typeof data.page?.updatedBy === 'object' && data.page?.updatedBy
        ? data.page.updatedBy.name
        : undefined;

    emit('restored', {
      title: restoredTitle,
      content: restoredContent,
      updatedAt: data.page?.updatedAt,
      updatedBy,
    });
    toast.push(`Restored version v${targetVersion}`, 'success');
    await loadVersions();
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to restore version', 'error');
  } finally {
    restoring.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="history-backdrop" @click.self="emit('close')">
      <aside class="history-drawer card" role="dialog" aria-modal="true" aria-label="Document version history">
        <div class="history-drawer__header">
          <div>
            <h2 class="history-drawer__title">Version History</h2>
            <p class="history-drawer__subtitle">{{ versions.length }} saved snapshot(s)</p>
          </div>
          <button type="button" class="symbol-btn" aria-label="Close history" @click="emit('close')">
            ×
          </button>
        </div>

        <SkeletonLoader v-if="loading" :lines="4" />

        <EmptyState
          v-else-if="versions.length === 0"
          title="No prior versions yet"
          description="Snapshots are created automatically each time you update this document."
        />

        <div v-else class="history-drawer__body">
          <div class="history-drawer__list" role="listbox" aria-label="Document versions">
            <button
              v-for="ver in versions"
              :key="ver.versionNumber"
              type="button"
              class="history-drawer__item card"
              :class="{ 'history-drawer__item--active': selectedVersion?.versionNumber === ver.versionNumber }"
              @click="selectedVersion = ver"
            >
              <div class="history-drawer__item-top">
                <span class="chip chip--accent">v{{ ver.versionNumber }}</span>
                <time class="history-drawer__time">{{ new Date(ver.createdAt).toLocaleString() }}</time>
              </div>
              <strong class="history-drawer__item-title">{{ ver.title }}</strong>
              <span class="history-drawer__item-meta">
                {{ ver.changedBy?.name || 'System' }}
                <template v-if="ver.changeNote"> · {{ ver.changeNote }}</template>
              </span>
            </button>
          </div>

          <div v-if="selectedVersion" class="history-drawer__detail card">
            <div class="history-drawer__detail-bar">
              <div class="history-drawer__tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  class="btn btn--sm"
                  :class="{ 'btn--primary': viewTab === 'diff' }"
                  :aria-selected="viewTab === 'diff'"
                  @click="viewTab = 'diff'"
                >
                  Changes vs Current
                </button>
                <button
                  type="button"
                  role="tab"
                  class="btn btn--sm"
                  :class="{ 'btn--primary': viewTab === 'source' }"
                  :aria-selected="viewTab === 'source'"
                  @click="viewTab = 'source'"
                >
                  Snapshot Source
                </button>
              </div>

              <button
                v-if="canEdit"
                type="button"
                class="btn btn--primary btn--sm"
                :disabled="restoring"
                @click="pendingRestoreVersion = selectedVersion.versionNumber"
              >
                {{ restoring ? 'Restoring…' : `Restore v${selectedVersion.versionNumber}` }}
              </button>
            </div>

            <div v-if="viewTab === 'diff'" class="history-drawer__diff">
              <div class="history-drawer__diff-title">
                <span>Snapshot Title:</span>
                <strong>{{ selectedVersion.title }}</strong>
              </div>
              <pre class="history-drawer__code"><code
                v-for="(line, idx) in diffLines"
                :key="idx"
                class="history-drawer__line"
                :class="`history-drawer__line--${line.type}`"
              >{{ line.type === 'added' ? '+ ' : line.type === 'removed' ? '− ' : '  ' }}{{ line.text }}
</code></pre>
            </div>

            <div v-else class="history-drawer__diff">
              <pre class="history-drawer__code"><code>{{ selectedVersion.content }}</code></pre>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <ConfirmDialog
      :open="pendingRestoreVersion !== null"
      title="Restore Version"
      :message="`Restore document to version v${pendingRestoreVersion}? Current content will be saved as a new snapshot first.`"
      confirm-label="Restore"
      @confirm="confirmRestore"
      @cancel="pendingRestoreVersion = null"
    />
  </Teleport>
</template>

<style scoped>
.history-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: color-mix(in srgb, var(--ink-color) 35%, transparent);
  display: flex;
  justify-content: flex-end;
}

.history-drawer {
  width: 100%;
  max-width: 680px;
  height: 100%;
  border-radius: 0;
  border-right: none;
  padding: 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.history-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.history-drawer__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.history-drawer__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--muted-text);
}

.history-drawer__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  flex: 1;
}

.history-drawer__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 220px;
  overflow-y: auto;
}

.history-drawer__item {
  text-align: left;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  background: var(--surface-color);
  font: inherit;
  color: var(--ink-color);
}

.history-drawer__item--active {
  border-color: var(--accent-color);
  background: var(--surface-subtle);
}

.history-drawer__item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.history-drawer__time {
  font-size: 11.5px;
  color: var(--muted-text);
}

.history-drawer__item-title {
  font-size: 13.5px;
}

.history-drawer__item-meta {
  font-size: 12px;
  color: var(--muted-text);
}

.history-drawer__detail {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
}

.history-drawer__detail-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.history-drawer__tabs {
  display: flex;
  gap: 6px;
}

.history-drawer__diff {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  flex: 1;
}

.history-drawer__diff-title {
  display: flex;
  gap: 6px;
  font-size: 12.5px;
  color: var(--muted-text);
}

.history-drawer__code {
  margin: 0;
  padding: 12px;
  border-radius: var(--radius-md);
  background: #0f172a;
  color: #e2e8f0;
  border: 1px solid #334155;
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.55;
  overflow: auto;
  flex: 1;
  white-space: pre-wrap;
  word-break: break-word;
}

.history-drawer__line {
  display: block;
}

.history-drawer__line--added {
  color: #e2e8f0;
  background: rgba(34, 197, 94, 0.16);
}

.history-drawer__line--removed {
  color: #e2e8f0;
  background: rgba(239, 68, 68, 0.18);
}
</style>
