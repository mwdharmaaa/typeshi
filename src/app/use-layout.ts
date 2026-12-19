import { useCallback, useEffect, useState } from 'react';

export type PanelKey = 'explorer' | 'agent' | 'terminal';

export type LayoutState = {
  explorer: boolean;
  agent: boolean;
  terminal: boolean;
  terminalHeight: number;
  runOutput: boolean;
  runOutputHeight: number;
};

const STORAGE_KEY = 'typeshi:layout:v1';
const MIN_TERMINAL = 132;
const MAX_TERMINAL = 600;
const MIN_RUN_OUTPUT = 120;
const MAX_RUN_OUTPUT = 520;
const DEFAULT_RUN_OUTPUT_HEIGHT = 228;

const DEFAULTS: LayoutState = {
  explorer: true,
  agent: true,
  terminal: true,
  terminalHeight: 240,
  runOutput: false,
  runOutputHeight: DEFAULT_RUN_OUTPUT_HEIGHT,
};

function clampHeight(value: number): number {
  if (!Number.isFinite(value)) return DEFAULTS.terminalHeight;
  return Math.min(MAX_TERMINAL, Math.max(MIN_TERMINAL, Math.round(value)));
}

function clampRunOutputHeight(value: number): number {
  if (!Number.isFinite(value)) return DEFAULTS.runOutputHeight;
  return Math.min(MAX_RUN_OUTPUT, Math.max(MIN_RUN_OUTPUT, Math.round(value)));
}

function readLayout(): LayoutState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<LayoutState>;
    return {
      explorer: parsed.explorer ?? DEFAULTS.explorer,
      agent: parsed.agent ?? DEFAULTS.agent,
      terminal: parsed.terminal ?? DEFAULTS.terminal,
      terminalHeight: clampHeight(Number(parsed.terminalHeight ?? DEFAULTS.terminalHeight)),
      runOutput: parsed.runOutput ?? DEFAULTS.runOutput,
      runOutputHeight: clampRunOutputHeight(
        Number(parsed.runOutputHeight ?? DEFAULTS.runOutputHeight),
      ),
    };
  } catch {
    return DEFAULTS;
  }
}

export function useLayout(): {
  layout: LayoutState;
  toggle: (panel: PanelKey) => void;
  show: (panel: PanelKey) => void;
  setTerminalHeight: (height: number) => void;
  showRunOutput: () => void;
  hideRunOutput: () => void;
  setRunOutputHeight: (height: number) => void;
} {
  const [layout, setLayout] = useState<LayoutState>(readLayout);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  }, [layout]);

  const toggle = useCallback((panel: PanelKey) => {
    setLayout((current) => ({ ...current, [panel]: !current[panel] }));
  }, []);

  const show = useCallback((panel: PanelKey) => {
    setLayout((current) => ({ ...current, [panel]: true }));
  }, []);

  const setTerminalHeight = useCallback((height: number) => {
    setLayout((current) => ({ ...current, terminalHeight: clampHeight(height) }));
  }, []);

  const showRunOutput = useCallback(() => {
    setLayout((current) => (current.runOutput ? current : { ...current, runOutput: true }));
  }, []);

  const hideRunOutput = useCallback(() => {
    setLayout((current) => ({ ...current, runOutput: false }));
  }, []);

  const setRunOutputHeight = useCallback((height: number) => {
    setLayout((current) => ({ ...current, runOutputHeight: clampRunOutputHeight(height) }));
  }, []);

  return {
    layout,
    toggle,
    show,
    setTerminalHeight,
    showRunOutput,
    hideRunOutput,
    setRunOutputHeight,
  };
}
