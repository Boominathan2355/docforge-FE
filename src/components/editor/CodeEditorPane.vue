<script setup lang="ts">
import { computed } from 'vue';
import type { CodeLanguage } from '@/types';
import { SUPPORTED_CODE_LANGUAGES } from '@/composables/useDocumentFormat';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    language: CodeLanguage;
    readonly?: boolean;
  }>(),
  {
    readonly: false,
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'update:language', language: CodeLanguage): void;
}>();

const lineNumbers = computed<number[]>(() => {
  const count = Math.max(1, props.modelValue.split(/\r\n|\r|\n/).length);
  return Array.from({ length: count }, (_, idx) => idx + 1);
});

function handleCodeInput(event: Event): void {
  const target = event.target as HTMLTextAreaElement;
  emit('update:modelValue', target.value);
}

function handleLangChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  emit('update:language', target.value as CodeLanguage);
}
</script>

<template>
  <div class="code-pane">
    <div class="code-pane__header">
      <span class="code-pane__title">Code Editor</span>
      <label class="code-pane__lang">
        <span class="sr-only">Code language</span>
        <select
          class="code-pane__select"
          :value="language"
          :disabled="readonly"
          @change="handleLangChange"
        >
          <option v-for="lang in SUPPORTED_CODE_LANGUAGES" :key="lang" :value="lang">
            {{ lang }}
          </option>
        </select>
      </label>
    </div>

    <div class="code-pane__body">
      <div class="code-pane__gutter" aria-hidden="true">
        <span v-for="line in lineNumbers" :key="line">{{ line }}</span>
      </div>
      <textarea
        class="code-pane__textarea"
        :value="modelValue"
        :readonly="readonly"
        aria-label="Code editor"
        spellcheck="false"
        @input="handleCodeInput"
      />
    </div>
  </div>
</template>

<style scoped>
.code-pane {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 420px;
  background: #0f172a;
  color: #e2e8f0;
  border-top: 1px solid #334155;
}

.code-pane__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
}

.code-pane__title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #e2e8f0;
}

.code-pane__select {
  background: #0f172a;
  color: #e2e8f0;
  border: 1px solid #334155;
  border-radius: var(--radius-sm);
  padding: 4px 8px;
  font-family: var(--font-mono);
  font-size: 12px;
}

.code-pane__body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.code-pane__gutter {
  display: flex;
  flex-direction: column;
  padding: 14px 10px;
  background: #1e293b;
  border-right: 1px solid #334155;
  font-family: var(--font-mono);
  font-size: 12.5px;
  line-height: 1.65;
  color: #e2e8f0;
  opacity: 0.55;
  text-align: right;
  user-select: none;
}

.code-pane__textarea {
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

.code-pane__textarea:focus {
  outline: none;
}
</style>
