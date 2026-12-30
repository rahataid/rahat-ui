'use client';

import { useEffect, useCallback, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface UseUnsavedChangesOptions {
  hasUnsavedChanges: boolean;
  onConfirm?: () => void;
  onDiscard?: () => void;
}

export function useUnsavedChanges({
  hasUnsavedChanges,
  onConfirm,
  onDiscard,
}: UseUnsavedChangesOptions) {
  const router = useRouter();
  const pathname = usePathname();
  const [showDialog, setShowDialog] = useState(false);
  const pendingPath = useRef<string | null>(null);
  const pendingAction = useRef<'push' | 'back' | null>(null);
  const savedRef = useRef(hasUnsavedChanges);
  savedRef.current = hasUnsavedChanges;

  // Keep the original method stable across all renders
  const originalPushRef = useRef(router.push);

  // The page being left, while going back. Scenario 4 adds history entries with
  // the page's own URL, so going back is repeated until the URL changes.
  const leavingUrl = useRef<string | null>(null);
  const goBack = useCallback(() => {
    leavingUrl.current = window.location.href;
    window.history.back();
  }, []);

  // Scenario 1: Page refresh / close
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Scenario 2: Intercept link clicks
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (!savedRef.current) return;

      const target = (e.target as HTMLElement).closest('a[href]');
      if (!target) return;

      const href = target.getAttribute('href');
      const normalizedHref = href?.trim().toLowerCase();
      if (
        !href ||
        href.startsWith('#') ||
        normalizedHref?.startsWith('javascript:') ||
        normalizedHref?.startsWith('data:') ||
        normalizedHref?.startsWith('vbscript:')
      )
        return;
      if (href.startsWith('http') && !href.startsWith(window.location.origin))
        return;

      e.preventDefault();
      pendingPath.current = href;
      pendingAction.current = 'push';
      setShowDialog(true);
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  // Scenario 3: Intercept router.push and router.back
  useEffect(() => {
    const currentPush = router.push.bind(router);
    const currentBack = router.back.bind(router);

    router.push = (href: string) => {
      if (!savedRef.current) {
        return currentPush(href);
      }
      pendingPath.current = href;
      pendingAction.current = 'push';
      setShowDialog(true);
    };

    router.back = () => {
      if (!savedRef.current) {
        return goBack();
      }
      pendingAction.current = 'back';
      setShowDialog(true);
    };

    return () => {
      router.push = currentPush;
      router.back = currentBack;
    };
  }, [router, goBack]);

  // Scenario 4: Browser back/forward button
  useEffect(() => {
    const handlePopState = () => {
      if (leavingUrl.current) {
        if (window.location.href === leavingUrl.current) {
          window.history.back();
        } else {
          leavingUrl.current = null;
        }
        return;
      }
      if (!savedRef.current) return;

      pendingAction.current = 'back';
      setShowDialog(true);
      window.history.pushState(null, '', window.location.href);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // An extra entry for the back button to use up, so the page stays open
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    window.history.pushState(null, '', window.location.href);
  }, [hasUnsavedChanges]);

  const navigatePending = useCallback(() => {
    const path = pendingPath.current;
    const action = pendingAction.current;

    // Close dialog and clear pending navigation
    setShowDialog(false);
    pendingPath.current = null;
    pendingAction.current = null;

    // Navigate without asking again
    if (action === 'back') {
      goBack();
    } else if (action === 'push' && path) {
      originalPushRef.current(path);
    }
  }, [goBack]);

  const handleConfirmLeave = useCallback(() => {
    // Call onConfirm first (to save data), then navigate
    onConfirm?.();
    navigatePending();
  }, [onConfirm, navigatePending]);

  const handleDiscardLeave = useCallback(() => {
    // Skip saving (optionally discard via onDiscard), then navigate
    onDiscard?.();
    navigatePending();
  }, [onDiscard, navigatePending]);

  const handleCancelLeave = useCallback(() => {
    setShowDialog(false);
    pendingPath.current = null;
    pendingAction.current = null;
  }, []);

  return {
    showDialog,
    handleConfirmLeave,
    handleCancelLeave,
    handleDiscardLeave,
    pendingPath: pendingPath.current,
  };
}
