export type PreviewState = {
  path: string;
  revision: number;
};

export function openPreview(current: PreviewState | null, path: string): PreviewState {
  return {
    path,
    revision: current?.path === path ? current.revision + 1 : 1,
  };
}

export function reloadPreview(current: PreviewState | null): PreviewState | null {
  return current ? { ...current, revision: current.revision + 1 } : current;
}
