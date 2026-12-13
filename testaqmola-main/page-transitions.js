(() => {
  document.body.classList.add("is-entering");
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    document.body.classList.remove("is-entering");
    document.body.classList.add("is-entered");
  }));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;
    let destination;
    try { destination = new URL(link.href, window.location.href); } catch { return; }
    if (destination.origin !== window.location.origin || !["http:", "https:"].includes(destination.protocol)) return;
    if (destination.pathname === window.location.pathname && destination.search === window.location.search && destination.hash) return;
    event.preventDefault();
    document.documentElement.classList.add("is-leaving");
    window.setTimeout(() => window.location.assign(destination.href), reduceMotion ? 0 : 145);
  });
  window.addEventListener("pageshow", () => document.documentElement.classList.remove("is-leaving"));
})();
