/** Asks the checker in worker.js. */
const waiting = new Map();
let worker = null;
let last = 0;

function start() {
  const started = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  started.addEventListener('message', ({ data: { id, result, error } }) => {
    const { resolve, reject } = waiting.get(id);
    waiting.delete(id);
    if (error === undefined) resolve(result);
    else reject(new Error(error));
  });
  // Older browsers cannot read the checker's code.
  started.addEventListener('error', () => {
    for (const { reject } of waiting.values()) reject(new Error('The checker did not start.'));
    waiting.clear();
    worker = null;
  });
  return started;
}

/** `ready`, `check`, `items`, `describe` or `suggest`: see ACTIONS in worker.js. */
export function ask(action, input = {}) {
  return new Promise((resolve, reject) => {
    try {
      worker ??= start();
    } catch (error) {
      reject(error);
      return;
    }
    waiting.set(++last, { resolve, reject });
    worker.postMessage({ id: last, action, ...input });
  });
}

export const NO_CHECKER =
  'The checker could not start. Check your connection and reload the page. It needs a browser from ' +
  '2023 or later, such as Safari 16.4.';
