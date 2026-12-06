import { NextResponse } from 'next/server';
import type { z } from 'zod';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

const MAX_JSON_BYTES = 8192;

export async function readJson<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.output<Schema> | null> {
  if (
    request.headers.get('sec-fetch-site') === 'cross-site' ||
    request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json' ||
    Number(request.headers.get('content-length')) > MAX_JSON_BYTES ||
    !request.body
  ) return null;

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let length = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_JSON_BYTES) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }

    const parsed = schema.safeParse(JSON.parse(text + decoder.decode()));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
