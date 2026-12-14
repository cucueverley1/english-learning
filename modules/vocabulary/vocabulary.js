const STORAGE_KEY = "english-learning-custom-vocabulary";

export async function init(container) {
  const $ = id => container.querySelector(`#${id}`);
  const form = $("vocabForm");
  const list = $("vocabList");
  let builtin = [];
  let custom = [];
  let editingId = null;

  try {
    const response = await fetch(new URL("../../data/vocabulary.json", import.meta.url));
    if (!response.ok) throw new Error("單字資料讀取失敗");
    builtin = await response.json();
  } catch (error) {
    list.textContent = error.message;
  }

  try {
    custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(custom)) custom = [];
  } catch {
    custom = [];
  }

  const saveCustom = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
  const allWords = () => [...builtin, ...custom];
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);

  function render() {
    const query = $("vocabSearch").value.trim().toLowerCase();
    const level = $("vocabLevel").value;
    const sortMode = $("vocabSort").value;

    const words = allWords().filter(word => {
      const matchesLevel = level === "all" ||
        (level === "custom" ? word.custom === true : word.level === level);
      const matchesQuery = !query ||
        [word.word, word.meaning, word.example].join(" ").toLowerCase().includes(query);
      return matchesLevel && matchesQuery;
    });

    const levelOrder = {
      elementary: 0,
      junior: 1,
      senior: 2
    };

    const coreWords = new Set(`
      a an the I you he she it we they me him her us them
      my your his her its our their this that these those
      who what where when why how which
      am is are was were be been being
      do does did have has had can could will would should
      may might must not no yes
      and but or so because if
      in on at to of for from with by about
      go come get make take give put
      know think say tell speak ask answer
      eat drink sleep feel find use need want like love
      live work play read write learn teach help try
      start stop open close bring buy pay call wait
      look watch see hear listen run walk sit stand
      good bad big small new old right wrong
      happy sad easy hard hot cold fast slow
      always usually sometimes never often again
      now then here there very also only
      time day week month year today tomorrow
    `.trim().toLowerCase().split(/\\s+/));

    const alphaCompare = (a, b) =>
      String(a.word).localeCompare(String(b.word), "en", {
        sensitivity: "base"
      });

    words.sort((a, b) => {
      const byLevel = (levelOrder[a.level] ?? 3) -
                      (levelOrder[b.level] ?? 3);

      if (sortMode === "alpha") return alphaCompare(a, b);
      if (sortMode === "reverse") return alphaCompare(b, a);

      if (sortMode === "core") {
        const aCore = coreWords.has(a.word.toLowerCase()) ? 0 : 1;
        const bCore = coreWords.has(b.word.toLowerCase()) ? 0 : 1;
        return aCore - bCore || byLevel || alphaCompare(a, b);
      }

      if (sortMode === "pos") {
        return String(a.pos || "").localeCompare(
          String(b.pos || ""), "en"
        ) || byLevel || alphaCompare(a, b);
      }

      return byLevel || alphaCompare(a, b);
    });

    $("vocabCount").textContent = `顯示 ${words.length} 個單字`;
    list.innerHTML = words.length ? words.map(word => `
      <article class="word-card">
        <div class="word-top">
          <div>
            <span class="word-name">${escapeHtml(word.word)}</span>
            <img class="word-image"
              src="${new URL("../../images/vocabulary/" + encodeURIComponent(String(word.word).toLowerCase().replace(/[^a-z0-9'-]+/g, "_")) + ".jpg", import.meta.url).href}"
              alt="${escapeHtml(word.word)}"
              loading="lazy"
              onerror="this.hidden=true">
            <span class="word-meta">${escapeHtml(word.ipa)}　${escapeHtml(word.pos)}</span>
            <div class="word-meaning">${escapeHtml(word.meaning)}</div>
            ${word.example ? `<div class="word-example">${escapeHtml(word.example)}</div>` : ""}
            ${word.translation ? `<div class="word-translation">${escapeHtml(word.translation)}</div>` : ""}
          </div>
          ${word.custom ? `<div class="word-actions">
            <button type="button" data-edit="${escapeHtml(word.id)}">修改</button>
            <button type="button" data-delete="${escapeHtml(word.id)}">刪除</button>
          </div>` : ""}
        </div>
      </article>
    `).join("") : `<div class="vocab-empty">找不到符合的單字</div>`;
  }

  function resetForm() {
    editingId = null;
    form.reset();
    $("formTitle").textContent = "新增自己的單字";
    $("saveWord").textContent = "新增單字";
    $("cancelEdit").hidden = true;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    data.word = data.word.trim().toLowerCase();
    data.meaning = data.meaning.trim();

    if (!data.word || !data.meaning) return;

    const duplicate = allWords().find(word =>
      word.word.toLowerCase() === data.word && word.id !== editingId
    );
    if (duplicate) {
      alert("這個單字已經存在，請直接搜尋或修改原有資料。");
      return;
    }

    if (editingId) {
      custom = custom.map(word => word.id === editingId
        ? {...word, ...data} : word);
    } else {
      custom.push({
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
        ...data,
        custom: true
      });
    }

    saveCustom();
    resetForm();
    render();
  });

  $("cancelEdit").addEventListener("click", resetForm);
  $("vocabSearch").addEventListener("input", render);
  $("vocabLevel").addEventListener("change", render);
  $("vocabSort").addEventListener("change", render);

  list.addEventListener("click", event => {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {
      const word = custom.find(item => item.id === editButton.dataset.edit);
      if (!word) return;
      editingId = word.id;
      for (const [key, value] of Object.entries(word)) {
        if (form.elements[key]) form.elements[key].value = value;
      }
      $("formTitle").textContent = `修改：${word.word}`;
      $("saveWord").textContent = "儲存修改";
      $("cancelEdit").hidden = false;
      form.scrollIntoView({behavior:"smooth", block:"start"});
    }

    if (deleteButton) {
      const word = custom.find(item => item.id === deleteButton.dataset.delete);
      if (!word || !confirm(`確定刪除 ${word.word}？`)) return;
      custom = custom.filter(item => item.id !== word.id);
      saveCustom();
      render();
    }
  });

  $("exportWords").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(custom, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-english-words.json";
    link.click();
    URL.revokeObjectURL(url);
  });

  $("importWords").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!Array.isArray(imported)) throw new Error("JSON 格式必須是單字陣列");
      const existing = new Set(allWords().map(word => word.word.toLowerCase()));
      const additions = imported.filter(word =>
        word && typeof word.word === "string" &&
        typeof word.meaning === "string" &&
        !existing.has(word.word.toLowerCase())
      ).map((word, index) => ({
        id:`custom-import-${Date.now()}-${index}`,
        word:word.word.toLowerCase(),
        ipa:word.ipa || "",
        pos:word.pos || "",
        meaning:word.meaning,
        example:word.example || "",
        translation:word.translation || "",
        level:word.level || "elementary",
        custom:true
      }));
      custom.push(...additions);
      saveCustom();
      render();
      alert(`匯入完成：新增 ${additions.length} 個單字。`);
    } catch (error) {
      alert(`匯入失敗：${error.message}`);
    }
    event.target.value = "";
  });

  render();
}
