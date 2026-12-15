'use strict';
/* Optional compatibility adapter. All knowledge of Liveto's INTERNAL checkout
 * route belongs here. No cart/add, order mutations, iframe-content access or
 * simulated clicks. Disable centrally in liveto-config.js when Liveto changes.
 */
window.NummirockDirectCheckout = (() => {
  let opening = null;
  async function attempt(config) {
    const dialog = document.querySelector('#liveto-embed-container');
    const frame = dialog?.querySelector('iframe');
    if (!dialog || !frame || typeof dialog.showModal !== 'function') return false;
    const original = frame.getAttribute('src');
    let target;
    try {
      target = new URL(original, location.href);
      // Fail closed on an unknown embed/version; never guess another URL.
      if (target.origin !== 'https://cdnpub.liveto.io' ||
          target.pathname !== '/js/mfe/dropEmbed/@master/index.html' ||
          !/^[a-f0-9-]{36}$/.test(config.dropId) ||
          !target.hash.startsWith('#/' + config.dropId)) return false;
    } catch { return false; }
    target.hash = '/' + config.dropId + '/checkout';
    // A hash-only src change is a same-document navigation: it does not
    // initialize the SDK again. A unique query forces a full iframe reload.
    target.searchParams.set('_nrCheckout', Date.now() + '-' + Math.random().toString(36).slice(2));
    // IMPORTANT: Liveto's loader retains the last cart/add for resend until
    // its dialog emits close. Reloading before that can ADD THE ROW TWICE.
    // Complete the native dialog close lifecycle first, even when additions
    // happened with the dialog hidden. Synchronous show+close is not painted;
    // wait for close handlers to clear the SDK's pending command before reload.
    // This compatibility dependency is deliberately isolated in this adapter.
    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => { dialog.removeEventListener('close', closed); reject(Error('Liveto close timeout')); }, 2000);
        const closed = () => { clearTimeout(timeout); resolve(); };
        dialog.addEventListener('close', closed, {once:true});
        try {
          if (!dialog.open) dialog.showModal();
          dialog.close();
        } catch (error) {
          clearTimeout(timeout); dialog.removeEventListener('close', closed); reject(error);
        }
      });
    } catch { return false; }
    let ready, failed, timer;
    const loaded = new Promise((resolve, reject) => {
      ready = event => {
        if (event.detail?.container_id === dialog.id && event.detail?.uuid === config.dropId) resolve();
      };
      failed = () => reject(Error('Liveto checkout load failed'));
      document.addEventListener('liveto:ready', ready);
      frame.addEventListener('error', failed);
      timer = setTimeout(failed, 15000);
    });
    try {
      // Assign even if src already equals target: Liveto may have navigated
      // internally since the last opening without updating the src attribute.
      // Reload keeps Liveto's own session/cart; never re-add existing rows.
      frame.src = target.href;
      if (!dialog.open) dialog.showModal();
      await loaded;
      return true; // Initialization confirmed, not a cross-origin DOM assertion.
    } catch (error) {
      console.warn('Nummirock direct checkout unavailable; using official opening.', error.message);
      // Restore the SDK's original embed entry before calling the official API.
      // Its pending open/event command is resent by Liveto after initialization.
      frame.src = original;
      return false;
    } finally {
      clearTimeout(timer);
      document.removeEventListener('liveto:ready', ready);
      frame.removeEventListener('error', failed);
    }
  }
  function open(config) {
    if (!config?.directCheckoutEnabled) return Promise.resolve(false);
    if (opening) return opening;
    opening = attempt(config).finally(() => { opening = null; });
    return opening;
  }
  return { open };
})();
