import { useState, useEffect, useCallback } from 'react';

const VALID_TABS = new Set(['search', 'fleet', 'empty-legs', 'client', 'operator', 'broker', 'about']);

function parseHashTab() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim();
  return VALID_TABS.has(raw) ? raw : 'search';
}

/**
 * Syncs active view tab with window.location.hash so page refreshes
 * and browser back/forward navigation preserve the current view.
 */
export function useHashRoute(defaultTab = 'search') {
  const [activeTab, setActiveTabState] = useState(() => {
    const fromHash = parseHashTab();
    return fromHash || defaultTab;
  });

  useEffect(() => {
    const onHashChange = () => {
      setActiveTabState(parseHashTab());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActiveTab = useCallback((tab) => {
    const next = VALID_TABS.has(tab) ? tab : 'search';
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`;
    }
    setActiveTabState(next);
  }, []);

  return [activeTab, setActiveTab];
}
