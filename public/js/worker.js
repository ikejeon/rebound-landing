/** Runs the checker beside the page, so that typing and scrolling stay smooth on phones. */
import { ListChecker } from './checklist.js';
import { MAX_LABEL, Names } from './engine.js';
import { listItems } from './list-items.js';
import { summarize } from './summary.js';

let loading = null;

/** The checker with all names. A failed download is tried again with the next question. */
function checker() {
  loading ??= load().catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function load() {
  const response = await fetch(new URL('../data/names.txt', import.meta.url));
  if (!response.ok) throw new Error(`The names could not be loaded (${response.status}).`);
  return new ListChecker(Names.parse(await response.text()));
}

const ACTIONS = {
  ready: () => true,
  check: (names, { label, list }) => summarize(names.check(label.slice(0, MAX_LABEL), list)),
  items: (names, { text }) => listItems(text),
  describe: (names, { list }) =>
    list.map((name) => {
      const { kind, names: covers, count, suggestion, group, missing, broad = false } = names.describe(name);
      return { name, kind, names: covers, count, suggestion, group: group?.id, missing, broad };
    }),
  suggest: (names, { typed }) => names.names.suggest(typed),
};

addEventListener('message', async ({ data: { id, action, ...input } }) => {
  try {
    postMessage({ id, result: ACTIONS[action](await checker(), input) });
  } catch (error) {
    postMessage({ id, error: error.message });
  }
});
