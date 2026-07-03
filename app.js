"use strict";

const DESIGN_WIDTH = 1920;
const DESIGN_HEIGHT = 1080;
const GAME_MODE_STORAGE_KEY = "math-counting-game-mode";

const defaultQuestions = [
  { text: "請數一數畫面中有幾個物件？", count: 5, answer: 5 },
  { text: "請數一數畫面中有幾個物件？", count: 8, answer: 8 },
  { text: "請數一數畫面中有幾個物件？", count: 3, answer: 3 },
  { text: "請數一數畫面中有幾個物件？", count: 6, answer: 6 },
  { text: "請數一數畫面中有幾個物件？", count: 4, answer: 4 }
];

const defaultConfig = {
  startNumber: 0,
  questions: defaultQuestions
};

const defaultGameSettings = {
  gameName: "貓狗大戰",
  defaultGameMode: "bestOf",
  players: {
    dog: "狗狗",
    cat: "貓咪"
  }
};

const IMAGE_ASSETS = {
  gameBg: ["assets/Image/遊戲主題素材/遊戲背景.jpg", "assets/Image/遊戲主題素材/遊戲背景.png"],
  questionBg: ["assets/Image/題庫素材/題目圖片.jpg", "assets/Image/題庫素材/題目圖片.png"],
  questionItem: ["assets/Image/題庫素材/題目物件.png", "assets/Image/題庫素材/題目物件.jpg"]
};

const THEME_ASSETS = {
  gameTitle: ["assets/Image/遊戲主題素材/遊戲標題.png", "assets/Image/遊戲主題素材/遊戲標題.jpg"],
  dogAvatar: ["assets/Image/遊戲主題素材/P1_頭像.png", "assets/Image/遊戲主題素材/P1_頭像.jpg"],
  catAvatar: ["assets/Image/遊戲主題素材/P2_頭像.png", "assets/Image/遊戲主題素材/P2_頭像.jpg"]
};

const PLAYER_CONFIG = {
  dog: {
    key: "dog",
    number: "玩家 1",
    name: "狗狗",
    colorClass: "dog",
    avatar: "assets/Image/遊戲主題素材/P1_頭像.png",
    gameGuide: "assets/UI/遊戲畫面/遊戲畫面_P1_說明框.png",
    roundScoreLabel: "assets/UI/結算畫面/結算畫面_P1得分說明.png",
    finalStatuses: {
      win: {
        sideText: "assets/UI/遊戲結束/遊戲結束_P1_獲勝圖.png",
        emblem: "assets/UI/遊戲結束/遊戲結束_獲勝圖標.png",
        label: "獲勝"
      },
      lose: {
        sideText: "assets/UI/遊戲結束/遊戲結束_P1_失敗圖.png",
        emblem: "assets/UI/遊戲結束/遊戲結束_失敗圖標.png",
        label: "失敗"
      },
      draw: {
        sideText: "assets/UI/遊戲結束/遊戲結束_P1_平手圖.png",
        emblem: "assets/UI/遊戲結束/遊戲結束_平手圖標.png",
        label: "平手"
      }
    }
  },
  cat: {
    key: "cat",
    number: "玩家 2",
    name: "貓咪",
    colorClass: "cat",
    avatar: "assets/Image/遊戲主題素材/P2_頭像.png",
    gameGuide: "assets/UI/遊戲畫面/遊戲畫面_P2_說明框.png",
    roundScoreLabel: "assets/UI/結算畫面/結算畫面_P2得分說明.png",
    finalStatuses: {
      win: {
        sideText: "assets/UI/遊戲結束/遊戲結束_P2_獲勝圖.png",
        emblem: "assets/UI/遊戲結束/遊戲結束_獲勝圖標.png",
        label: "獲勝"
      },
      lose: {
        sideText: "assets/UI/遊戲結束/遊戲結束_P2_失敗圖.png",
        emblem: "assets/UI/遊戲結束/遊戲結束_失敗圖標.png",
        label: "失敗"
      },
      draw: {
        sideText: "assets/UI/遊戲結束/遊戲結束_P2_失敗圖_1.png",
        emblem: "assets/UI/遊戲結束/遊戲結束_平手圖標.png",
        label: "平手"
      }
    }
  }
};

