import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/**
 * Sets the native `title` attribute on a View's DOM node so a clipped label
 * shows in full on hover. React Native Web drops unknown props such as
 * `title`, so passing it through JSX does nothing; this writes it directly.
 * Returns a ref to attach to the element. A no-op off the web.
 */
export const useNativeTooltip = <T,>(text: string | null | undefined) => {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }
    const node = ref.current as unknown as HTMLElement | null;
    if (!node || typeof node.setAttribute !== 'function') {
      return;
    }
    if (text) {
      node.setAttribute('title', text);
    } else {
      node.removeAttribute('title');
    }
  }, [text]);
  return ref;
};
