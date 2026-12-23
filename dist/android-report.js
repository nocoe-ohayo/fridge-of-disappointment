// No-op outside the Android app's reserved virtual HTTPS origin.
(function(root) {
  'use strict';
  if (location.origin !== 'https://appassets.androidplatform.net') return;
  let port;
  root.addEventListener('message', event => {
    if (event.data !== 'fridge-report-port-v1' || event.ports.length !== 1) return;
    if (port) port.close();
    port = event.ports[0];
  });
  root.FridgeAndroidReport = Object.freeze({
    save(dataUri) {
      if (!port || typeof dataUri !== 'string' || !dataUri.startsWith('data:image/png;base64,')) return false;
      const png = dataUri.substring(22);
      if (png.length > 11184812) return false;
      try { port.postMessage(png); return true; }
      catch { return false; }
    }
  });
})(globalThis);
