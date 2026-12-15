'use strict';
/* Optional compatibility adapter. All knowledge of Liveto's INTERNAL checkout
 * route and the tested embed build belongs here. Disable centrally using
 * directCheckoutEnabled=false. No cart writes, simulated clicks or frame reloads.
 */
window.NummirockDirectCheckout = (() => {
  const ORIGIN = 'https://cdnpub.liveto.io';
  let observer = null, viewSequence = 0;
  function testedUrl(config) {
    try {
      const url = new URL(config.checkoutEmbedUrl);
      if (url.origin !== ORIGIN || !/^\/js\/mfe\/dropEmbed\/[a-f0-9]+\/index\.html$/.test(url.pathname) ||
          !/^[a-f0-9-]{36}$/.test(config.dropId)) return null;
      return url;
    } catch { return null; }
  }
  function prepare(config) {
    if (!config?.directCheckoutEnabled || !testedUrl(config) || observer) return;
    // Pin the native iframe at CREATION, before it initializes or receives
    // cart/add. @master redirects to a versioned URL; navigating back to
    // @master later reloads the iframe and can lose native cart restoration.
    // A MutationObserver runs before the newly inserted iframe's load task.
    const pin = () => {
      const frame = document.querySelector('#liveto-embed-container iframe');
      if (!frame) return;
      observer.disconnect();observer = null;
      const original = new URL(frame.getAttribute('src'), location.href);
      const target = testedUrl(config);
      if (original.origin !== ORIGIN || original.pathname !== '/js/mfe/dropEmbed/@master/index.html' ||
          original.hash !== '#/' + config.dropId) return;
      target.search = original.search;
      target.hash = original.hash;
      frame.dataset.nrCheckoutBuild = target.pathname;
      frame.src = target.href;
    };
    observer = new MutationObserver(pin);
    observer.observe(document.body, { childList: true, subtree: true });
    pin();
  }
  async function open(config) {
    if (!config?.directCheckoutEnabled) return false;
    const dialog = document.querySelector('#liveto-embed-container');
    const frame = dialog?.querySelector('iframe');
    const target = testedUrl(config);
    if (!dialog || !frame || !target || frame.dataset.nrCheckoutBuild !== target.pathname) return false;
    const current = new URL(frame.getAttribute('src'), location.href);
    if (current.origin !== target.origin || current.pathname !== target.pathname) return false;
    // Same native document; change only its hash route. Preserve its cart,
    // customer form, payment-method selection and SDK metadata in memory.
    // Never close/reopen or reload it to navigate; never replay cart/add.
    // A unique FRAGMENT query guarantees a same-document navigation even
    // when checkout is already open. Reassigning an identical full src could
    // reload the document. Never put this nonce in the document query string.
    current.hash = '/' + config.dropId + '/checkout?_nrView=' + (++viewSequence);
    frame.src = current.href;
    if (!dialog.open) dialog.showModal();
    return true;
  }
  return { prepare, open };
})();
