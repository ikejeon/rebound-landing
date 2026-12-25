/** The page of a studio, at /s/<slug>. */
import { noStudio, studioDocument, trouble } from '../lib/documents.mjs';
import { SAMPLE } from '../lib/sample.mjs';
import { openStudios } from '../lib/stores.mjs';

export const config = { path: '/s/:slug' };

export default async (request, { params }) => {
  const slug = params.slug.toLowerCase();
  if (slug === 'sample') return studioDocument(slug, SAMPLE);
  try {
    const studios = openStudios();
    const studio = await studios.find(slug);
    if (!studio) return noStudio(null);
    const { live, paid } = await studios.status(studio);
    return live ? studioDocument(slug, studio.config, { noindex: !paid }) : noStudio(studio);
  } catch (error) {
    console.error(error);
    return trouble();
  }
};
