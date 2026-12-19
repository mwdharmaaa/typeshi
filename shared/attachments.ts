export const MAX_AGENT_ATTACHMENTS = 4;
export const MAX_IMAGE_ATTACHMENT_BYTES = 4 * 1024 * 1024;
export const MAX_TEXT_ATTACHMENT_BYTES = 256 * 1024;
export const MAX_AGENT_REQUEST_BYTES = 8 * 1024 * 1024;

export const IMAGE_ATTACHMENT_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export type ImageAttachmentMime = (typeof IMAGE_ATTACHMENT_MIME_TYPES)[number];

export type AgentImageAttachment = {
  kind: 'image';
  name: string;
  mimeType: ImageAttachmentMime;
  size: number;
  dataBase64: string;
};

export type AgentTextAttachment = {
  kind: 'text';
  name: string;
  mimeType: string;
  size: number;
  content: string;
};

export type AgentAttachment = AgentImageAttachment | AgentTextAttachment;

const TEXT_ATTACHMENT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'json',
  'jsonc',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'ts',
  'tsx',
  'mts',
  'cts',
  'css',
  'scss',
  'less',
  'html',
  'htm',
  'xml',
  'svg',
  'py',
  'go',
  'rs',
  'sh',
  'bash',
  'zsh',
  'yml',
  'yaml',
  'toml',
  'ini',
  'cfg',
  'conf',
  'sql',
  'csv',
  'tsv',
  'env',
  'gitignore',
  'dockerfile',
  'makefile',
]);

export function isImageAttachmentMime(value: string): value is ImageAttachmentMime {
  return (IMAGE_ATTACHMENT_MIME_TYPES as readonly string[]).includes(value);
}

export function isTextAttachmentCandidate(name: string, mimeType: string): boolean {
  const mime = mimeType.trim().toLowerCase();
  if (mime.startsWith('text/')) return true;
  if (
    mime === 'application/json' ||
    mime === 'application/xml' ||
    mime === 'application/javascript' ||
    mime === 'application/x-yaml'
  ) {
    return true;
  }

  const dot = name.lastIndexOf('.');
  const extension = dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
  return TEXT_ATTACHMENT_EXTENSIONS.has(extension);
}

export function imageAttachmentDataUrl(attachment: AgentImageAttachment): string {
  return `data:${attachment.mimeType};base64,${attachment.dataBase64}`;
}
