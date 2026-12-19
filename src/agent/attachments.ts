import {
  MAX_IMAGE_ATTACHMENT_BYTES,
  MAX_TEXT_ATTACHMENT_BYTES,
  isImageAttachmentMime,
  isTextAttachmentCandidate,
} from '../../shared/attachments.ts';
import type { AgentAttachment } from '../../shared/attachments.ts';

const BASE64_CHUNK = 0x8000;

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += BASE64_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(index, index + BASE64_CHUNK));
  }
  return btoa(binary);
}

export async function readAgentAttachment(file: File): Promise<AgentAttachment> {
  const name = file.name || 'attachment';
  const mimeType = file.type.trim().toLowerCase();

  if (isImageAttachmentMime(mimeType)) {
    if (file.size > MAX_IMAGE_ATTACHMENT_BYTES) {
      throw new Error(`Image ${name} is larger than 4 MB`);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    return {
      kind: 'image',
      name,
      mimeType,
      size: bytes.byteLength,
      dataBase64: bytesToBase64(bytes),
    };
  }

  if (isTextAttachmentCandidate(name, mimeType)) {
    if (file.size > MAX_TEXT_ATTACHMENT_BYTES) {
      throw new Error(`File ${name} is larger than 256 KB`);
    }

    const content = await file.text();
    return {
      kind: 'text',
      name,
      mimeType: mimeType || 'text/plain',
      size: new TextEncoder().encode(content).byteLength,
      content,
    };
  }

  throw new Error(
    `Unsupported attachment type: ${name}. Attach PNG, JPEG, WebP, GIF, or a text or code file.`,
  );
}
