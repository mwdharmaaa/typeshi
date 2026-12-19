export function previewUrlFor(path: string, revision: number): string {
  const encoded = path.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  return `/preview/${encoded}?v=${revision}`;
}
