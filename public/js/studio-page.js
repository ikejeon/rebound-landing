/**
 * The page that a studio's clients use, as HTML. The server sends it and the builder previews it;
 * studio-client.js brings it to life.
 */
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escape(text) {
  return String(text).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** What the browser needs to check labels, for a script element that holds data. */
export function studioData(slug, config) {
  const { name, email, phone, lists } = config;
  return JSON.stringify({ slug, name, email, phone, lists }).replace(/</g, '\\u003c');
}

const dialled = (phone) => phone.replace(/[^\d+]/g, '');

export function studioPage(config) {
  const { name, intro, logo, email, phone, links, lists } = config;
  const contact = [
    ...links.map(
      ({ label, url }) =>
        `<li><a class="button quiet" href="${escape(url)}" target="_blank" rel="noopener nofollow">${escape(label)}</a></li>`,
    ),
    phone && `<li><a class="button quiet" href="tel:${escape(dialled(phone))}">Call ${escape(phone)}</a></li>`,
    email && `<li><a class="button quiet" href="mailto:${escape(email)}">Email us</a></li>`,
  ].filter(Boolean);
  return `<div class="studio">
<header class="studio-head">
${logo ? `<img class="studio-logo" src="${escape(logo)}" alt="">` : ''}
<h1>${escape(name)}</h1>
${intro ? `<p>${escape(intro)}</p>` : ''}
</header>
<main>
<form id="check" class="check-form">
${
  lists.length > 1
    ? `<fieldset class="choices"><legend>Which list is yours?</legend>
${lists
  .map(
    (list, i) =>
      `<label><input type="radio" name="list" value="${i}"${i ? '' : ' checked'}><span>${escape(list.name)}</span></label>`,
  )
  .join('\n')}
</fieldset>`
    : ''
}
<div class="paper">
<label class="paper-title" for="label">Ingredients</label>
<textarea id="label" rows="6" maxlength="12000" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Paste or type the ingredient list of a product: Water, Glycerin, …"></textarea>
</div>
${SCAN_TIP}
<button class="button" type="submit">Check this product</button>
<p class="problem" role="alert" hidden></p>
</form>
<section id="result" class="result" aria-labelledby="verdict" tabindex="-1" hidden></section>
<section id="products" class="products" aria-labelledby="products-title" hidden></section>
${contact.length ? `<section class="studio-contact"><h2>Questions about a product?</h2><ul>${contact.join('')}</ul></section>` : ''}
</main>
<footer class="studio-foot">
<p>${escape(name)} wrote this list. The page only compares names. It isn’t medical advice and can’t tell how your skin will react. The labels you check stay on your device. ${escape(name)} sees how many were checked and which names on the list came up, but not by whom.</p>
<p><a href="/" target="_blank">Checker by Rebound</a> · <a href="/privacy-policy" target="_blank">Privacy</a> · <a href="/contact" target="_blank">Report this page</a></p>
</footer>
</div>`;
}

export const SCAN_TIP = `<details class="tip"><summary>Scan the label instead of typing</summary>
<p><b>iPhone:</b> tap and hold in the box, then choose <b>Scan Text</b> (in newer versions under <b>AutoFill</b>), and point the camera at the ingredients.</p>
<p><b>Android:</b> open Google Lens, point it at the ingredients, choose <b>Text</b>, copy it, and paste it here.</p>
</details>`;
