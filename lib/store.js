/* LFHS Academic Hub — Safe Storage & Shared Audio Primitives */
(function (global) {
  'use strict';

  var mem = Object.create(null);
  var rawMem = Object.create(null);
  var hasParsed = Object.create(null);

  function clearCache(k) {
    if (k === undefined) {
      mem = Object.create(null);
      rawMem = Object.create(null);
      hasParsed = Object.create(null);
    } else {
      delete mem[k];
      delete rawMem[k];
      delete hasParsed[k];
    }
  }

  try {
    if (global.addEventListener) {
      global.addEventListener('storage', function (e) {
        if (!e || e.key === null) clearCache();
        else clearCache(e.key);
      });
    }
  } catch (e) {}

  function safeStorageCall(fn, fallback) {
    try {
      return fn();
    } catch (e) {
      return fallback;
    }
  }

  var lfhsStore = {
    clearCache: clearCache,
    get: function (k, defVal) {
      if (hasParsed[k]) return mem[k];
      return safeStorageCall(function () {
        var raw = global.localStorage ? global.localStorage.getItem(k) : null;
        if (raw === null) return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : defVal;
        var parsed = JSON.parse(raw);
        rawMem[k] = raw;
        mem[k] = parsed;
        hasParsed[k] = true;
        return parsed;
      }, Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : defVal);
    },
    set: function (k, v) {
      mem[k] = v;
      hasParsed[k] = true;
      safeStorageCall(function () {
        var s = JSON.stringify(v);
        rawMem[k] = s;
        if (global.localStorage) global.localStorage.setItem(k, s);
      });
    },
    getRaw: function (k, defVal) {
      if (Object.prototype.hasOwnProperty.call(rawMem, k)) return rawMem[k];
      return safeStorageCall(function () {
        var raw = global.localStorage ? global.localStorage.getItem(k) : null;
        if (raw === null) return defVal;
        rawMem[k] = raw;
        return raw;
      }, defVal);
    },
    setRaw: function (k, v) {
      var s = String(v);
      rawMem[k] = s;
      delete hasParsed[k];
      mem[k] = s;
      safeStorageCall(function () {
        if (global.localStorage) global.localStorage.setItem(k, s);
      });
    },
    remove: function (k) {
      clearCache(k);
      safeStorageCall(function () {
        if (global.localStorage) global.localStorage.removeItem(k);
      });
    }
  };

  function playChime() {
    try {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      if (!global.__lfhsAC || global.__lfhsAC.state === 'closed') {
        global.__lfhsAC = new AudioCtx();
      }
      var ctx = global.__lfhsAC;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(587.33, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
      g.gain.setValueAtTime(0.2, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 1.2);
    } catch (e) {}
  }

  global.LFHSStore = lfhsStore;
  global.LFHSPlayChime = playChime;
})(window);
