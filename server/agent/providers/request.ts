import { readErrorDetail } from './sse.ts';

export async function providerFetch(url: string, init: RequestInit): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(url, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    const reason = error instanceof Error ? error.message : 'network error';
    throw new Error(`Could not reach provider: ${reason}`);
  }

  if (!response.ok) {
    const detail = await readErrorDetail(response);
    throw new Error(
      `Provider responded with ${response.status}${detail ? `: ${detail}` : ''}`,
    );
  }

  if (!response.body) {
    throw new Error('Provider returned an empty stream');
  }

  return response;
}
