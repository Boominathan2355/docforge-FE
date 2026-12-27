import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

export function useDebouncedRef<T>(sourceRef: Ref<T>, delay = 300): Ref<T> {
  const debounced = ref(sourceRef.value) as Ref<T>;
  let timer: ReturnType<typeof setTimeout> | null = null;

  watch(sourceRef, (value) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      debounced.value = value;
    }, delay);
  });

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer);
  });

  return debounced;
}
