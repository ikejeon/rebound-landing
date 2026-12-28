# Going live

Do this once, in this order. Until step 3 is done, pages can be made and tried, but nobody can pay:
the edit page then asks studios to write an email.

## 1. Look at a preview

Open a pull request for the branch. Netlify builds a deploy preview and links it there. The build
settings are in `netlify.toml` and win over different ones in the Netlify dashboard.

Make a studio page on the preview and check a label with it. Previews and the live site share one
store, so delete the page afterwards from its edit link.

## 2. Publish

Merge the branch. Then check on the live site that:

- `/studio/` makes a page, and `/s/<page>` shows it
- `/contact` sends a message, and it arrives. Turn on email for new entries under
  **Forms → Form notifications**, for `contact`, `waitlist` and `studio-trial`. Netlify doesn't
  send email about them by itself.

## 3. Take payments

1. Activate a [Stripe](https://dashboard.stripe.com) account. Set the public business name, the
   support email and the statement descriptor.
2. In test mode, copy the secret key and run:

   ```sh
   STRIPE_SECRET_KEY=sk_test_… node scripts/setup-stripe.mjs https://rebound-ai.com
   ```

   It makes the product, both prices, the payment links, the customer portal and the webhook, and
   prints four values. Running it again is harmless. It stops when the payment links lead to
   another site already, such as a preview; `--move` changes them.
3. Set the four values in Netlify under **Environment variables**, and deploy again. The secret key
   itself doesn't go to Netlify.
4. Until step 5, visitors see the test checkout too, so do the rest in one go. Make a studio page,
   subscribe with the card number 4242 4242 4242 4242, and wait for the edit
   page to say that the subscription is active. Then cancel in the customer portal, and check that
   the edit page shows until when the page works. Delete the test page.
5. Do steps 2 to 4 again with the live key and a real card. Refund yourself in Stripe. With the live
   links, subscriptions from the test no longer keep a page on.

In Stripe, also turn on emails for successful payments, refunds, failed payments and upcoming
renewals (**Settings → Billing → Subscriptions and emails**). Some states require a notice before a
yearly renewal.

To change the price, edit `public/js/plan.js` and the pages that `npm test` then names, run the
script again and set the new links. Existing customers keep their price.

## 4. Before the first paying studio

- Compare the site's traffic with the limits of the Netlify plan. A page that a studio pays for must
  not stop because a free allowance is used up.
- Have a lawyer read the [terms](../public/terms-of-service.html) and the
  [privacy policy](../public/privacy-policy.html).
- Search for the product name in the [trademark register](https://tmsearch.uspto.gov).
- Ask an accountant where the subscription is subject to sales tax. Stripe Tax can collect it.

## Looking after pages

`scripts/studios.mjs` lists pages, extends trials, replaces lost edit links, and connects or removes
pages. It needs `NETLIFY_SITE_ID` (**Project configuration → General**) and `NETLIFY_AUTH_TOKEN`
(**User settings → Applications → Personal access tokens**).

| Situation | What to do |
| --- | --- |
| "I lost my edit link" | Check that they write from the email address of the page (`list` shows it), then `link <page>` and send them the result |
| "I paid, but the page is off" | They paid without the link from their edit page. Find the subscription in Stripe, then `attach <sub_…> <page>` |
| `list` names subscriptions that pay for no page | Someone paid without a page, or for one that is deleted. Ask them, then `attach` or refund |
| `list` says "waiting for payment" | A bank payment is on its way, or Stripe gave up on the card but kept the subscription. The page can't be deleted until the subscription is cancelled |
| "Stripe doesn't send me a login link" | They paid with another email address, or have two pages with one. Find them in Stripe and send a portal link from there |
| A refund | Refund the payment and cancel the subscription in Stripe. The page follows by itself |
| A studio needs more time | `extend <page> <days>` |
| A page breaks the terms | Cancel and refund in Stripe if it is paid, then `remove <page>` |
