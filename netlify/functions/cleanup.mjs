/** Deletes pages that were not paid for long ago, as the privacy policy promises. */
import { openStudios } from '../lib/stores.mjs';

export const config = { schedule: '@daily' };

export default async () => {
  const deleted = await openStudios().cleanUp();
  console.log(`Deleted ${deleted.length} old pages`);
};
