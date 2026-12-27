/* LFHS Academic Hub — Safe Storage & Shared Audio Primitives */
(function (global) {
  'use strict';

  var mem = Object.create(null);

  function safeStorageCall(fn, fallback) {
    try {
      return fn();
    } catch (e) {
      return fallback;
    }
  }

  var lfhsStore = {
    get: function (k, defVal) {
      return safeStorageCall(function () {
        var raw = global.localStorage ? global.localStorage.getItem(k) : null;
        if (raw === null) return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : defVal;
        return JSON.parse(raw);
      }, Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : defVal);
    },
    set: function (k, v) {
      mem[k] = v;
      safeStorageCall(function () {
        if (global.localStorage) global.localStorage.setItem(k, JSON.stringify(v));
      });
    },
    getRaw: function (k, defVal) {
      return safeStorageCall(function () {
        var raw = global.localStorage ? global.localStorage.getItem(k) : null;
        return raw === null ? (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : defVal) : raw;
      }, Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : defVal);
    },
    setRaw: function (k, v) {
      mem[k] = String(v);
      safeStorageCall(function () {
        if (global.localStorage) global.localStorage.setItem(k, String(v));
      });
    },
    remove: function (k) {
      delete mem[k];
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
