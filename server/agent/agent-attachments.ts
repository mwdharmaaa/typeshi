import path from 'node:path';
import {
  MAX_AGENT_ATTACHMENTS,
  MAX_IMAGE_ATTACHMENT_BYTES,
  MAX_TEXT_ATTACHMENT_BYTES,
  isImageAttachmentMime,
} from '../../shared/attachments.ts';
import type {
  AgentAttachment,
  AgentImageAttachment,
  AgentTextAttachment,
  ImageAttachmentMime,
} from '../../shared/attachments.ts';
import { HttpError } from '../http/json.ts';

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_NAME_CHARS = 120;

function sanitizeName(value: unknown): string {
  const raw = typeof value === 'string' ? value.trim().replace(/\\/g, '/') : '';
  const base = path.posix.basename(raw).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return base ? base.slice(0, MAX_NAME_CHARS) : 'attachment';
}

function matchesImageSignature(mimeType: ImageAttachmentMime, bytes: Buffer): boolean {
  if (mimeType === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === 'image/gif') {
    const header = bytes.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }

  if (bytes.length < 12) return false;
  return (
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

export function sanitizeAttachments(input: unknown): AgentAttachment[] {
  if (input === undefined || input === null) return [];
  if (!Array.isArray(input)) {
    throw new HttpError(400, 'attachments must be an array');
  }
  if (input.length > MAX_AGENT_ATTACHMENTS) {
    throw new HttpError(400, `At most ${MAX_AGENT_ATTACHMENTS} attachments are allowed`);
  }

  const attachments: AgentAttachment[] = [];

  for (const item of input) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new HttpError(400, 'Each attachment must be an object');
    }

    const raw = item as Record<string, unknown>;

    if (raw.kind === 'image') {
      const mimeValue = typeof raw.mimeType === 'string' ? raw.mimeType.trim().toLowerCase() : '';

      if (!isImageAttachmentMime(mimeValue)) {
        throw new HttpError(400, `Unsupported image type: ${mimeValue || 'unknown'}`);
      }

      const dataBase64 =
        typeof raw.dataBase64 === 'string' ? raw.dataBase64.replace(/\s+/g, '') : '';

      if (!dataBase64 || !BASE64_PATTERN.test(dataBase64)) {
        throw new HttpError(400, 'Image attachment data is invalid');
      }

      const bytes = Buffer.from(dataBase64, 'base64');
      if (bytes.byteLength === 0) {
        throw new HttpError(400, 'Image attachment data is invalid');
      }
      if (bytes.byteLength > MAX_IMAGE_ATTACHMENT_BYTES) {
        throw new HttpError(413, 'Image attachment exceeds 4 MB');
      }
      if (!matchesImageSignature(mimeValue, bytes)) {
        throw new HttpError(400, `Image attachment content does not match ${mimeValue}`);
      }

      const image: AgentImageAttachment = {
        kind: 'image',
        name: sanitizeName(raw.name),
        mimeType: mimeValue,
        size: bytes.byteLength,
        dataBase64,
      };
      attachments.push(image);
      continue;
    }

    if (raw.kind === 'text') {
      if (typeof raw.content !== 'string') {
        throw new HttpError(400, 'Text attachment content must be a string');
      }

      const size = Buffer.byteLength(raw.content, 'utf8');
      if (size > MAX_TEXT_ATTACHMENT_BYTES) {
        throw new HttpError(413, 'Text attachment exceeds 256 KB');
      }

      const mimeType =
        typeof raw.mimeType === 'string' && raw.mimeType.trim()
          ? raw.mimeType.trim().toLowerCase().slice(0, 80)
          : 'text/plain';
      const text: AgentTextAttachment = {
        kind: 'text',
        name: sanitizeName(raw.name),
        mimeType,
        size,
        content: raw.content,
      };
      attachments.push(text);
      continue;
    }

    throw new HttpError(400, 'Unsupported attachment kind');
  }

  return attachments;
}

export function buildTextAttachmentsContext(attachments: AgentAttachment[]): string {
  const files = attachments.filter(
    (attachment): attachment is AgentTextAttachment => attachment.kind === 'text',
  );

  return files
    .map(
      (file) =>
        `--- ATTACHED FILE: ${file.name} (${file.mimeType}) ---\n${file.content}\n--- END ATTACHED FILE: ${file.name} ---`,
    )
    .join('\n\n');
}

export function buildImageAttachmentsNotice(attachments: AgentAttachment[]): string {
  const images = attachments.filter(
    (attachment): attachment is AgentImageAttachment => attachment.kind === 'image',
  );

  if (images.length === 0) return '';

  return `Attached images in the latest user message: ${images
    .map((image) => `${image.name} (${image.mimeType})`)
    .join(', ')}`;
}
