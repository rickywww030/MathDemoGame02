"use strict";

(function () {
  const MUTE_STORAGE_KEY = "math-counting-game-audio-muted";
  const AUDIO_ASSET_VERSION = Date.now();

  const AUDIO_PATHS = {
    bgm: "assets/audio/背景音樂.mp3",
    correct: "assets/audio/答對音效.mp3",
    wrong: "assets/audio/答錯音效.mp3",
    gameEnd: "assets/audio/遊戲結束.mp3",
    draw: "assets/audio/遊戲結束.mp3",
    buttonClick: ["assets/audio/按鈕聲音.wav", "assets/audio/按鈕聲音.mp3"]
  };

  const VOLUMES = {
    bgm: 0.25,
    sfx: 0.8,
    buttonClick: 0.6
  };

  const audioState = {
    initialized: false,
    hasUserInteracted: false,
    bgmStarted: false,
    muted: false,
    bgm: null,
    sounds: {},
    warned: new Set()
  };

  function initAudio() {
    if (audioState.initialized) return;
    audioState.initialized = true;
    audioState.muted = readStoredMuted();

    audioState.bgm = createAudio(AUDIO_PATHS.bgm, VOLUMES.bgm, true, "背景音樂.mp3");
    audioState.sounds.correct = createAudio(AUDIO_PATHS.correct, VOLUMES.sfx, false, "答對音效.mp3");
    audioState.sounds.wrong = createAudio(AUDIO_PATHS.wrong, VOLUMES.sfx, false, "答錯音效.mp3");
    audioState.sounds.gameEnd = createAudio(AUDIO_PATHS.gameEnd, VOLUMES.sfx, false, "遊戲結束.mp3");
    audioState.sounds.draw = createAudio(AUDIO_PATHS.draw, VOLUMES.sfx, false, "遊戲結束.mp3");
    audioState.sounds.buttonClick = createAudio(AUDIO_PATHS.buttonClick, VOLUMES.buttonClick, false, "按鈕聲音.wav");

    document.addEventListener("pointerdown", unlockAudio, { once: true });
    document.addEventListener("keydown", unlockAudio, { once: true });
    document.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) {
        playButtonClick();
      }
    });
  }

  function createAudio(src, volume, loop, fileName) {
    const sources = Array.isArray(src) ? src : [src];
    const audio = new Audio(audioAssetUrl(sources[0]));
    audio.preload = "auto";
    audio.volume = volume;
    audio.loop = loop;
    audio.dataset.sourceIndex = "0";
    audio.dataset.fileName = fileName;
    audio.addEventListener("error", () => {
      if (useNextAudioSource(audio, sources)) return;
      warnMissing(audio.dataset.fileName);
    });
    return audio;
  }

  function audioAssetUrl(src) {
    return `${src}?v=${AUDIO_ASSET_VERSION}`;
  }

  function useNextAudioSource(audio, sources) {
    const nextIndex = Number(audio.dataset.sourceIndex || 0) + 1;
    const nextSource = sources[nextIndex];
    if (!nextSource) return false;

    audio.dataset.sourceIndex = String(nextIndex);
    audio.dataset.fileName = audioFileName(nextSource);
    audio.src = audioAssetUrl(nextSource);
    audio.load();
    return true;
  }

  function audioFileName(src) {
    return src.split("/").pop() || src;
  }

  function unlockAudio() {
    audioState.hasUserInteracted = true;
    playBGM();
  }

  function playBGM() {
    if (audioState.muted || !audioState.bgm) return;
    if (audioState.bgmStarted && !audioState.bgm.paused) return;

    const playPromise = audioState.bgm.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise
        .then(() => {
          audioState.bgmStarted = true;
        })
        .catch(() => {
          warnMissing(audioState.bgm.dataset.fileName);
        });
      return;
    }

    audioState.bgmStarted = true;
  }

  function playSound(key, volume) {
    if (audioState.muted) return;

    const source = audioState.sounds[key];
    if (!source) return;

    const sound = source.cloneNode(true);
    sound.volume = volume;
    sound.addEventListener("error", () => warnMissing(source.dataset.fileName), { once: true });

    const playPromise = sound.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => warnMissing(source.dataset.fileName));
    }
  }

  function playButtonClick() {
    playSound("buttonClick", VOLUMES.buttonClick);
  }

  function playCorrect() {
    playSound("correct", VOLUMES.sfx);
  }

  function playWrong() {
    playSound("wrong", VOLUMES.sfx);
  }

  function playGameEnd() {
    playSound("gameEnd", VOLUMES.sfx);
  }

  function playDraw() {
    playSound("draw", VOLUMES.sfx);
  }

  function readStoredMuted() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  }

  function writeStoredMuted(value) {
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(Boolean(value)));
    } catch {
      // Storage can be unavailable in private or restricted browser contexts.
    }
  }

  function setMuted(value, options = {}) {
    audioState.muted = Boolean(value);
    if (options.persist !== false) {
      writeStoredMuted(audioState.muted);
    }

    if (audioState.bgm) {
      if (audioState.muted) {
        audioState.bgm.pause();
      } else if (audioState.hasUserInteracted) {
        playBGM();
      }
    }

    return audioState.muted;
  }

  function toggleMuted() {
    return setMuted(!audioState.muted);
  }

  function warnMissing(fileName) {
    if (!fileName || audioState.warned.has(fileName)) return;
    audioState.warned.add(fileName);
    console.warn(`音效檔案不存在或載入失敗：${fileName}`);
  }

  window.AudioManager = {
    initAudio,
    unlockAudio,
    playBGM,
    playButtonClick,
    playCorrect,
    playWrong,
    playGameEnd,
    playDraw,
    setMuted,
    toggleMuted,
    getState: () => ({
      hasUserInteracted: audioState.hasUserInteracted,
      bgmStarted: audioState.bgmStarted,
      initialized: audioState.initialized,
      muted: audioState.muted
    })
  };
})();
