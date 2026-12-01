import { useState } from "react";
import {
  defaultPrefs,
  lgTv,
  makeLgPass,
  pictureModes,
  platforms,
  type PlatformId,
  type Prefs,
  type View,
} from "./data";

const BACKUP_KEY = "unc-backup";

export function Desk({
  prefs,
  setPrefs,
  toast,
  showOnTv,
}: {
  prefs: Prefs;
  setPrefs: (next: Prefs | ((prev: Prefs) => Prefs)) => void;
  toast: (line: string) => void;
  showOnTv: (view: View) => void;
}) {
  const [linked, setLinked] = useState(false);
  const [log, setLog] = useState<string[]>(["Ноутбук ещё не видит телевизор."]);

  function note(line: string) {
    setLog((prev) => [line, ...prev].slice(0, 5));
    toast(line);
  }

  function guard() {
    if (linked) return true;
    note("Сначала найдите телевизор в сети");
    return false;
  }

  function connect() {
    if (linked) {
      setLinked(false);
      note("Связь с UNC закрыта");
      return;
    }
    setLinked(true);
    note(`На сети ${prefs.wifi} найден проектор UNC`);
  }

  function hideAds() {
    if (!guard()) return;
    setPrefs((prev) => ({ ...prev, hidden: [...new Set([...prev.hidden, "ads", "promo"])] }));
    note("Реклама и акции сняты с экрана");
    showOnTv({ id: "home" });
  }

  function saveCopy() {
    if (!guard()) return;
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ ...prefs, savedAt: new Date().toISOString() }));
    note("Копия экрана лежит на ноутбуке");
  }

  function restoreCopy() {
    if (!guard()) return;
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) {
      note("Сохранённой копии ещё нет");
      return;
    }
    try {
      const saved = JSON.parse(raw) as Prefs;
      setPrefs({
        ...defaultPrefs,
        ...saved,
        title: typeof saved.title === "string" && saved.title.trim() ? saved.title : defaultPrefs.title,
        hidden: Array.isArray(saved.hidden) ? saved.hidden : defaultPrefs.hidden,
        installed: Array.isArray(saved.installed) ? saved.installed.filter((id) => typeof id === "string") : [],
      });
      note("Экран возвращён к копии");
      showOnTv({ id: "home" });
    } catch {
      note("Копия повреждена");
    }
  }

  function setPlatform(id: PlatformId) {
    if (!guard()) return;
    setPrefs((prev) => ({ ...prev, platform: id }));
    const name = platforms.find((item) => item.id === id)?.name ?? id;
    note(`Система: ${name}`);
  }

  function allowSources() {
    if (!guard()) return;
    setPrefs((prev) => ({ ...prev, unknownSources: true }));
    note("Неизвестные источники включены для Downloader");
  }

  function installApk(id: string, name: string) {
    if (!guard()) return;
    if (!prefs.unknownSources) {
      note("Сначала разрешите неизвестные источники");
      return;
    }
    if (prefs.installed.includes(id)) {
      note(`${name} уже стоит`);
      showOnTv({ id: "apps" });
      return;
    }
    setPrefs((prev) => ({ ...prev, installed: [...prev.installed, id] }));
    note(`${name} установлен, ярлык на телевизоре`);
    showOnTv({ id: "apps" });
  }

  function enableDev() {
    if (!guard()) return;
    setPrefs((prev) => ({ ...prev, platform: "lg", lgDev: true, lgHours: prev.lgHours || 50 }));
    note("Dev Mode включён, телевизор перезагрузится");
    showOnTv({ id: "lgdev" });
  }

  function enableKey() {
    if (!guard()) return;
    if (!prefs.lgDev) {
      note("Сначала включите Dev Mode");
      return;
    }
    const pass = prefs.lgPass || makeLgPass();
    setPrefs((prev) => ({ ...prev, lgKey: true, lgPass: pass }));
    note(`Key Server включён, пароль ${pass}`);
    showOnTv({ id: "lgdev" });
  }

  function installIpk() {
    if (!guard()) return;
    if (!prefs.lgDev || !prefs.lgKey) {
      note("Нужны Dev Mode и Key Server");
      showOnTv({ id: "lgdev" });
      return;
    }
    if (prefs.installed.includes("ipk")) {
      note("Пакет .ipk уже стоит");
      return;
    }
    setPrefs((prev) => ({ ...prev, installed: [...prev.installed, "ipk"] }));
    note(`ares-install на ${lgTv.ip} прошёл`);
    showOnTv({ id: "apps" });
  }

  const apk = prefs.platform === "android" || prefs.platform === "xiaomi" || prefs.platform === "fire";

  return (
    <aside className="desk">
      <p className="desk-kicker">Ноутбук мастера</p>
      <h2>Как это работает</h2>
      <p className="desk-lead">Слева действие, справа телевизор. Что нажали здесь, сразу видно на UNC.</p>

      <button type="button" className="desk-btn" onClick={connect}>
        <strong>{linked ? "Отключить UNC" : "Найти телевизор"}</strong>
        <small>{linked ? `${prefs.wifi} · на связи` : "Ищет проектор в домашней сети"}</small>
      </button>

      <p className="desk-label">Система на телевизоре</p>
      <div className="desk-pills">
        {platforms.map((item) => (
          <button type="button" key={item.id} className={prefs.platform === item.id ? "is-on" : ""} onClick={() => setPlatform(item.id)}>
            {item.name.split(" ")[0]}
          </button>
        ))}
      </div>

      <p className="desk-label">Сделать с экраном</p>
      <button type="button" className="desk-btn" onClick={hideAds}>
        <strong>Убрать рекламу</strong>
        <small>Ленты больше не висят поверх кино</small>
      </button>
      <button type="button" className="desk-btn" onClick={() => guard() && showOnTv({ id: "picture" })}>
        <strong>Картинка</strong>
        <small>Сейчас {pictureModes.find((mode) => mode.id === prefs.picture)?.name}. Меняется на телевизоре</small>
      </button>
      <button type="button" className="desk-btn" onClick={saveCopy}>
        <strong>Сохранить копию</strong>
        <small>Название, скрытые модули и программы</small>
      </button>
      <button type="button" className="desk-btn" onClick={restoreCopy}>
        <strong>Вернуть копию</strong>
        <small>Откат к последнему сохранению</small>
      </button>

      <p className="desk-label">Поставить программу</p>
      {apk && (
        <>
          <button type="button" className="desk-btn" onClick={allowSources}>
            <strong>Неизвестные источники</strong>
            <small>{prefs.unknownSources ? "Уже разрешено установщику" : prefs.platform === "xiaomi" ? "Флешка или приложение «Телевизор»" : "Один раз для Downloader"}</small>
          </button>
          <button type="button" className="desk-btn" onClick={() => installApk("smarttube", "SmartTube")}>
            <strong>SmartTube</strong>
            <small>{prefs.platform === "fire" ? "Через Downloader, код с ноутбука" : "APK, затем системный установщик"}</small>
          </button>
        </>
      )}
      {prefs.platform === "samsung" && (
        <button type="button" className="desk-btn" onClick={() => guard() && showOnTv({ id: "hdmi" })}>
          <strong>APK сюда не встанет</strong>
          <small>Tizen смотрит стороннее только с приставки по HDMI</small>
        </button>
      )}
      {prefs.platform === "lg" && (
        <>
          <button type="button" className="desk-btn" onClick={enableDev}>
            <strong>Dev Mode</strong>
            <small>{prefs.lgDev ? `Сессия ${prefs.lgHours} ч` : "Вход аккаунтом LG, потом перезагрузка"}</small>
          </button>
          <button type="button" className="desk-btn" onClick={enableKey}>
            <strong>Key Server</strong>
            <small>{prefs.lgKey ? `Пароль ${prefs.lgPass}` : `Порт ${lgTv.port}, пользователь ${lgTv.user}`}</small>
          </button>
          <button type="button" className="desk-btn" onClick={installIpk}>
            <strong>Поставить .ipk</strong>
            <small>{`ares-install --device ${lgTv.name}`}</small>
          </button>
        </>
      )}

      <p className="desk-label">Журнал</p>
      <ul className="desk-log">
        {log.map((line, index) => (
          <li key={`${index}-${line}`}>{line}</li>
        ))}
      </ul>
    </aside>
  );
}
