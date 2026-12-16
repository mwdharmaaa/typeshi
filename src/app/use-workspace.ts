import { useCallback, useEffect, useState } from 'react';
import type { FilePayload, WorkspaceTree } from '@shared/types';
import { api } from '@/api/client';
import { errorMessage, languageOf } from '@/lib/format';

export type OpenFile = FilePayload & { language: string };

export type WorkspaceApi = {
  tree: WorkspaceTree | null;
  files: OpenFile[];
  activePath: string | null;
  activeFile: OpenFile | null;
  loading: boolean;
  openingPath: string | null;
  reset: () => void;
  refresh: () => Promise<void>;
  open: (path: string) => Promise<boolean>;
  close: (path: string) => void;
  saveFile: (path: string, content: string) => Promise<boolean>;
  createFile: (path: string) => Promise<boolean>;
  deleteFile: (path: string) => Promise<boolean>;
};

export function useWorkspace(onError: (message: string) => void): WorkspaceApi {
  const [tree, setTree] = useState<WorkspaceTree | null>(null);
  const [files, setFiles] = useState<OpenFile[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openingPath, setOpeningPath] = useState<string | null>(null);

  const reset = useCallback(() => {
    setFiles([]);
    setActivePath(null);
    setTree(null);
    setOpeningPath(null);
    setLoading(true);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setTree(await api.workspace());
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const open = useCallback(
    async (path: string): Promise<boolean> => {
      if (files.some((file) => file.path === path)) {
        setActivePath(path);
        return true;
      }

      setOpeningPath(path);

      try {
        const payload = await api.file(path);
        setFiles((current) =>
          current.some((file) => file.path === payload.path)
            ? current
            : [...current, { ...payload, language: languageOf(payload.path) }],
        );
        setActivePath(payload.path);
        return true;
      } catch (error) {
        onError(errorMessage(error));
        return false;
      } finally {
        setOpeningPath(null);
      }
    },
    [files, onError],
  );

  const close = useCallback(
    (path: string) => {
      const index = files.findIndex((file) => file.path === path);
      const remaining = files.filter((file) => file.path !== path);
      setFiles(remaining);

      if (activePath === path) {
        setActivePath(remaining[Math.min(index, remaining.length - 1)]?.path ?? null);
      }
    },
    [activePath, files],
  );

  const saveFile = useCallback(
    async (path: string, content: string): Promise<boolean> => {
      try {
        await api.saveFile(path, content);
        setFiles((current) =>
          current.map((file) =>
            file.path === path ? { ...file, content, size: content.length } : file,
          ),
        );
        await refresh();
        return true;
      } catch (error) {
        onError(errorMessage(error));
        return false;
      }
    },
    [onError, refresh],
  );

  const createFile = useCallback(
    async (path: string): Promise<boolean> => {
      try {
        await api.createFile(path);
        await refresh();
        await open(path);
        return true;
      } catch (error) {
        onError(errorMessage(error));
        return false;
      }
    },
    [onError, open, refresh],
  );

  const deleteFile = useCallback(
    async (path: string): Promise<boolean> => {
      try {
        await api.deleteFile(path);
        close(path);
        await refresh();
        return true;
      } catch (error) {
        onError(errorMessage(error));
        return false;
      }
    },
    [close, onError, refresh],
  );

  const activeFile = files.find((file) => file.path === activePath) ?? null;

  return {
    tree,
    files,
    activePath,
    activeFile,
    loading,
    openingPath,
    reset,
    refresh,
    open,
    close,
    saveFile,
    createFile,
    deleteFile,
  };
}
