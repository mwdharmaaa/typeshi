import type { CodeSegment } from '@shared/types';

export type ReferenceItem = {
  id: string;
  path: string;
  language: string;
  code: string;
};

export type ReferenceState = {
  items: ReferenceItem[];
  activeId: string | null;
  open: boolean;
  width: number;
  maximized: boolean;
};

export const MIN_REFERENCE_WIDTH = 340;
export const MAX_REFERENCE_WIDTH = 960;
export const DEFAULT_REFERENCE_WIDTH = 560;

export function clampReferenceWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_REFERENCE_WIDTH;
  return Math.min(MAX_REFERENCE_WIDTH, Math.max(MIN_REFERENCE_WIDTH, Math.round(width)));
}

export function createReferenceState(
  width = DEFAULT_REFERENCE_WIDTH,
): ReferenceState {
  return {
    items: [],
    activeId: null,
    open: false,
    width: clampReferenceWidth(width),
    maximized: false,
  };
}

export function openReferenceItem(
  state: ReferenceState,
  id: string,
  segment: CodeSegment,
): ReferenceState {
  const item: ReferenceItem = {
    id,
    path: segment.path,
    language: segment.language,
    code: segment.code,
  };
  const exists = state.items.some((entry) => entry.id === id);

  return {
    ...state,
    items: exists
      ? state.items.map((entry) => (entry.id === id ? item : entry))
      : [...state.items, item],
    activeId: id,
    open: true,
  };
}

export function selectReferenceItem(state: ReferenceState, id: string): ReferenceState {
  if (!state.items.some((item) => item.id === id)) return state;
  return { ...state, activeId: id };
}

export function closeReferenceItem(state: ReferenceState, id: string): ReferenceState {
  const index = state.items.findIndex((item) => item.id === id);
  if (index === -1) return state;

  const items = state.items.filter((item) => item.id !== id);

  if (items.length === 0) {
    return { ...state, items, activeId: null, open: false, maximized: false };
  }

  const activeId =
    state.activeId === id ? items[Math.min(index, items.length - 1)].id : state.activeId;

  return { ...state, items, activeId };
}

export function closeReferencePane(state: ReferenceState): ReferenceState {
  return { ...state, open: false, maximized: false };
}

export function setReferenceWidth(state: ReferenceState, width: number): ReferenceState {
  return { ...state, width: clampReferenceWidth(width) };
}

export function toggleReferenceMaximized(state: ReferenceState): ReferenceState {
  if (!state.open) return state;
  return { ...state, maximized: !state.maximized };
}
