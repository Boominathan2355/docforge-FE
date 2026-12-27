import { onBeforeUnmount, onMounted } from 'vue';

export function useKeyboardShortcuts(
  shortcutMap: Record<string, (event: KeyboardEvent) => void> = {},
): void {
  function handleKeydown(event: KeyboardEvent): void {
    const isMod = event.metaKey || event.ctrlKey;
    const key = String(event.key || '').toLowerCase();
    const combo = `${isMod ? 'mod+' : ''}${event.shiftKey ? 'shift+' : ''}${key}`;

    const handler = shortcutMap[combo] || shortcutMap[key];
    if (typeof handler === 'function') {
      event.preventDefault();
      handler(event);
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleKeydown);
  });
}
