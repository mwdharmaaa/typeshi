import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TypeshiBridge } from '@shared/desktop';
import { errorMessage } from '@/lib/format';

export type DesktopShell = {
  bridge: TypeshiBridge | null;
  maximized: boolean;
  minimizeWindow: () => void;
  toggleMaximizeWindow: () => void;
  closeWindow: () => void;
  chooseWorkspace: () => Promise<boolean>;
  revealWorkspace: () => Promise<void>;
};

export function useDesktopShell(onError: (message: string) => void): DesktopShell {
  const bridge = typeof window === 'undefined' ? null : (window.typeshi ?? null);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!bridge) return;
    return bridge.window.onMaximizeChange(setMaximized);
  }, [bridge]);

  const guard = useCallback(
    (action: () => Promise<void>): void => {
      void action().catch((error: unknown) => onError(errorMessage(error)));
    },
    [onError],
  );

  const minimizeWindow = useCallback(() => {
    if (bridge) guard(() => bridge.window.minimize());
  }, [bridge, guard]);

  const toggleMaximizeWindow = useCallback(() => {
    if (bridge) guard(() => bridge.window.toggleMaximize());
  }, [bridge, guard]);

  const closeWindow = useCallback(() => {
    if (bridge) guard(() => bridge.window.close());
  }, [bridge, guard]);

  const chooseWorkspace = useCallback(async (): Promise<boolean> => {
    if (!bridge) return false;

    try {
      const result = await bridge.workspace.choose();
      return result.changed;
    } catch (error) {
      onError(errorMessage(error));
      return false;
    }
  }, [bridge, onError]);

  const revealWorkspace = useCallback(() => {
    if (bridge) guard(() => bridge.workspace.reveal());
  }, [bridge, guard]);

  return useMemo(
    () => ({
      bridge,
      maximized,
      minimizeWindow,
      toggleMaximizeWindow,
      closeWindow,
      chooseWorkspace,
      revealWorkspace,
    }),
    [
      bridge,
      maximized,
      minimizeWindow,
      toggleMaximizeWindow,
      closeWindow,
      chooseWorkspace,
      revealWorkspace,
    ],
  );
}
