import { setDefaultResultOrder } from 'node:dns';
import { readErrorDetail } from './sse.ts';

setDefaultResultOrder('ipv4first');

type FetchErrorWithCause = Error & {
  cause?: { code?: unknown; message?: unknown };
};

export function describeProviderFetchError(error: unknown): string {
  if (!(error instanceof Error)) return 'network error';

  const cause = (error as FetchErrorWithCause).cause;
  const code = typeof cause?.code === 'string' ? cause.code : '';
  const causeMessage = typeof cause?.message === 'string' ? cause.message : '';
  const detail = code || causeMessage;
  return detail ? `${error.message} (${detail})` : error.message;
}

export async function providerFetch(url: string, init: RequestInit): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(url, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new Error(`Could not reach provider: ${describeProviderFetchError(error)}`);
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
