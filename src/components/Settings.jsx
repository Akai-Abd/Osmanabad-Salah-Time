import { useEffect, useRef, useState } from "react";
import { version as APP_VERSION } from "../../version.json";
import { villages } from "../data/villages";
import { SHOW_CREDIT } from "../data/config";
import { getVillage, saveVillage, getTheme, saveTheme, applyTheme } from "../utils/settings";
import { saveHijriOverrides } from "../utils/hijri";
import { useLang } from "../utils/i18n";

function isNewerVersion(current, remote) {
  const parse = (v) => String(v || "").replace(/^[^\d]+/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const c = parse(current);
  const r = parse(remote);
  const len = Math.max(c.length, r.length);
  for (let i = 0; i < len; i++) {
    if ((r[i] || 0) > (c[i] || 0)) return true;
    if ((r[i] || 0) < (c[i] || 0)) return false;
  }
  return false;
}

function Settings() {
  const { lang, setLang, t } = useLang();
  const [villageId, setVillageId] = useState(getVillage() ? getVillage().id : "");
  const [theme, setTheme] = useState(getTheme());
  const [checking, setChecking] = useState(false);
  const [updateStatus, setUpdateStatus] = useState("");
  const nativeTimerRef = useRef(null);

  useEffect(() => {
    window.__onFlutterUpdateCheckDone = () => {
      clearTimeout(nativeTimerRef.current);
      setChecking(false);
    };
    return () => {
      clearTimeout(nativeTimerRef.current);
      delete window.__onFlutterUpdateCheckDone;
    };
  }, []);

  const village = villages.find((v) => v.id === villageId);

  function chooseVillage(id) { setVillageId(id); saveVillage(id); }
  function chooseTheme(x) { setTheme(x); saveTheme(x); applyTheme(x); }

  async function handleCheckUpdate() {
    setChecking(true);
    setUpdateStatus("");

    if (window.FlutterApp && typeof window.FlutterApp.postMessage === "function") {
      window.FlutterApp.postMessage("checkUpdate");
      clearTimeout(nativeTimerRef.current);
      nativeTimerRef.current = setTimeout(() => setChecking(false), 12000);
      return;
    }

    try {
      let swUpdate = false;
      if ("serviceWorker" in navigator) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update();
            swUpdate = Boolean(reg.installing || reg.waiting);
          }
        } catch {
          // Fall back to version.json check when SW update check fails.
        }
      }

      let remoteNewer = false;
      try {
        const res = await fetch(
          "https://raw.githubusercontent.com/Akai-Abd/Osmanabad-Salah-Time/main/version.json",
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.hijri_starts) saveHijriOverrides(data.hijri_starts);
        remoteNewer = isNewerVersion(APP_VERSION, data.version);
      } catch {
        if (!swUpdate) {
          setUpdateStatus(t("updateCheckFailed"));
          return;
        }
      }

      if (swUpdate) {
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        window.location.reload();
        return;
      }

      if (remoteNewer) {
        setUpdateStatus(t("updatePending"));
        return;
      }

      setUpdateStatus(t("upToDate", { v: APP_VERSION }));
    } catch {
      setUpdateStatus(t("updateCheckFailed"));
    } finally {
      setChecking(false);
    }
  }

  let villageNote = t("noVillage");
  if (village) {
    villageNote =
      village.offset === 0
        ? t("sameAsCity")
        : t(village.offset < 0 ? "earlier" : "later", { n: Math.abs(village.offset) });
  }

  const languages = [["en", "English"], ["hi", "हिन्दी"], ["ur", "اردو"]];

  return (
    <div>
      <div className="setting">
        <h3>{t("language")}</h3>
        <div className="seg">
          {languages.map(([code, label]) => (
            <button key={code} className={lang === code ? "on" : ""} onClick={() => setLang(code)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="setting">
        <h3>{t("yourVillage")}</h3>
        <select className="select" value={villageId} onChange={(e) => chooseVillage(e.target.value)}>
          <option value="">{t("selectVillage")}</option>
          {villages.map((v) => (
            <option key={v.id} value={v.id}>{v[lang] || v.name}</option>
          ))}
        </select>
        <p className="setting-note">{villageNote}</p>
      </div>

      <div className="setting">
        <h3>{t("theme")}</h3>
        <div className="theme-grid">
          {[
            { id: "light", color: "#547FA5", labelKey: "themeClassic" },
            { id: "emerald", color: "#1E7E55", labelKey: "themeEmerald" },
            { id: "amber", color: "#9E6C20", labelKey: "themeAmber" },
            { id: "dark", color: "#172636", labelKey: "themeDark" },
            { id: "emerald-dark", color: "#142920", labelKey: "themeEmeraldDark" },
            { id: "amber-dark", color: "#261F14", labelKey: "themeAmberDark" },
            { id: "maroon-dark", color: "#261419", labelKey: "themeMaroonDark" },
          ].map(({ id, color, labelKey }) => (
            <button
              key={id}
              className={`theme-btn ${theme === id ? "active" : ""}`}
              onClick={() => chooseTheme(id)}
            >
              <span className="theme-dot" style={{ backgroundColor: color }} />
              <span>{t(labelKey)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="setting">
        <h3>{t("appUpdate")}</h3>
        <div className="update-row">
          <div>
            <span className="update-label">{t("appVersion")}</span>
            <span className="update-badge">v{APP_VERSION}</span>
          </div>
          <button
            type="button"
            className="update-btn"
            onClick={handleCheckUpdate}
            disabled={checking}
          >
            {checking ? t("checkingUpdate") : t("checkForUpdates")}
          </button>
        </div>
        {updateStatus && <p className="setting-note">{updateStatus}</p>}
      </div>

      <div className="setting">
        <h3>{t("about")}</h3>
        <p className="setting-note">{t("districtOnly")}</p>
        {SHOW_CREDIT && <p className="setting-note">{t("credit")}</p>}
        <p className="setting-note">{t("installNote")}</p>
      </div>

      <p className="setting-note">{t("savedNote")}</p>
    </div>
  );
}

export default Settings;