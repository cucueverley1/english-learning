const app = document.getElementById("app");
const nav = document.getElementById("mainNav");
const menuToggle = document.getElementById("menuToggle");

const pages = [
  "home", "daily", "quiz",
  "roots", "vocabulary", "progress"
];

async function loadPage(page) {
  if (!pages.includes(page)) page = "home";

  app.innerHTML = "<p>載入中...</p>";

  try {
    const base = new URL("../../", import.meta.url);

    const htmlUrl = new URL(`modules/${page}/${page}.html`, base);
    const cssUrl = new URL(`modules/${page}/${page}.css`, base);
    const jsUrl = new URL(`modules/${page}/${page}.js`, base);

    const response = await fetch(htmlUrl);
    if (!response.ok) throw new Error(`HTML HTTP ${response.status}`);

    app.innerHTML = await response.text();

    document.getElementById("module-style")?.remove();

    const style = document.createElement("link");
    style.id = "module-style";
    style.rel = "stylesheet";
    style.href = cssUrl.href;
    document.head.appendChild(style);

    const module = await import(jsUrl.href);
    if (typeof module.init === "function") {
      module.init(app);
    }

    nav.querySelectorAll("[data-page]").forEach(button => {
      button.classList.toggle("active", button.dataset.page === page);
    });

    history.replaceState(null, "", `#${page}`);
    nav.classList.remove("open");

  } catch (error) {
    console.error("模組載入失敗：", error);
    app.innerHTML = `<p>頁面載入失敗：${page}（${error.message}）</p>`;
  }
}

nav.addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (button) loadPage(button.dataset.page);
});

document.querySelector(".brand").addEventListener("click", event => {
  event.preventDefault();
  loadPage("home");
});

menuToggle.addEventListener("click", () => {
  nav.classList.toggle("open");
});

window.addEventListener("hashchange", () => {
  loadPage(location.hash.slice(1) || "home");
});

loadPage(location.hash.slice(1) || "home");
