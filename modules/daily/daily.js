export function init(container) {
  const card = container.querySelector("#dailyCard");
  const dateEl = container.querySelector("#dailyDate");
  const positionEl = container.querySelector("#dailyPosition");
  const messageEl = container.querySelector("#dailyMessage");
  const levelSelect = container.querySelector("#dailyLevel");

  const WORDS_URL = new URL("../../data/vocabulary.json", import.meta.url);
  const CUSTOM_KEY = "english-learning-custom-vocabulary";
  const HISTORY_KEY = "english-learning-study-history";
  const SELECTION_KEY = "english-learning-daily-selection";
  const LEVEL_KEY = "english-learning-daily-level";
  const GROUP_SIZE = 15;

  let words = [];
  let dailyWords = [];
  let index = 0;
  let selection = null;
  let currentLevel = localStorage.getItem(LEVEL_KEY) || "all";

  const today = new Date().toLocaleDateString("sv-SE");

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[c]);
  }

  function getWordKey(word) {
    return word.id != null
      ? `id:${word.id}`
      : `word:${String(word.word || "").toLowerCase()}`;
  }

  function shuffle(array) {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function selectionKey() {
    return `${SELECTION_KEY}-${currentLevel}`;
  }

  function saveSelection() {
    localStorage.setItem(selectionKey(), JSON.stringify(selection));
  }

  function filteredWords() {
    return currentLevel === "all"
      ? words
      : words.filter(w => String(w.level || "").trim() === currentLevel);
  }

  function populateLevelOptions() {
    const levelNames = {
      elementary: "國小",
      junior: "國中",
      senior: "高中"
    };

    const levels = [...new Set(
      words
        .map(w => String(w.level || "").trim())
        .filter(Boolean)
    )].sort();

    levelSelect.innerHTML = '<option value="all">全部程度</option>';

    levels.forEach(level => {
      const option = document.createElement("option");
      option.value = level;
      option.textContent = levelNames[level] || level;
      levelSelect.appendChild(option);
    });

    if (currentLevel !== "all" && !levels.includes(currentLevel)) {
      currentLevel = "all";
      localStorage.setItem(LEVEL_KEY, "all");
    }

    levelSelect.value = currentLevel;
  }

  function createSelection() {
    selection = {
      date: today,
      order: shuffle(filteredWords().map(getWordKey)),
      offset: 0
    };
    saveSelection();
  }

  function speak(text) {
    if (!text || !("speechSynthesis" in window)) {
      messageEl.textContent = "目前瀏覽器不支援語音播放。";
      return;
    }

    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.85;

    const voice = speechSynthesis.getVoices()
      .find(v => v.lang.toLowerCase().startsWith("en"));

    if (voice) utterance.voice = voice;
    speechSynthesis.speak(utterance);
  }

  function render() {
    const item = dailyWords[index];

    if (!item) {
      card.innerHTML = "<p>目前沒有可學習的單字。</p>";
      positionEl.textContent = "";
      return;
    }

    card.innerHTML = `
      <div class="daily-word">
        <div class="daily-word-header">
          <div class="daily-word-info">
        <h3>
          <button type="button" class="speak-inline" data-speak="word">🔊</button>
          ${escapeHTML(item.word)}
        </h3>
        <p>${escapeHTML(item.ipa || "")}　${escapeHTML(item.pos || "")}</p>
        <p class="daily-meaning">${escapeHTML(item.meaning || "")}</p>
          </div>
          <img
            class="daily-word-image"
            src="${new URL("../../images/vocabulary/" + encodeURIComponent(String(item.word).toLowerCase().replace(/[^a-z0-9'-]+/g, "_")) + ".jpg", import.meta.url).href}"
            alt="${escapeHTML(item.word)}"
            onerror="this.hidden=true"
          >
        </div>
      </div>
      <div class="daily-example">
        <p>
          <button type="button" class="speak-inline" data-speak="example">🔊</button>
          ${escapeHTML(item.example || "尚無例句")}
        </p>
        <p>${escapeHTML(item.translation || "")}</p>
      </div>
    `;

    dateEl.textContent = today;
    positionEl.textContent =
      `第 ${Math.floor(selection.offset / GROUP_SIZE) + 1} 組｜${index + 1} / ${dailyWords.length}`;
    messageEl.textContent = "";
  }

  function updateGroup() {
    const map = new Map(filteredWords().map(w => [getWordKey(w), w]));

    dailyWords = selection.order
      .slice(selection.offset, selection.offset + GROUP_SIZE)
      .map(key => map.get(key))
      .filter(Boolean);

    index = 0;
    saveSelection();
    render();
  }

  function loadSelection() {
    try {
      const saved = JSON.parse(localStorage.getItem(selectionKey()) || "null");

      if (saved?.date === today &&
          Array.isArray(saved.order) &&
          saved.order.length) {
        selection = saved;
        selection.offset = Math.max(0, Number(saved.offset) || 0);
      } else {
        createSelection();
      }
    } catch {
      createSelection();
    }

    updateGroup();
  }

  card.addEventListener("click", event => {
    const button = event.target.closest("[data-speak]");
    if (!button) return;

    const item = dailyWords[index];
    if (item) speak(button.dataset.speak === "word" ? item.word : item.example);
  });

  container.querySelector("#dailyPrevious").addEventListener("click", () => {
    if (index > 0) {
      index--;
      render();
    }
  });

  container.querySelector("#dailyNext").addEventListener("click", () => {
    if (index < dailyWords.length - 1) {
      index++;
      render();
    }
  });

  container.querySelector("#dailyLearned").addEventListener("click", () => {
    const item = dailyWords[index];
    if (!item) return;

    const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
    history[item.id ?? item.word] = today;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    messageEl.textContent = "已記錄學習。";
  });

  container.querySelector("#dailyNextGroup").addEventListener("click", () => {
    if (!words.length) return;

    const nextOffset = selection.offset + GROUP_SIZE;

    if (nextOffset >= selection.order.length) {
      createSelection();
      updateGroup();
      messageEl.textContent = "已重新隨機排列單字。";
    } else {
      selection.offset = nextOffset;
      updateGroup();
      messageEl.textContent = "已換成下一組單字。";
    }
  });

  levelSelect.value = currentLevel;

  levelSelect.addEventListener("change", () => {
    currentLevel = levelSelect.value;
    localStorage.setItem(LEVEL_KEY, currentLevel);
    loadSelection();
    messageEl.textContent = "已切換學習程度。";
  });

  async function loadWords() {
    try {
      const response = await fetch(WORDS_URL);
      if (!response.ok) throw new Error("單字庫讀取失敗");

      const builtIn = await response.json();
      const custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");

      words = [...builtIn, ...custom];
      populateLevelOptions();

      if (!words.length) {
        card.innerHTML = "<p>單字庫目前沒有可學習的單字。</p>";
        return;
      }

      loadSelection();
    } catch (error) {
      card.innerHTML = `<p>載入失敗：${escapeHTML(error.message)}</p>`;
    }
  }

  loadWords();
}