const state = {
  config: { ...defaultConfig },
  gameSettings: {
    gameName: defaultGameSettings.gameName,
    defaultGameMode: defaultGameSettings.defaultGameMode,
    players: { ...defaultGameSettings.players }
  },
  gameMode: readStoredGameMode(defaultGameSettings.defaultGameMode),
  screen: "start",
  currentRound: 0,
  currentQuestion: defaultQuestions[0],
  scores: { dog: 0, cat: 0 },
  answers: { dog: defaultConfig.startNumber, cat: defaultConfig.startNumber },
  submitted: { dog: null, cat: null },
  roundWinner: null,
  roundEnded: false,
  objectLayout: [],
  imageAssetVersion: Date.now(),
  resolvedImageAssets: {
    gameBg: IMAGE_ASSETS.gameBg[0],
    gameTitle: THEME_ASSETS.gameTitle[0],
    dogAvatar: THEME_ASSETS.dogAvatar[0],
    catAvatar: THEME_ASSETS.catAvatar[0],
    questionBg: IMAGE_ASSETS.questionBg[0],
    questionItem: IMAGE_ASSETS.questionItem[0]
  },
  lastInputWasTouch: false
};

const players = PLAYER_CONFIG;

const el = {};
const keyboardPressTimers = new WeakMap();

document.addEventListener("DOMContentLoaded", async () => {
  setupStageScale();
  cacheElements();
  window.AudioManager?.initAudio();
  bindEvents();
  updateMusicToggleUi();
  await resetToHome();
});

async function loadTextSettings() {
  const [questionConfig, gameSettings] = await Promise.all([
    loadConfig(),
    loadGameSettings()
  ]);
  state.config = questionConfig;
  state.gameSettings = gameSettings;
  state.gameMode = readStoredGameMode(state.gameSettings.defaultGameMode);
  applyGameSettings();
}

function setupStageScale() {
  scaleGameRoot();
  window.addEventListener("resize", scaleGameRoot, { passive: true });
  window.addEventListener("orientationchange", scaleGameRoot, { passive: true });
  document.addEventListener("fullscreenchange", scaleGameRoot);
}

function scaleGameRoot() {
  const gameRoot = document.getElementById("game-root");
  if (!gameRoot) return;
  const isFullscreen = Boolean(document.fullscreenElement);
  const screenSize = getScreenSize();
  const stageWidth = isFullscreen ? screenSize.width : window.innerWidth;
  const stageHeight = isFullscreen ? screenSize.height : window.innerHeight;
  const shouldRotateUi = isFullscreen && screenSize.height > screenSize.width;
  const scale = shouldRotateUi
    ? Math.min(stageWidth / DESIGN_HEIGHT, stageHeight / DESIGN_WIDTH)
    : Math.min(stageWidth / DESIGN_WIDTH, stageHeight / DESIGN_HEIGHT);

  gameRoot.style.left = "50%";
  gameRoot.style.top = "50%";
  gameRoot.style.transform = shouldRotateUi
    ? `translate(-50%, -50%) rotate(90deg) scale(${scale})`
    : `translate(-50%, -50%) scale(${scale})`;
}

function getScreenSize() {
  return {
    width: screen.width || window.innerWidth,
    height: screen.height || window.innerHeight
  };
}

function cacheElements() {
  [
    "startScreen",
    "gameScreen",
    "roundResultScreen",
    "finalScreen",
    "fullscreenButton",
    "musicToggleButton",
    "modeToggle",
    "modeNote",
    "startButton",
    "roundNumber",
    "totalRounds",
    "dogScoreTop",
    "catScoreTop",
    "questionText",
    "pond",
    "dogAnswer",
    "catAnswer",
    "dogFeedback",
    "catFeedback",
    "dogMinus",
    "dogPlus",
    "dogSubmit",
    "catMinus",
    "catPlus",
    "catSubmit",
    "resultRoundNumber",
    "resultTotalRounds",
    "dogResultScoreTop",
    "catResultScoreTop",
    "correctAnswer",
    "dogResultAnswer",
    "catResultAnswer",
    "roundWinnerText",
    "resultPreview",
    "dogRoundBadge",
    "catRoundBadge",
    "dogRoundStarDeco",
    "catRoundStarDeco",
    "dogRoundStatusImage",
    "catRoundStatusImage",
    "nextRoundButton",
    "dogFinalScore",
    "catFinalScore",
    "finalWinnerText",
    "finalResultIcon",
    "playAgainButton",
    "homeButton",
    "dogFinalCard",
    "catFinalCard",
    "dogFinalEmblem",
    "catFinalEmblem",
    "dogFinalStatusImage",
    "catFinalStatusImage"
  ].forEach((id) => {
    el[id] = document.getElementById(id);
  });
}

