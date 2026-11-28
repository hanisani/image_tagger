import { analyzeImage } from "./analyzeImage.js";
import { generateTags, normalizeLanguage } from "./generateTags.js";
import { ui } from "./i18n.js";

const STORAGE_KEY = "image-tagger-language";

const eyebrow = document.querySelector("#eyebrow");
const title = document.querySelector("#title");
const lede = document.querySelector("#lede");
const languageLabel = document.querySelector("#language-label");
const languageButtons = [...document.querySelectorAll("[data-language]")];
const drop = document.querySelector("#drop");
const dropTitle = document.querySelector("#drop-title");
const browseLabel = document.querySelector("#browse-label");
const sampleButton = document.querySelector("#sample");
const fileInput = document.querySelector("#file");
const preview = document.querySelector("#preview");
const status = document.querySelector("#status");
const tagsHeading = document.querySelector("#tags-heading");
const tags = document.querySelector("#tags");
const placeholder = document.querySelector("#placeholder");
const hint = document.querySelector("#hint");

const state = {
  language: readLanguage(),
  analysis: null,
  busy: false,
};

function readLanguage() {
  try {
    return normalizeLanguage(localStorage.getItem(STORAGE_KEY) || "en");
  } catch {
    return "en";
  }
}

function copy() {
  return ui[state.language];
}

function renderChrome() {
  const text = copy();
  document.documentElement.lang = state.language;
  document.title = text.title;
  eyebrow.textContent = text.eyebrow;
  title.textContent = text.title;
  lede.textContent = text.lede;
  languageLabel.textContent = text.languageLabel;
  dropTitle.textContent = text.drop;
  browseLabel.textContent = text.browse;
  sampleButton.textContent = text.sample;
  tagsHeading.textContent = text.tagsHeading;
  hint.textContent = text.hint;
  for (const button of languageButtons) {
    const code = button.dataset.language;
    button.setAttribute("aria-checked", String(code === state.language));
    button.textContent = code === "en" ? "English" : code === "fr" ? "Français" : "Español";
  }
  renderTags();
}

function renderTags() {
  const text = copy();
  tags.replaceChildren();
  if (!state.analysis) {
    placeholder.hidden = false;
    placeholder.textContent = status.classList.contains("is-error") ? "" : text.empty;
    return;
  }
  const list = generateTags(state.analysis, state.language);
  if (!list.length) {
    placeholder.hidden = false;
    placeholder.textContent = text.noTags;
    return;
  }
  placeholder.hidden = true;
  for (const tag of list) {
    const item = document.createElement("li");
    item.textContent = tag;
    tags.append(item);
  }
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

async function useImage(src) {
  if (state.busy) return;
  state.busy = true;
  state.analysis = null;
  renderTags();
  setStatus(copy().loadingModel);
  preview.hidden = false;
  drop.classList.add("has-image");
  preview.src = src;

  try {
    await preview.decode();
    setStatus(copy().working);
    state.analysis = await analyzeImage(preview);
    setStatus("");
    renderTags();
  } catch (error) {
    state.analysis = null;
    const message = String(error?.message ?? "");
    const modelFailed = /fetch|network|failed|import/i.test(message);
    setStatus(modelFailed ? copy().modelError : copy().error, true);
    placeholder.hidden = false;
    placeholder.textContent = "";
    renderTags();
  } finally {
    state.busy = false;
  }
}

function useFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setStatus(copy().error, true);
    return;
  }
  const url = URL.createObjectURL(file);
  preview.addEventListener(
    "load",
    () => {
      URL.revokeObjectURL(url);
    },
    { once: true },
  );
  useImage(url);
}

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.language = normalizeLanguage(button.dataset.language);
    localStorage.setItem(STORAGE_KEY, state.language);
    renderChrome();
  });
});

fileInput.addEventListener("change", () => {
  const [file] = fileInput.files ?? [];
  useFile(file);
  fileInput.value = "";
});

sampleButton.addEventListener("click", () => {
  useImage("assets/sample.jpg");
});

drop.addEventListener("dragover", (event) => {
  event.preventDefault();
  drop.classList.add("is-dragover");
});

drop.addEventListener("dragleave", () => {
  drop.classList.remove("is-dragover");
});

drop.addEventListener("drop", (event) => {
  event.preventDefault();
  drop.classList.remove("is-dragover");
  const [file] = event.dataTransfer?.files ?? [];
  useFile(file);
});

renderChrome();
