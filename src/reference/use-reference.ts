import { useCallback, useState } from 'react';
import type { CodeSegment } from '@shared/types';
import {
  closeReferenceItem,
  closeReferencePane,
  createReferenceState,
  openReferenceItem,
  selectReferenceItem,
  setReferenceWidth,
  toggleReferenceMaximized,
} from './reference-state';
import type { ReferenceItem, ReferenceState } from './reference-state';

export type ReferenceApi = {
  items: ReferenceItem[];
  activeId: string | null;
  active: ReferenceItem | null;
  open: boolean;
  width: number;
  maximized: boolean;
  openItem: (id: string, segment: CodeSegment) => void;
  selectItem: (id: string) => void;
  closeItem: (id: string) => void;
  closePane: () => void;
  resize: (width: number) => void;
  toggleMaximized: () => void;
};

export function useReference(): ReferenceApi {
  const [state, setState] = useState<ReferenceState>(() => createReferenceState());
  const active = state.items.find((item) => item.id === state.activeId) ?? null;

  const openItem = useCallback((id: string, segment: CodeSegment) => {
    setState((current) => openReferenceItem(current, id, segment));
  }, []);

  const selectItem = useCallback((id: string) => {
    setState((current) => selectReferenceItem(current, id));
  }, []);

  const closeItem = useCallback((id: string) => {
    setState((current) => closeReferenceItem(current, id));
  }, []);

  const closePane = useCallback(() => {
    setState((current) => closeReferencePane(current));
  }, []);

  const resize = useCallback((width: number) => {
    setState((current) => setReferenceWidth(current, width));
  }, []);

  const toggleMaximized = useCallback(() => {
    setState((current) => toggleReferenceMaximized(current));
  }, []);

  return {
    items: state.items,
    activeId: state.activeId,
    active,
    open: state.open,
    width: state.width,
    maximized: state.maximized,
    openItem,
    selectItem,
    closeItem,
    closePane,
    resize,
    toggleMaximized,
  };
}
