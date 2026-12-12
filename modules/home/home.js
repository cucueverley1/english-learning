export function init(container) {
  container.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelector(
        `[data-page="${button.dataset.go}"]`
      )?.click();
    });
  });
}
