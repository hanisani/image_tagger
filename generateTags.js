import { labels } from "./labels.js";

const SUPPORTED = new Set(["en", "fr", "es"]);

const LANGUAGE_ALIASES = {
  en: "en",
  english: "en",
  fr: "fr",
  french: "fr",
  français: "fr",
  francais: "fr",
  es: "es",
  spanish: "es",
  español: "es",
  espanol: "es",
};

const COLOR_TAGS = {
  black: { en: "black", fr: "noir", es: "negro" },
  white: { en: "white", fr: "blanc", es: "blanco" },
  gray: { en: "gray", fr: "gris", es: "gris" },
  red: { en: "red", fr: "rouge", es: "rojo" },
  orange: { en: "orange", fr: "orange", es: "naranja" },
  yellow: { en: "yellow", fr: "jaune", es: "amarillo" },
  green: { en: "green", fr: "vert", es: "verde" },
  teal: { en: "teal", fr: "sarcelle", es: "verde azulado" },
  blue: { en: "blue", fr: "bleu", es: "azul" },
  purple: { en: "purple", fr: "violet", es: "morado" },
  pink: { en: "pink", fr: "rose", es: "rosa" },
  brown: { en: "brown", fr: "marron", es: "marrón" },
};

export function normalizeLanguage(language) {
  const code = LANGUAGE_ALIASES[String(language ?? "").trim().toLowerCase()];
  if (!SUPPORTED.has(code)) {
    throw new Error("Unsupported language. Use English, French, or Spanish.");
  }
  return code;
}

export function cleanLabel(className) {
  return String(className ?? "")
    .split(",")[0]
    .replaceAll("_", " ")
    .trim();
}

function translateLabel(label, language) {
  if (language === "en") return label.toLocaleLowerCase("en");
  const entry = labels[label];
  if (!entry) return label.toLocaleLowerCase(language === "fr" ? "fr" : "es");
  return language === "fr" ? entry[0] : entry[1];
}

function translateColor(color, language) {
  const entry = COLOR_TAGS[String(color).toLowerCase()];
  if (!entry) return String(color).toLocaleLowerCase(language);
  return entry[language];
}

/**
 * Turn an image analysis into a short tag list in the user's language.
 * English, French, and Spanish are supported.
 *
 * @param {{ predictions?: Array<{label?: string, className?: string, score?: number, probability?: number}>, colors?: string[] }} analysis
 * @param {"en"|"fr"|"es"|string} language
 * @returns {string[]}
 */
export function generateTags(analysis, language) {
  const lang = normalizeLanguage(language);
  const predictions = Array.isArray(analysis?.predictions) ? analysis.predictions : [];
  const colors = Array.isArray(analysis?.colors) ? analysis.colors : [];

  const ranked = predictions
    .map((prediction) => ({
      label: cleanLabel(prediction.label ?? prediction.className),
      score: Number(prediction.score ?? prediction.probability ?? 0),
    }))
    .filter((prediction) => prediction.label)
    .sort((a, b) => b.score - a.score);

  const strong = ranked.filter((prediction) => prediction.score >= 0.05).slice(0, 6);
  const chosen = strong.length > 0 ? strong : ranked.slice(0, 3);

  const tags = [];
  const seen = new Set();
  const push = (tag) => {
    const value = String(tag ?? "").trim();
    const key = value.toLocaleLowerCase(lang);
    if (!value || seen.has(key)) return;
    seen.add(key);
    tags.push(value);
  };

  for (const prediction of chosen) push(translateLabel(prediction.label, lang));
  for (const color of colors.slice(0, 1)) push(translateColor(color, lang));
  return tags;
}