function bindEvents() {
  window.addEventListener("pointerdown", (event) => {
    state.lastInputWasTouch = event.pointerType === "touch";
  }, { passive: true });

  el.fullscreenButton.addEventListener("click", toggleFullscreen);
  el.musicToggleButton.addEventListener("click", toggleMusic);
  document.addEventListener("fullscreenchange", updateFullscreenUi);

  el.modeToggle.addEventListener("click", () => {
    state.gameMode = state.gameMode === "bestOf" ? "full" : "bestOf";
    writeStoredGameMode(state.gameMode);
    updateModeUi();
  });

  el.startButton.addEventListener("click", startGame);
  el.nextRoundButton.addEventListener("click", handleNextRound);
  el.playAgainButton.addEventListener("click", resetToHome);
  el.homeButton.addEventListener("click", resetToHome);

  bindGameControl(el.dogMinus, () => changeAnswer("dog", -1));
  bindGameControl(el.dogPlus, () => changeAnswer("dog", 1));
  bindGameControl(el.dogSubmit, () => submitAnswer("dog"));

  bindGameControl(el.catMinus, () => changeAnswer("cat", -1));
  bindGameControl(el.catPlus, () => changeAnswer("cat", 1));
  bindGameControl(el.catSubmit, () => submitAnswer("cat"));

  document.addEventListener("keydown", (event) => {
    if (state.screen !== "game" || state.roundEnded) return;

    const control = getKeyboardControl(event);
    if (!control) return;

    if (control.preventDefault) {
      event.preventDefault();
    }
    if (event.repeat) return;

    window.AudioManager?.playButtonClick();
    playKeyboardButtonAnimation(control.button);
    control.action();
  });
}

function getKeyboardControl(event) {
  const key = event.key.toLowerCase();
  if (key === "a") return { button: el.dogMinus, action: () => changeAnswer("dog", -1) };
  if (key === "d") return { button: el.dogPlus, action: () => changeAnswer("dog", 1) };
  if (key === "s") return { button: el.dogSubmit, action: () => submitAnswer("dog") };
  if (event.key === "ArrowLeft") return { button: el.catMinus, action: () => changeAnswer("cat", -1), preventDefault: true };
  if (event.key === "ArrowRight") return { button: el.catPlus, action: () => changeAnswer("cat", 1), preventDefault: true };
  if (event.key === "ArrowDown") return { button: el.catSubmit, action: () => submitAnswer("cat"), preventDefault: true };
  return null;
}

function playKeyboardButtonAnimation(button) {
  if (!button) return;
  const oldTimer = keyboardPressTimers.get(button);
  if (oldTimer) {
    clearTimeout(oldTimer);
  }
  button.classList.remove("is-key-pressed");
  void button.offsetWidth;
  button.classList.add("is-key-pressed");
  keyboardPressTimers.set(button, setTimeout(() => {
    button.classList.remove("is-key-pressed");
    keyboardPressTimers.delete(button);
  }, 110));
}

function bindGameControl(button, action) {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    state.lastInputWasTouch = event.pointerType === "touch";
    action();
  });
}

async function loadConfig() {
  try {
    const text = await loadDetaTextAsset("assets/Deta/題庫設定.js", "QUESTION_BANK_TEXT");
    return normalizeConfig(parseConfigText(text));
  } catch {
    return { ...defaultConfig, questions: [...defaultQuestions] };
  }
}

