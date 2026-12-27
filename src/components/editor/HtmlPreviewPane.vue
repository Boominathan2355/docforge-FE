<script setup lang="ts">
import { computed } from 'vue';
import { sanitizeHtmlFragment } from '@/utils/html-sanitizer';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    readonly?: boolean;
    split?: boolean;
  }>(),
  {
    readonly: false,
    split: false,
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const sanitizedBody = computed<string>(() => sanitizeHtmlFragment(props.modelValue));

const srcDoc = computed<string>(
  () =>
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><style>:root{color-scheme:light dark;}body{font-family:system-ui,sans-serif;line-height:1.6;padding:20px;margin:0;color:#0f172a;background:#ffffff;}pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;overflow:auto;}blockquote{border-left:3px solid #0ea5e9;padding:4px 12px;margin:1em 0;color:#475569;}@media (prefers-color-scheme:dark){body{color:#e2e8f0;background:#0f172a;}blockquote{color:#94a3b8;}}</style></head><body>${sanitizedBody.value}</body></html>`,
);

function handleInput(event: Event): void {
  const target = event.target as HTMLTextAreaElement;
  emit('update:modelValue', target.value);
}
</script>

<template>
  <div class="html-pane" :class="{ 'html-pane--single': !split }">
    <div class="html-pane__editor">
      <div class="html-pane__label">HTML Source</div>
      <textarea
        class="html-pane__textarea"
        :value="modelValue"
        :readonly="readonly"
        aria-label="HTML source editor"
        spellcheck="false"
        @input="handleInput"
      />
    </div>

    <div v-if="split" class="html-pane__preview">
      <div class="html-pane__label html-pane__label--light">Sanitized Sandbox Preview</div>
      <iframe
        class="html-pane__frame"
        title="HTML document preview"
        sandbox="allow-same-origin"
        :srcdoc="srcDoc"
      />
    </div>
  </div>
</template>

<style scoped>
.html-pane {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  flex: 1;
  min-height: 420px;
  border-top: 1px solid var(--border-color);
}

.html-pane--single {
  grid-template-columns: minmax(0, 1fr);
}

.html-pane__editor {
  display: flex;
  flex-direction: column;
  background: #0f172a;
  color: #e2e8f0;
  border-right: 1px solid #334155;
}

.html-pane__preview {
  display: flex;
  flex-direction: column;
  background: var(--panel-color);
}

.html-pane__label {
  padding: 6px 12px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #1e293b;
  color: #e2e8f0;
  border-bottom: 1px solid #334155;
}

.html-pane__label--light {
  background: var(--surface-subtle);
  color: var(--muted-text);
  border-bottom-color: var(--border-color);
}

.html-pane__textarea {
  flex: 1;
  width: 100%;
  min-height: 360px;
  border: none;
  resize: none;
  padding: 14px 16px;
  background: #0f172a;
  color: #e2e8f0;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.65;
}

.html-pane__textarea:focus {
  outline: none;
}

.html-pane__frame {
  flex: 1;
  width: 100%;
  min-height: 360px;
  border: none;
  background: var(--panel-color);
}

@media (max-width: 900px) {
  .html-pane {
    grid-template-columns: minmax(0, 1fr);
  }
  .html-pane__editor {
    border-right: none;
    border-bottom: 1px solid #334155;
  }
}
</style>
