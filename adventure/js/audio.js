var BarkatAudio = (function () {
  var context = null;
  var masterGain = null;
  var musicGain = null;
  var sfxGain = null;
  var noiseSource = null;
  var birdTimer = 0;
  var musicTimer = 0;
  var enabled = false;
  var noteIndex = 0;
  var melody = [261.63, 293.66, 349.23, 392, 349.23, 293.66, 220, 293.66];
  var wavCache = {};

  function ensureContext() {
    var AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) throw new Error("Web Audio API is not supported");
    if (!context) {
      context = new AudioContextType();
      masterGain = context.createGain();
      masterGain.gain.value = 0.38;
      masterGain.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = (AdventureState.audioSettings.musicVolume || 38) / 100 * 0.38;
      musicGain.connect(masterGain);
      sfxGain = context.createGain();
      sfxGain.gain.value = (AdventureState.audioSettings.sfxVolume || 60) / 100;
      sfxGain.connect(masterGain);
    }
    if (context.state === "suspended") {
      context.resume().catch(function (error) {
        console.error("فعال‌سازی صدای بازی ناموفق بود:", error);
      });
    }
  }

  function playTone(frequency, duration, volume, type) {
    if (!enabled || !context || !masterGain) return;
    var now = context.currentTime;
    var oscillator = context.createOscillator();
    var gain = context.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(sfxGain || masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.05);
    oscillator.onended = function () {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  function playBird() {
    if (!enabled || !context || !masterGain) return;
    var now = context.currentTime;
    var oscillator = context.createOscillator();
    var gain = context.createGain();
    var startFrequency = 1750 + Math.random() * 450;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(startFrequency * 1.28, now + 0.09);
    oscillator.frequency.exponentialRampToValueAtTime(startFrequency * 0.92, now + 0.2);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
    oscillator.connect(gain);
    gain.connect(sfxGain || masterGain);
    oscillator.start(now);
    oscillator.stop(now + 0.26);
    oscillator.onended = function () {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  function scheduleBirds() {
    if (!enabled) return;
    playBird();
    if (Math.random() > 0.45) {
      window.setTimeout(function () {
        if (enabled) playBird();
      }, 140);
    }
    birdTimer = window.setTimeout(scheduleBirds, 3200 + Math.random() * 3600);
  }

  function scheduleMusic() {
    if (!enabled) return;
    playTone(melody[noteIndex % melody.length], 2.5, 0.018);
    if (noteIndex % 4 === 0) playTone(melody[(noteIndex + 3) % melody.length] / 2, 3.1, 0.009);
    noteIndex += 1;
    musicTimer = window.setTimeout(scheduleMusic, 2800);
  }

  function start() {
    if (enabled) return true;
    try {
      ensureContext();
      masterGain.gain.setTargetAtTime(0.38, context.currentTime, 0.04);
      enabled = true;
      var buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      var samples = buffer.getChannelData(0);
      for (var index = 0; index < samples.length; index += 1) {
        samples[index] = (Math.random() * 2 - 1) * 0.22;
      }
      noiseSource = context.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;
      var filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 540;
      var waterGain = context.createGain();
      waterGain.gain.value = 0.045;
      noiseSource.connect(filter);
      filter.connect(waterGain);
      waterGain.connect(musicGain || masterGain);
      noiseSource.start();
      scheduleBirds();
      scheduleMusic();
      return true;
    } catch (error) {
      enabled = false;
      console.error("راه‌اندازی صدای طبیعت ناموفق بود:", error);
      return false;
    }
  }

  function stop() {
    enabled = false;
    window.clearTimeout(birdTimer);
    window.clearTimeout(musicTimer);
    if (noiseSource) {
      noiseSource.stop();
      noiseSource.disconnect();
      noiseSource = null;
    }
    if (context && masterGain) masterGain.gain.setTargetAtTime(0.0001, context.currentTime, 0.04);
    return false;
  }

  function play(effect) {
    var wavNames = {
      correct: "answer_correct",
      incorrect: "answer_incorrect",
      unlock: "mission_success",
      enter: "village_arrival",
      preview: "map_marker",
      message: "message_notification",
      click: "ui_click",
      retry: "mission_retry",
      reward: "reward_sparkle",
      checkpoint: "checkpoint_unlock",
      badge: "badge_earned",
      travel: "route_travel"
    };
    if (enabled && wavNames[effect]) {
      var url = (BarkatAssets ? BarkatAssets.audio.sfxBase : "../../images/barakat_audio_pack_v1/barakat_audio_pack/audio/sfx/") + wavNames[effect] + ".wav";
      var wav = wavCache[url] || new Audio(url);
      wavCache[url] = wav;
      wav.volume = (AdventureState.audioSettings.sfxVolume || 60) / 100;
      wav.currentTime = 0;
      wav.play().catch(function () {});
    }
    var sounds = {
      click: [[740, 0.07, 0.018, "triangle"]],
      preview: [[523.25, 0.16, 0.035]],
      enter: [[587.33, 0.14, 0.04], [783.99, 0.24, 0.035]],
      correct: [[523.25, 0.18, 0.04], [659.25, 0.2, 0.04], [783.99, 0.3, 0.04]],
      incorrect: [[293.66, 0.2, 0.035], [246.94, 0.26, 0.03]],
      message: [[587.33, 0.13, 0.03], [783.99, 0.16, 0.032], [987.77, 0.24, 0.03]],
      unlock: [[523.25, 0.13, 0.032], [659.25, 0.13, 0.032], [783.99, 0.16, 0.035], [1046.5, 0.38, 0.035]]
    };
    var sequence = sounds[effect] || [];
    sequence.forEach(function (note, index) {
      window.setTimeout(function () {
        playTone(note[0], note[1], note[2], note[3]);
      }, index * 110);
    });
  }

  function toggle() {
    return enabled ? stop() : start();
  }

  function setMusicVolume(percent) {
    if (musicGain && context) {
      musicGain.gain.setTargetAtTime(Math.max(0, Math.min(1, percent / 100)) * 0.38, context.currentTime, 0.03);
    }
  }

  function setSfxVolume(percent) {
    if (sfxGain && context) {
      sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, percent / 100)), context.currentTime, 0.03);
    }
  }

  return {
    start: start,
    stop: stop,
    toggle: toggle,
    play: play,
    setMusicVolume: setMusicVolume,
    setSfxVolume: setSfxVolume,
    get enabled() { return enabled; }
  };
})();