async function loadGameSettings() {
  try {
    const text = await loadDetaTextAsset("assets/Deta/遊戲設定.js", "GAME_SETTINGS_TEXT");
    return normalizeGameSettings(parseGameSettingsText(text));
  } catch {
    return cloneDefaultGameSettings();
  }
}

function loadDetaTextAsset(path, globalName) {
  return new Promise((resolve, reject) => {
    window[globalName] = undefined;

    const script = document.createElement("script");
    script.src = assetVersionUrl(path);
    script.async = false;
    script.onload = () => {
      const text = window[globalName];
      script.remove();
      if (typeof text === "string") {
        resolve(text);
      } else {
        reject(new Error(`${globalName} is not defined`));
      }
    };
    script.onerror = () => {
      script.remove();
      reject(new Error(`Failed to load ${path}`));
    };
    document.head.appendChild(script);
  });
}

function assetVersionUrl(path) {
  return `${path}?v=${Date.now()}`;
}

function parseGameSettingsText(text) {
  const settings = cloneDefaultGameSettings();
  text.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\s*([^=#;]+?)\s*=\s*(.*?)\s*$/);
    if (!match) return;

    const key = match[1].trim();
    const value = match[2].trim();
    if (!value) return;

    if (key === "遊戲名稱") {
      settings.gameName = value;
    } else if (key === "預設是否打滿全題") {
      settings.defaultGameMode = parseDefaultGameMode(value);
    } else if (key === "P1玩家名稱" || key === "P1名稱") {
      settings.players.dog = value;
    } else if (key === "P2玩家名稱" || key === "P2名稱") {
      settings.players.cat = value;
    }
  });
  return settings;
}

function normalizeGameSettings(settings) {
  const gameName = String(settings.gameName || defaultGameSettings.gameName).trim();
  const dogName = String(settings.players?.dog || defaultGameSettings.players.dog).trim();
  const catName = String(settings.players?.cat || defaultGameSettings.players.cat).trim();
  const defaultGameMode = settings.defaultGameMode === "full" ? "full" : "bestOf";

  return {
    gameName: gameName || defaultGameSettings.gameName,
    defaultGameMode,
    players: {
      dog: dogName || defaultGameSettings.players.dog,
      cat: catName || defaultGameSettings.players.cat
    }
  };
}

function parseDefaultGameMode(value) {
  const normalized = String(value).trim().toLowerCase();
  if (["是", "yes", "true", "1", "full", "打滿全題"].includes(normalized)) return "full";
  if (["否", "no", "false", "0", "bestof", "5戰3勝"].includes(normalized)) return "bestOf";
  return defaultGameSettings.defaultGameMode;
}

function cloneDefaultGameSettings() {
  return {
    gameName: defaultGameSettings.gameName,
    defaultGameMode: defaultGameSettings.defaultGameMode,
    players: { ...defaultGameSettings.players }
  };
}

function parseConfigText(text) {
  const questions = [];
  const sections = text.matchAll(/\[Question(\d+)\]([\s\S]*?)(?=\n\[Question\d+\]|\s*$)/g);

  for (const section of sections) {
    const values = {};
    section[2].split(/\r?\n/).forEach((line) => {
      const match = line.match(/^\s*([A-Za-z]+)\s*=\s*(.*?)\s*$/);
      if (!match) return;
      values[match[1].toLowerCase()] = match[2];
    });

    const count = Number(values.count);
    const answer = Number(values.answer);
    if (!Number.isFinite(count) || !Number.isFinite(answer)) continue;

    questions.push({
      text: values.text || "請數一數畫面中有幾個物件？",
      count: Math.floor(count),
      answer: Math.floor(answer)
    });
  }

  return {
    startNumber: parseOptionalNumber(text, "startNumber", defaultConfig.startNumber),
    questions
  };
}

function parseOptionalNumber(text, key, fallback) {
  const match = text.match(new RegExp(`^\\s*${key}\\s*=\\s*(\\d+)\\s*$`, "im"));
  return match ? Number(match[1]) : fallback;
}

