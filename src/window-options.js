// Platform-specific BrowserWindow options for the pet and play-room windows.
// Pure, no Electron, so it can be tested.
// On macOS a normal window gets the half-screen tiling preview and tabbing
// while it is dragged. A 'panel' (NSPanel) never does, and still floats over
// full-screen apps. Other platforms get no extra options.
(function (root) {
  function overlayExtras(platform) {
    return platform === 'darwin' ? { type: 'panel' } : {};
  }
  const api = { overlayExtras };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WindowOptions = api;
})(typeof self !== 'undefined' ? self : this);
