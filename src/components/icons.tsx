import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Glyph({ size = 16, children, ...rest }: IconProps & { children: ReactNode }): ReactNode {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function ChevronIcon({ open, ...props }: IconProps & { open: boolean }): ReactNode {
  return (
    <Glyph {...props}>
      <path d={open ? 'M4 6l4 4 4-4' : 'M6 4l4 4-4 4'} />
    </Glyph>
  );
}

export function FolderIcon({ open, ...props }: IconProps & { open: boolean }): ReactNode {
  return (
    <Glyph {...props}>
      {open ? (
        <path d="M2 12.2V5.4A1.4 1.4 0 0 1 3.4 4h2.3l1.2 1.4h4.3A1.4 1.4 0 0 1 12.6 6.8v.4M2 12.2l1.6-3.6a1.2 1.2 0 0 1 1.1-.7h8.5a1 1 0 0 1 .9 1.4l-1.3 3a1.4 1.4 0 0 1-1.3.9H3.4A1.4 1.4 0 0 1 2 12.2z" />
      ) : (
        <path d="M2 11.3V4.7A1.5 1.5 0 0 1 3.5 3.2h2.4l1.3 1.5h5.3A1.5 1.5 0 0 1 14 6.2v5.1a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.3z" />
      )}
    </Glyph>
  );
}

export function FileIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M4 2.2h4.6L12 5.6v8.2H4z" />
      <path d="M8.4 2.4v3.4H12" />
    </Glyph>
  );
}

export function TrashIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M3 4.2h10M6.4 4.2V2.6h3.2v1.6M4.6 4.2l.6 9h5.6l.6-9" />
    </Glyph>
  );
}

export function PlusIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M8 3.2v9.6M3.2 8h9.6" />
    </Glyph>
  );
}

export function RefreshIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M13 8a5 5 0 1 1-1.6-3.7M13.2 2.6V5h-2.4" />
    </Glyph>
  );
}

export function PanelLeftIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <rect x="2.2" y="3.2" width="11.6" height="9.6" rx="1.4" />
      <path d="M6.2 3.2v9.6" />
    </Glyph>
  );
}

export function BookOpenIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M8 4.2c-1.4-1-3.2-1.2-5-0.8v8.2c1.8-0.4 3.6-0.2 5 0.8 1.4-1 3.2-1.2 5-0.8V3.4c-1.8-0.4-3.6-0.2-5 0.8z" />
      <path d="M8 4.2v8.2" />
    </Glyph>
  );
}

export function SaveIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M3 2.6h7.4L12.8 5v8.4H3z" />
      <path d="M5 2.6v3.8h5V2.6M5.2 13.4V9.6h5.6v3.8" />
    </Glyph>
  );
}

export function SparkIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M8 2l1.5 3.7L13.2 7l-3.7 1.5L8 12.2 6.5 8.5 2.8 7l3.7-1.3z" />
    </Glyph>
  );
}

export function TerminalIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M2.6 4.2l3.2 3.2-3.2 3.2M8 11h5.4" />
    </Glyph>
  );
}

export function PaperclipIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M11.2 4.8l-5 5a2.1 2.1 0 0 0 3 3l5.2-5.2a3.4 3.4 0 0 0-4.8-4.8L4.3 8.1a4.7 4.7 0 0 0 6.6 6.6l4.5-4.5" />
    </Glyph>
  );
}

export function PlayIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M5.2 3.4l7.2 4.6-7.2 4.6z" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function CloseIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" />
    </Glyph>
  );
}

export function CopyIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <rect x="5.6" y="5.6" width="7.2" height="7.2" rx="1.2" />
      <path d="M10.4 5.4V4.2A1.2 1.2 0 0 0 9.2 3H4.2A1.2 1.2 0 0 0 3 4.2v5A1.2 1.2 0 0 0 4.2 10.4h1.2" />
    </Glyph>
  );
}

export function CheckIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M3.2 8.4l3 3 6.4-7" />
    </Glyph>
  );
}

export function ArrowLeftIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M12.4 8H3.6M7.2 4.4L3.6 8l3.6 3.6" />
    </Glyph>
  );
}

export function ArrowRightIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M3.6 8h8.8M8.8 4.4L12.4 8l-3.6 3.6" />
    </Glyph>
  );
}

export function KeyboardIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <rect x="2" y="4.4" width="12" height="7.2" rx="1.5" />
      <path d="M4.8 6.8h.01M7.2 6.8h.01M9.6 6.8h.01M12 6.8h.01M4.8 9.2h.01M12 9.2h.01M7 9.4h2.4" />
    </Glyph>
  );
}

export function RestartIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M3 8a5 5 0 1 0 1.6-3.7M2.8 2.6V5h2.4" />
    </Glyph>
  );
}

export function EraserIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M5.6 12.4l-2.1-2.1a1.2 1.2 0 0 1 0-1.7l4.6-4.6a1.2 1.2 0 0 1 1.7 0l2.3 2.3a1.2 1.2 0 0 1 0 1.7l-3.6 3.6H5.6zM12.6 12.4H6.8" />
    </Glyph>
  );
}

export function SendIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M13.4 2.6L7.2 8.8M13.4 2.6l-3.8 10.8-2.4-4.6L2.6 6.4z" />
    </Glyph>
  );
}

export function SettingsIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M2.6 5h6.2M12.2 5h1.2M2.6 11h1.2M7.2 11h6.2" />
      <circle cx="10.4" cy="5" r="1.6" />
      <circle cx="5.6" cy="11" r="1.6" />
    </Glyph>
  );
}

export function EyeIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4S1.8 8 1.8 8z" />
      <circle cx="8" cy="8" r="1.7" />
    </Glyph>
  );
}

export function EyeOffIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M6.6 4.1A6 6 0 0 1 8 4c3.8 0 6.2 4 6.2 4a10 10 0 0 1-1.7 2.1M4.2 5.2A10.3 10.3 0 0 0 1.8 8s2.4 4 6.2 4c1 0 1.9-.2 2.7-.5" />
      <path d="M2.4 2.4l11.2 11.2" />
    </Glyph>
  );
}

export function StopIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <rect x="4.6" y="4.6" width="6.8" height="6.8" rx="1" fill="currentColor" stroke="none" />
    </Glyph>
  );
}

export function RevealIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M4.2 11.8l7.6-7.6M5.6 4.2h6.2v6.2" />
    </Glyph>
  );
}

export function WindowMinimizeIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M3.2 8h9.6" />
    </Glyph>
  );
}

export function WindowMaximizeIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <rect x="3.4" y="3.4" width="9.2" height="9.2" rx="1.2" />
    </Glyph>
  );
}

export function WindowRestoreIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <rect x="3" y="5.2" width="7.8" height="7.8" rx="1.2" />
      <path d="M5.4 5.2V4.2A1.2 1.2 0 0 1 6.6 3h5.2A1.2 1.2 0 0 1 13 4.2v5.2a1.2 1.2 0 0 1-1.2 1.2h-1" />
    </Glyph>
  );
}

export function WindowCloseIcon(props: IconProps): ReactNode {
  return (
    <Glyph {...props}>
      <path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" />
    </Glyph>
  );
}