function normalizeConfig(config) {
  const safeQuestions = (config.questions && config.questions.length ? config.questions : defaultQuestions)
    .map((question) => ({
      text: String(question.text || "請數一數畫面中有幾個物件？"),
      count: clamp(Math.floor(question.count), 1, 30),
      answer: clamp(Math.floor(question.answer), 0, 99)
    }));

  return {
    startNumber: clamp(Math.floor(config.startNumber ?? defaultConfig.startNumber), 0, 99),
    questions: safeQuestions
  };
}

function updateStaticLabels() {
  const total = getTotalRounds();
  el.totalRounds.textContent = total;
  el.resultTotalRounds.textContent = total;
  applyPlayerConfig();
}

function applyGameSettings() {
  players.dog.name = state.gameSettings.players.dog;
  players.cat.name = state.gameSettings.players.cat;
  document.title = state.gameSettings.gameName;
  document.querySelectorAll(".home-main-title").forEach((node) => {
    node.src = imageAssetUrl(state.resolvedImageAssets.gameTitle);
    node.alt = state.gameSettings.gameName;
  });
  const gameRoot = document.getElementById("game-root");
  if (gameRoot) {
    gameRoot.setAttribute("aria-label", `${state.gameSettings.gameName} 雙人數數遊戲`);
  }
}

function applyPlayerConfig() {
  Object.entries(players).forEach(([key, player]) => {
    document.querySelectorAll(`[data-player-name="${key}"]`).forEach((node) => {
      node.textContent = player.name;
    });
    document.querySelectorAll(`[data-player-number="${key}"]`).forEach((node) => {
      node.textContent = player.number;
    });
    document.querySelectorAll(`[data-player-avatar="${key}"]`).forEach((node) => {
      node.src = imageAssetUrl(getPlayerAvatarAsset(key));
      node.alt = `${player.name}玩家`;
    });
    document.querySelectorAll(`[data-player-guide="${key}"]`).forEach((node) => {
      node.src = player.gameGuide;
    });
  });
}

function updateModeUi() {
  const total = getTotalRounds();
  const winsNeeded = getWinsNeeded();
  const isBestOf = state.gameMode === "bestOf";
  const modeLabel = el.modeToggle.querySelector(".mode-label");
  const modeText = isBestOf ? "5戰3勝" : "打滿全題";
  if (modeLabel) {
    modeLabel.textContent = modeText;
  } else {
    el.modeToggle.textContent = modeText;
  }
  el.modeToggle.setAttribute("aria-label", `切換遊戲模式，目前是${modeText}`);
  el.modeToggle.setAttribute("aria-pressed", String(!isBestOf));
  el.modeNote.textContent = isBestOf
    ? `遊戲模式：題目一共 ${total} 題，先拿 ${winsNeeded} 分獲勝`
    : `遊戲模式：題目一共 ${total} 題，完整打完所有題目`;
}

function readStoredGameMode(fallbackMode = "bestOf") {
  try {
    const storedMode = localStorage.getItem(GAME_MODE_STORAGE_KEY);
    return storedMode === "full" || storedMode === "bestOf" ? storedMode : fallbackMode;
  } catch {
    return fallbackMode;
  }
}

function writeStoredGameMode(mode) {
  try {
    localStorage.setItem(GAME_MODE_STORAGE_KEY, mode === "full" ? "full" : "bestOf");
  } catch {
    // Storage can be unavailable in private or restricted browser contexts.
  }
}

async function resetToHome() {
  await loadTextSettings();
  await refreshImageAssets();
  state.screen = "start";
  showScreen("startScreen");
  updateStaticLabels();
  updateModeUi();
}

async function startGame() {
  await refreshImageAssets();
  state.currentRound = 0;
  state.scores = { dog: 0, cat: 0 };
  beginRound();
}

async function refreshImageAssets() {
  state.imageAssetVersion = Date.now();
  state.resolvedImageAssets = {
    gameBg: await resolveImageAsset(IMAGE_ASSETS.gameBg),
    gameTitle: await resolveImageAsset(THEME_ASSETS.gameTitle),
    dogAvatar: await resolveImageAsset(THEME_ASSETS.dogAvatar),
    catAvatar: await resolveImageAsset(THEME_ASSETS.catAvatar),
    questionBg: await resolveImageAsset(IMAGE_ASSETS.questionBg),
    questionItem: await resolveImageAsset(IMAGE_ASSETS.questionItem)
  };
  document.documentElement.style.setProperty(
    "--game-bg-image",
    `url("${imageAssetUrl(state.resolvedImageAssets.gameBg)}")`
  );
  document.documentElement.style.setProperty(
    "--question-bg-image",
    `url("${imageAssetUrl(state.resolvedImageAssets.questionBg)}")`
  );
  refreshThemeAssetImages();
}

