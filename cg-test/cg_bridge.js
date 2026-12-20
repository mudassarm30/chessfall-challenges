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
    } catch (e) {
      console.warn('CrazyGames SDK unavailable', e);
      this.ready = false;
    }
    return this.ready;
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
