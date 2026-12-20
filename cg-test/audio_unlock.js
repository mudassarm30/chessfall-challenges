// A browser starts sound only inside a tap or key press, and some (phones,
// a page in a frame) only when play() is called in that very event. The
// game asks for its music as a level opens, before any tap, and retries a
// moment later; a track the browser refused is started here instead, in
// the player's first tap.
(function () {
  var blocked = new Set();
  var play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    var el = this, r = play.call(el);
    if (r && r.catch) {
      r.catch(function (e) { if (e && e.name === 'NotAllowedError') blocked.add(el); });
    }
    return r;
  };
  function unlock() {
    blocked.forEach(function (el) {
      // Music only: a refused sound effect is long past.
      if (el.paused && (el.loop || /\/music\//.test(el.src))) {
        play.call(el).catch(function () {});
      }
    });
    blocked.clear();
  }
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(function (t) {
    window.addEventListener(t, unlock, true);
  });
})();