function resolveImageAsset(candidates) {
  return new Promise((resolve) => {
    let index = 0;

    const tryNext = () => {
      const candidate = candidates[index];
      if (!candidate) {
        resolve(candidates[0]);
        return;
      }

      const image = new Image();
      image.onload = () => resolve(candidate);
      image.onerror = () => {
        index += 1;
        tryNext();
      };
      image.src = imageAssetUrl(candidate);
    };

    tryNext();
  });
}

function imageAssetUrl(path) {
  return `${path}?v=${state.imageAssetVersion}`;
}

function refreshThemeAssetImages() {
  document.querySelectorAll(".home-main-title").forEach((node) => {
    node.src = imageAssetUrl(state.resolvedImageAssets.gameTitle);
  });

  Object.entries(players).forEach(([key, player]) => {
    document.querySelectorAll(`[data-player-avatar="${key}"]`).forEach((node) => {
      node.src = imageAssetUrl(getPlayerAvatarAsset(key));
      node.alt = `${player.name}玩家`;
    });
  });
}

function getPlayerAvatarAsset(playerKey) {
  return playerKey === "dog"
    ? state.resolvedImageAssets.dogAvatar
    : state.resolvedImageAssets.catAvatar;
}

function beginRound() {
  state.currentRound += 1;
  state.currentQuestion = state.config.questions[state.currentRound - 1] || state.config.questions[0];
  state.screen = "game";
  state.roundEnded = false;
  state.roundWinner = null;
  state.answers = {
    dog: state.config.startNumber,
    cat: state.config.startNumber
  };
  state.submitted = { dog: null, cat: null };

  showScreen("gameScreen");
  renderRoundInfo();
  renderAnswers();
  renderFeedback();
  renderQuestion();
  renderFrogs(state.currentQuestion.count);
}

function handleNextRound() {
  if (isGameOver()) {
    showFinal();
  } else {
    beginRound();
  }
}

function showScreen(activeId) {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.toggle("is-active", screen.id === activeId);
  });
}

function renderRoundInfo() {
  el.roundNumber.textContent = state.currentRound;
  el.resultRoundNumber.textContent = state.currentRound;
  el.dogScoreTop.textContent = state.scores.dog;
  el.catScoreTop.textContent = state.scores.cat;
  if (el.dogResultScoreTop) el.dogResultScoreTop.textContent = state.scores.dog;
  if (el.catResultScoreTop) el.catResultScoreTop.textContent = state.scores.cat;
}

function renderQuestion() {
  el.questionText.textContent = state.currentQuestion.text;
}

function renderAnswers() {
  el.dogAnswer.textContent = state.answers.dog;
  el.catAnswer.textContent = state.answers.cat;
}

function renderFeedback() {
  el.dogFeedback.textContent = getFeedback("dog");
  el.catFeedback.textContent = getFeedback("cat");
}

function getFeedback(player) {
  const submittedAnswer = state.submitted[player];
  if (submittedAnswer === null) return "";
  if (submittedAnswer === state.currentQuestion.answer) return "答對！";
  return `答錯了，再試一次！\n你剛剛選 ${submittedAnswer}`;
}

function changeAnswer(player, amount) {
  if (state.roundEnded) return;
  state.answers[player] = clamp(state.answers[player] + amount, 0, 99);
  renderAnswers();
}

function submitAnswer(player) {
  if (state.roundEnded) return;
  state.submitted[player] = state.answers[player];

  if (state.answers[player] === state.currentQuestion.answer) {
    window.AudioManager?.playCorrect();
    state.roundWinner = player;
    state.scores[player] += 1;
    endRound();
    return;
  }

  renderFeedback();
  window.AudioManager?.playWrong();
}

