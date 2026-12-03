import { villages } from "../data/villages.js";

const mem = new Map();

function read(key, fallback) {
    try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : v;
    } catch {
        return mem.has(key) ? mem.get(key) : fallback;
    }
}
function write(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        mem.set(key, value);
    }
}

let cachedVillageId = undefined;
let cachedVillage = null;

export function getVillage() {
    const id = read("village", "");
    if (id !== cachedVillageId) {
        cachedVillageId = id;
        cachedVillage = villages.find((v) => v.id === id) || null;
    }
    return cachedVillage;
}
export function getVillageOffset() {
    const v = getVillage();
    return v ? v.offset : 0;
}
export function saveVillage(id) {
    cachedVillageId = id;
    cachedVillage = villages.find((v) => v.id === id) || null;
    write("village", id);
}

const THEME_COLORS = {
    light: "#547FA5",
    emerald: "#1E7E55",
    amber: "#9E6C20",
    dark: "#0F1B27",
    "emerald-dark": "#0C1A14",
    "amber-dark": "#1A150D",
    "maroon-dark": "#1A0D11",
};

export function notifyFlutterPrefs(theme = getTheme(), lang = getLang()) {
    if (typeof window !== "undefined" && window.FlutterApp && typeof window.FlutterApp.postMessage === "function") {
        window.FlutterApp.postMessage(JSON.stringify({
            type: "prefs",
            themeColor: THEME_COLORS[theme] || "#547FA5",
            isDark: theme.includes("dark"),
            lang: lang || "en",
        }));
    }
}

export function getTheme() { return read("theme", "light"); }
export function saveTheme(theme) { write("theme", theme); }
export function applyTheme(theme) {
    if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-theme", theme);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            meta.setAttribute("content", THEME_COLORS[theme] || "#547FA5");
        }
        notifyFlutterPrefs(theme, getLang());
    }
}

export function getLang() { return read("lang", ""); }
export function saveLang(l) { write("lang", l); }