export type FileKind = 'file' | 'dir';

export type FileNode = {
  name: string;
  path: string;
  kind: FileKind;
  size: number;
  children?: FileNode[];
};

export type WorkspaceTree = {
  name: string;
  entries: FileNode[];
};

export type FilePayload = {
  path: string;
  content: string;
  size: number;
};

export type AgentMode = 'live' | 'demo';

export type AgentStatus = {
  mode: AgentMode;
  model: string | null;
  provider: string;
};

export type AgentMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type AgentRequest = {
  messages: AgentMessage[];
};

export type AgentStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export type CodeSegment = {
  kind: 'code';
  language: string;
  path: string;
  code: string;
};

export type TextSegment = {
  kind: 'text';
  text: string;
};

export type ReplySegment = CodeSegment | TextSegment;

export type FileWriteRequest = {
  path: string;
  content: string;
};

export type FileCreateRequest = {
  path: string;
};

export type ApiErrorBody = {
  error: string;
};