function endRound() {
  if (state.roundEnded) return;
  state.roundEnded = true;
  renderRoundResult();
  state.screen = "result";
  showScreen("roundResultScreen");
}

function renderRoundResult() {
  const dogSubmitted = state.submitted.dog ?? state.answers.dog;
  const catSubmitted = state.submitted.cat ?? state.answers.cat;

  el.resultRoundNumber.textContent = state.currentRound;
  el.correctAnswer.textContent = state.currentQuestion.answer;
  el.dogResultAnswer.textContent = dogSubmitted;
  el.catResultAnswer.textContent = catSubmitted;
  el.dogResultScoreTop.textContent = state.scores.dog;
  el.catResultScoreTop.textContent = state.scores.cat;
  renderResultPreview();
  el.dogRoundBadge.textContent = state.roundWinner === "dog" ? 1 : 0;
  el.catRoundBadge.textContent = state.roundWinner === "cat" ? 1 : 0;
  el.dogRoundStarDeco.hidden = state.roundWinner !== "dog";
  el.catRoundStarDeco.hidden = state.roundWinner !== "cat";
  el.dogRoundStatusImage.src = state.roundWinner === "dog"
    ? "assets/UI/結算畫面/結算畫面_勝利方圖示.png"
    : "assets/UI/結算畫面/結算畫面_答錯方圖示.png";
  el.catRoundStatusImage.src = state.roundWinner === "cat"
    ? "assets/UI/結算畫面/結算畫面_勝利方圖示.png"
    : "assets/UI/結算畫面/結算畫面_答錯方圖示.png";

  if (state.roundWinner) {
    const winnerName = players[state.roundWinner].name;
    el.roundWinnerText.textContent = `${winnerName}答對！${winnerName}得 1 分！`;
    el.roundWinnerText.classList.toggle("is-dog-winner", state.roundWinner === "dog");
    el.roundWinnerText.classList.toggle("is-cat-winner", state.roundWinner === "cat");
  } else {
    el.roundWinnerText.textContent = "本回合無人得分。";
    el.roundWinnerText.classList.remove("is-dog-winner", "is-cat-winner");
  }

  const finalRound = isGameOver();
  el.nextRoundButton.classList.toggle("is-final-result", finalRound);
  el.nextRoundButton.textContent = finalRound ? "查看最終結果" : "下一回合";
}

function isGameOver() {
  if (state.currentRound >= getTotalRounds()) return true;
  if (state.gameMode !== "bestOf") return false;
  return state.scores.dog >= getWinsNeeded() || state.scores.cat >= getWinsNeeded();
}

function showFinal() {
  state.screen = "final";
  el.dogFinalScore.textContent = state.scores.dog;
  el.catFinalScore.textContent = state.scores.cat;

  const winner = getFinalWinner();
  el.dogFinalCard.classList.toggle("is-loser", winner === "cat");
  el.catFinalCard.classList.toggle("is-loser", winner === "dog");

  if (winner === "dog") {
    window.AudioManager?.playGameEnd();
    el.finalWinnerText.textContent = `${players.dog.name}獲勝!!`;
    el.finalWinnerText.classList.add("is-dog-winner");
    el.finalWinnerText.classList.remove("is-cat-winner");
    renderFinalStatus("dog", "win");
    renderFinalStatus("cat", "lose");
    el.finalResultIcon.src = players.dog.finalStatuses.win.emblem;
  } else if (winner === "cat") {
    window.AudioManager?.playGameEnd();
    el.finalWinnerText.textContent = `${players.cat.name}獲勝!!`;
    el.finalWinnerText.classList.add("is-cat-winner");
    el.finalWinnerText.classList.remove("is-dog-winner");
    renderFinalStatus("dog", "lose");
    renderFinalStatus("cat", "win");
    el.finalResultIcon.src = players.cat.finalStatuses.win.emblem;
  } else {
    window.AudioManager?.playDraw();
    el.finalWinnerText.textContent = "平手！";
    el.finalWinnerText.classList.remove("is-dog-winner", "is-cat-winner");
    renderFinalStatus("dog", "draw");
    renderFinalStatus("cat", "draw");
    el.finalResultIcon.src = "assets/UI/遊戲結束/遊戲結束_平手圖標.png";
    el.dogFinalCard.classList.remove("is-loser");
    el.catFinalCard.classList.remove("is-loser");
  }

  el.finalWinnerText.dataset.text = el.finalWinnerText.textContent;
  showScreen("finalScreen");
}

