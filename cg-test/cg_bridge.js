// window.cgBridge: the CrazyGames SDK v3 for the game (lib/game/services/
// crazy/bridge_web.dart). Every call is safe without the SDK (local tests):
// init() then answers false and ads report 'none'.
window.cgBridge = {
  ready: false,
  async init() {
    try {
      const sdk = window.CrazyGames && window.CrazyGames.SDK;
      if (!sdk) return false;
      await sdk.init();
      this.ready = sdk.environment !== 'disabled';
      if (this.ready) sdk.game.loadingStart();
      if (this.ready) this.syncSaves(sdk);
    } catch (e) {
      console.warn('CrazyGames SDK unavailable', e);
      this.ready = false;
    }
    return this.ready;
  },
  // Progress: the game keeps its saves in localStorage ("flutter.*" keys,
  // shared_preferences). On CrazyGames they are also kept in the SDK's
  // Data Module (the player's account), as one JSON item: restored into
  // localStorage before the game reads it, and written back on each change.
  syncSaves(sdk) {
    const data = sdk.data, KEY = 'chessfall_saves';
    if (!data || typeof data.getItem !== 'function' || typeof data.setItem !== 'function') return;
    try {
      const saved = data.getItem(KEY);
      if (saved) {
        const all = JSON.parse(saved);
        for (const k of Object.keys(all)) localStorage.setItem(k, all[k]);
      }
    } catch (e) { console.warn('CrazyGames saves: restore failed', e); }
    let timer = null;
    const flush = () => {
      timer = null;
      try {
        const all = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('flutter.')) all[k] = localStorage.getItem(k);
        }
        data.setItem(KEY, JSON.stringify(all));
      } catch (e) { console.warn('CrazyGames saves: write failed', e); }
    };
    const later = (k) => { if (String(k).startsWith('flutter.') && !timer) timer = setTimeout(flush, 500); };
    const set = Storage.prototype.setItem, remove = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (k, v) { set.call(this, k, v); if (this === localStorage) later(k); };
    Storage.prototype.removeItem = function (k) { remove.call(this, k); if (this === localStorage) later(k); };
  },
  // CrazyGames' mute setting (game.settings.muteAudio), now and on change.
  onMute(fn) {
    try {
      const game = window.CrazyGames.SDK.game;
      const tell = () => fn(!!(game.settings && game.settings.muteAudio));
      tell();
      if (typeof game.addSettingsChangeListener === 'function') game.addSettingsChangeListener(tell);
    } catch (e) {
      console.warn('CrazyGames mute', e);
    }
  },
  call(name) {
    try {
      if (this.ready) window.CrazyGames.SDK.game[name]();
    } catch (e) {
      console.warn('CrazyGames', name, e);
    }
  },
  ad(type) {
    return new Promise((resolve) => {
      if (!this.ready) return resolve('none');
      try {
        window.CrazyGames.SDK.ad.requestAd(type, {
          adStarted: () => {},
          adFinished: () => resolve('finished'),
          adError: (e) => { console.warn('CrazyGames ad', e); resolve('error'); },
        });
      } catch (e) {
        resolve('error');
      }
    });
  },
};
