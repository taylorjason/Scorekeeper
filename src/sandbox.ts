// Runs generated code where it can't reach the page, storage or the network,
// and stops it when it takes too long. See public/sandbox.html.

const TIMEOUT_MS = 2000;
const START_MS = 5000;

type Answer = { json?: unknown; error?: unknown };

/** Run function bodies that take `rows`. Resolves to one result per body, or an Error. */
export async function runSandboxed(bodies: string[], rows: unknown[]): Promise<unknown[]> {
  if (bodies.length === 0) return [];
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts'); // must never include allow-same-origin
  frame.hidden = true;
  frame.src = './sandbox.html';

  const waiting = new Map<number, (a: Answer) => void>();
  let ready = (): void => {};
  const onMessage = (e: MessageEvent): void => {
    if (e.source !== frame.contentWindow) return;
    const data = e.data as { ready?: boolean; id?: number } & Answer;
    if (data.ready) ready();
    else if (data.id !== undefined) waiting.get(data.id)?.(data);
  };
  window.addEventListener('message', onMessage);

  try {
    await within(START_MS, new Promise<void>(resolve => { ready = resolve; document.body.append(frame); }));
    // One after the other, so a slow one doesn't use up the time of the next
    const results: unknown[] = [];
    for (const [id, code] of bodies.entries()) {
      try {
        const answer = await within(TIMEOUT_MS * 2, new Promise<Answer>(resolve => {
          waiting.set(id, resolve);
          frame.contentWindow!.postMessage({ id, code, rows, timeout: TIMEOUT_MS }, '*');
        }));
        if (typeof answer.json !== 'string') throw new Error(String(answer.error ?? 'The code could not run'));
        results.push(JSON.parse(answer.json));
      } catch (err) {
        results.push(err instanceof Error ? err : new Error(String(err)));
      }
    }
    return results;
  } catch {
    return bodies.map(() => new Error('Custom stats could not start. Check your connection and open this page again.'));
  } finally {
    window.removeEventListener('message', onMessage);
    frame.remove();
  }
}

function within<T>(ms: number, promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('The code took too long')), ms); }),
  ]).finally(() => clearTimeout(timer));
}