function renderFinalStatus(playerKey, statusKey) {
  const status = players[playerKey].finalStatuses[statusKey];
  const capitalized = playerKey === "dog" ? "dog" : "cat";
  el[`${capitalized}FinalEmblem`].src = imageAssetUrl(status.emblem);
  el[`${capitalized}FinalStatusImage`].src = imageAssetUrl(status.sideText);
  el[`${capitalized}FinalStatusImage`].alt = status.label;
}

function getFinalWinner() {
  if (state.scores.dog > state.scores.cat) return "dog";
  if (state.scores.cat > state.scores.dog) return "cat";
  return null;
}

function getTotalRounds() {
  return state.config.questions.length;
}

function getWinsNeeded() {
  return Math.floor(getTotalRounds() / 2) + 1;
}

function renderFrogs(count) {
  const slots = buildFrogSlots();
  shuffle(slots);

  state.objectLayout = slots.slice(0, count).sort((a, b) => a.y - b.y);
  renderObjects(el.pond, state.objectLayout);
}

function renderResultPreview() {
  renderObjects(el.resultPreview, state.objectLayout);
}

function renderObjects(container, layout) {
  container.replaceChildren();

  layout.forEach((slot, index) => {
    const frog = document.createElement("div");
    frog.className = "frog";
    frog.style.left = `${slot.x}%`;
    frog.style.top = `${slot.y}%`;
    frog.style.zIndex = String(10 + index);
    frog.setAttribute("aria-label", "題目物件");

    const img = document.createElement("img");
    img.src = imageAssetUrl(state.resolvedImageAssets.questionItem);
    img.alt = "";
    img.addEventListener("load", () => {
      applyObjectAspectClass(frog, img);
      emoji.hidden = true;
    });
    img.addEventListener("error", () => {
      img.hidden = true;
    });

    const emoji = document.createElement("span");
    emoji.textContent = "🐸";
    emoji.setAttribute("aria-hidden", "true");

    frog.append(img, emoji);
    container.append(frog);
  });
}

function applyObjectAspectClass(objectNode, imageNode) {
  objectNode.classList.remove("is-landscape-object", "is-portrait-object", "is-square-object");
  const { naturalWidth, naturalHeight } = imageNode;
  if (!naturalWidth || !naturalHeight || naturalWidth === naturalHeight) {
    objectNode.classList.add("is-square-object");
  } else if (naturalWidth > naturalHeight) {
    objectNode.classList.add("is-landscape-object");
  } else {
    objectNode.classList.add("is-portrait-object");
  }
}

function buildFrogSlots() {
  const slots = [];
  const columns = 6;
  const rows = 5;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const baseX = 10 + column * 16;
      const baseY = 16 + row * 16;
      slots.push({
        x: clamp(baseX + randomInt(-4, 4), 6, 94),
        y: clamp(baseY + randomInt(-3, 3), 10, 88)
      });
    }
  }
  return slots;
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    updateFullscreenUi();
  }
}

function toggleMusic() {
  const isMuted = window.AudioManager?.toggleMuted?.() ?? el.musicToggleButton.classList.toggle("is-muted");
  updateMusicToggleUi(isMuted);
}

function updateMusicToggleUi(isMuted = window.AudioManager?.getState?.().muted ?? false) {
  el.musicToggleButton.classList.toggle("is-muted", isMuted);
  el.musicToggleButton.textContent = "";
  el.musicToggleButton.setAttribute("aria-pressed", String(isMuted));
  el.musicToggleButton.setAttribute("aria-label", isMuted ? "開啟音樂" : "關閉音樂");
}

function updateFullscreenUi() {
  const isFullscreen = Boolean(document.fullscreenElement);
  el.fullscreenButton.textContent = isFullscreen ? "↙" : "⛶";
  el.fullscreenButton.setAttribute("aria-label", isFullscreen ? "取消全螢幕" : "切換全螢幕");
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}
