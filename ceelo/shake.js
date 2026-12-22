// Cee-Lo: shake your phone to roll. Phones and tablets only.
// A "Shake" button turns it on or off (iPhones ask for motion access the first time).
// A hard shake fires a 'shakeroll' event; each table decides what a roll means right then.
(function () {
  if (!('DeviceMotionEvent' in window) || !matchMedia('(pointer: coarse)').matches) return;

  var KEY = 'cee-lo-shake';
  var needsAsk = typeof DeviceMotionEvent.requestPermission === 'function';   // iPhone / iPad
  var on = false, listening = false;
  var peaks = [], prev = null, coolUntil = 0, heard = 0;

  // A page can give the button its own spot (#shakeSlot); otherwise it goes in the top rail.
  var slot = document.getElementById('shakeSlot');
  var rail = document.querySelector('.rail');
  if (!slot && !rail) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ghost shake';
  if (slot) { slot.hidden = false; slot.appendChild(btn); }
  else rail.insertBefore(btn, rail.querySelector('.ghost'));

  function label(text) {
    btn.textContent = text || (on ? 'Shake on' : 'Shake');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('lit', on);
  }

  function motion(e) {
    var a = e.acceleration, m;
    if (a && a.x != null) {
      m = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    } else {
      var g = e.accelerationIncludingGravity;
      if (!g || g.x == null) return;
      m = prev ? Math.sqrt(Math.pow(g.x - prev.x, 2) + Math.pow(g.y - prev.y, 2) + Math.pow(g.z - prev.z, 2)) : 0;
      prev = { x: g.x, y: g.y, z: g.z };
    }
    var now = Date.now();
    heard = now;                                     // real readings are coming in
    if (now < coolUntil || m < 18) return;          // a hard shake, not picking the phone up
    peaks = peaks.filter(function (t) { return now - t < 700; });
    if (peaks.length && now - peaks[peaks.length - 1] < 120) return;   // same jolt, counted once
    peaks.push(now);
    if (peaks.length >= 2) {                         // back and forth = a shake
      peaks = [];
      coolUntil = now + 1500;
      if (navigator.vibrate) navigator.vibrate(30);
      document.dispatchEvent(new CustomEvent('shakeroll'));
    }
  }

  function listen() {
    if (listening) return;
    listening = true;
    window.addEventListener('devicemotion', motion);
  }
  function stop() {
    listening = false;
    window.removeEventListener('devicemotion', motion);
  }

  function ask() {
    if (!needsAsk) return Promise.resolve('granted');
    return DeviceMotionEvent.requestPermission().catch(function () { return 'denied'; });
  }

  function refused() {
    on = false; stop();
    try { localStorage.setItem(KEY, '0'); } catch (e) {}
    label('No motion access');
    setTimeout(function () { label(); }, 2500);
  }

  btn.addEventListener('click', function () {
    if (on) {
      on = false; stop(); label();
      try { localStorage.setItem(KEY, '0'); } catch (e) {}
      return;
    }
    ask().then(function (r) {
      if (r === 'denied') return refused();
      on = true; listen(); label();
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
      // Phones send motion readings constantly. If none show up, the browser is not sharing them.
      var asked = Date.now();
      setTimeout(function () { if (on && heard < asked) refused(); }, 1500);
    });
  });

  // Turned on last time: Android just starts listening; an iPhone needs any tap first to re-check access.
  var saved = false;
  try { saved = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (saved) {
    on = true;
    if (!needsAsk) listen();
    else document.addEventListener('click', function first() {
      document.removeEventListener('click', first, true);
      ask().then(function (r) { if (r === 'granted') listen(); else { on = false; label(); } });
    }, true);
  }
  label();
})();
