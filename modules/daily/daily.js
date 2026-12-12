export function init(container) {
  const card = container.querySelector("#dailyCard");
  const dateEl = container.querySelector("#dailyDate");
  const positionEl = container.querySelector("#dailyPosition");
  const messageEl = container.querySelector("#dailyMessage");

  const WORDS_URL = new URL("../../data/vocabulary.json", import.meta.url);
  const CUSTOM_KEY = "english-learning-custom-vocabulary";
  const HISTORY_KEY = "english-learning-study-history";
  const SELECTION_KEY = "english-learning-daily-selection";
  const GROUP_SIZE = 15;

  let words = [];
  let dailyWords = [];
  let index = 0;
  let selection = null;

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

  function saveSelection() {
    localStorage.setItem(SELECTION_KEY, JSON.stringify(selection));
  }

  function createSelection() {
    selection = {
      date: today,
      order: shuffle(words.map(getWordKey)),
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
        <h3>
          <button type="button" class="speak-inline" data-speak="word">🔊</button>
          ${escapeHTML(item.word)}
        </h3>
        <p>${escapeHTML(item.ipa || "")}　${escapeHTML(item.pos || "")}</p>
        <p class="daily-meaning">${escapeHTML(item.meaning || "")}</p>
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
    const map = new Map(words.map(w => [getWordKey(w), w]));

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
      const saved = JSON.parse(localStorage.getItem(SELECTION_KEY) || "null");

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

  async function loadWords() {
    try {
      const response = await fetch(WORDS_URL);
      if (!response.ok) throw new Error("單字庫讀取失敗");

      const builtIn = await response.json();
      const custom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");

      words = [...builtIn, ...custom];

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
