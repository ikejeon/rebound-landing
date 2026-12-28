/**
 * What a studio's page costs, in US dollars, and how long it runs without paying. The pages, the
 * server and scripts/setup-stripe.mjs go by this; a test compares the prices in the pages with it.
 */
export const PLAN = {
  monthly: 49,
  yearly: 490,
  trialDays: 14,
  // A page that is no longer paid for is kept this long, so that it can come back unchanged.
  keptDays: 60,
};

export const SUPPORT = 'getreboundai@gmail.com';
