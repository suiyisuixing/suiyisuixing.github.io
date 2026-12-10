const root = document.documentElement;
const languageButton = document.querySelector("#language");
const themeButton = document.querySelector("#theme");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const translatedText = [...document.querySelectorAll("[data-zh]")].map((node) => [
  node, node.innerHTML, node.dataset.zh,
]);
const translatedLabels = [...document.querySelectorAll("[data-aria-zh]")].map((node) => [
  node, node.getAttribute("aria-label"), node.dataset.ariaZh,
]);
let chinese = root.lang === "zh-CN";

function remember(name, value) {
  try { localStorage.setItem(name, value); } catch { /* Preferences still apply for this page. */ }
}

function svgElement(tag, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function renderDiagrams() {
  for (const diagram of document.querySelectorAll(".diagram")) {
    const nodes = (chinese ? diagram.dataset.nodesZh : diagram.dataset.nodes).split("|");
    const svg = svgElement("svg", {
      viewBox: "0 0 720 58",
      role: "img",
      "aria-label": (chinese ? "架构示意：" : "Architecture schematic: ") + nodes.join(" → "),
    });
    nodes.forEach((label, index) => {
      const x = index * 184 + 1;
      svg.append(svgElement("rect", { x, y: 8, width: 166, height: 40, rx: 3 }));
      if (index < nodes.length - 1) {
        svg.append(svgElement("path", {
          class: "link",
          d: `M${x + 166} 28h17m-4-3 4 3-4 3`,
        }));
      }
      const text = svgElement("text", { x: x + 83, y: 32, "text-anchor": "middle" });
      text.textContent = label;
      svg.append(text);
    });
    diagram.replaceChildren(svg);
  }
}

function updateThemeLabel() {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : systemTheme.matches;
  root.classList.toggle("theme-dark", dark);
  themeButton.setAttribute("aria-label", chinese
    ? (dark ? "切换浅色主题" : "切换深色主题")
    : (dark ? "Use light theme" : "Use dark theme"));
}

function showLanguage() {
  root.lang = chinese ? "zh-CN" : "en";
  for (const [node, en, zh] of translatedText) {
    if (chinese) node.textContent = zh;
    else node.innerHTML = en;
  }
  for (const [node, en, zh] of translatedLabels) node.setAttribute("aria-label", chinese ? zh : en);
  languageButton.textContent = chinese ? "EN" : "中文";
  languageButton.setAttribute("aria-label", chinese ? "切换英文" : "Switch to Chinese");
  document.title = chinese ? "魏宇 · 工程作品" : "Yu Wei — Engineering work";
  updateThemeLabel();
  renderDiagrams();
}

languageButton.addEventListener("click", () => {
  chinese = !chinese;
  remember("language", chinese ? "zh" : "en");
  showLanguage();
});
themeButton.addEventListener("click", () => {
  const theme = root.classList.contains("theme-dark") ? "light" : "dark";
  root.dataset.theme = theme;
  remember("color-theme", theme);
  updateThemeLabel();
});
systemTheme.addEventListener("change", updateThemeLabel);
languageButton.hidden = false;
themeButton.hidden = false;
showLanguage();
