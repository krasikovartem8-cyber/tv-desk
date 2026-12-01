import { useEffect, useRef, useState, type ReactNode } from "react";
import lake from "@/assets/lake.jpg";
import { Desk } from "./Desk";
import {
  bloatCopy,
  defaultPrefs,
  films,
  lgTv,
  makeLgPass,
  networks,
  pictureFilter,
  pictureModes,
  platforms,
  sideApps,
  soundModes,
  storeRows,
  moveGrid,
  moveHome,
  moveList,
  pages,
  shots,
  tracks,
  videos,
  type PlatformId,
  type Prefs,
  type SleepTimer,
  type View,
} from "./data";
import { AppsIcon, BackIcon, GearIcon, HdmiMark, PlayIcon, UsbMark, WifiIcon, YouTubeMark } from "./icons";

const PREFS_KEY = "unc-home";
const BACKUP_KEY = "unc-backup";

const shelfApps = [
  { id: "kino", name: "Кинопоиск", mark: "K" },
  { id: "youtube", name: "YouTube", mark: "Y" },
  { id: "hdmi", name: "HDMI", mark: "H" },
  { id: "usb", name: "USB", mark: "U" },
  { id: "ivi", name: "Иви", mark: "И" },
  { id: "music", name: "Музыка", mark: "М" },
  { id: "gallery", name: "Галерея", mark: "Г" },
  { id: "browser", name: "Браузер", mark: "Б" },
  { id: "weather", name: "Погода", mark: "П" },
  { id: "files", name: "Файлы", mark: "Ф" },
] as const;

function sliderKey(view: string, focus: number) {
  if (view === "picture" && focus === 2) return "brightness" as const;
  if (view === "picture" && focus === 3) return "contrast" as const;
  if (view === "sound" && focus === 2) return "volume" as const;
  return null;
}

function stepValue(value: number) {
  return value >= 100 ? 0 : Math.min(100, value + 5);
}

function clampNum(value: unknown, fallback: number) {
  return typeof value === "number" && value >= 0 && value <= 100 ? value : fallback;
}

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    const title = typeof parsed.title === "string" ? parsed.title.trim().slice(0, 32) : "";
    const hidden = Array.isArray(parsed.hidden) ? parsed.hidden.filter((id) => typeof id === "string") : defaultPrefs.hidden;
    const installed = Array.isArray(parsed.installed) ? parsed.installed.filter((id) => typeof id === "string") : [];
    const platform = platforms.some((item) => item.id === parsed.platform) ? (parsed.platform as PlatformId) : defaultPrefs.platform;
    const sleep = parsed.sleep === "15" || parsed.sleep === "30" || parsed.sleep === "60" || parsed.sleep === "off" ? parsed.sleep : defaultPrefs.sleep;
    return {
      ...defaultPrefs,
      ...parsed,
      title: title || defaultPrefs.title,
      hidden,
      installed,
      platform,
      sleep,
      picture: pictureModes.some((mode) => mode.id === parsed.picture) ? parsed.picture ?? defaultPrefs.picture : defaultPrefs.picture,
      sound: soundModes.some((mode) => mode.id === parsed.sound) ? parsed.sound ?? defaultPrefs.sound : defaultPrefs.sound,
      wifi: typeof parsed.wifi === "string" && parsed.wifi.trim() ? parsed.wifi : defaultPrefs.wifi,
      brightness: clampNum(parsed.brightness, defaultPrefs.brightness),
      contrast: clampNum(parsed.contrast, defaultPrefs.contrast),
      volume: clampNum(parsed.volume, defaultPrefs.volume),
      unknownSources: Boolean(parsed.unknownSources),
      lgDev: Boolean(parsed.lgDev),
      lgKey: Boolean(parsed.lgDev) && Boolean(parsed.lgKey),
      lgHours: typeof parsed.lgHours === "number" && parsed.lgHours > 0 ? parsed.lgHours : 0,
      lgPass: typeof parsed.lgPass === "string" && parsed.lgPass.length === 6 ? parsed.lgPass : "",
    };
  } catch {
    return defaultPrefs;
  }
}

export function Launcher() {
  const [stack, setStack] = useState<View[]>([{ id: "home" }]);
  const [focus, setFocus] = useState(0);
  const [cols, setCols] = useState(4);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(6);
  const [pane, setPane] = useState<"tv" | "desk">("tv");
  const view = stack[stack.length - 1] ?? { id: "home" };
  const refs = useRef({ focus, stack, cols, editing, view });
  refs.current = { focus, stack, cols, editing, view };

  useEffect(() => {
    setPrefs(loadPrefs());
    setReady(true);
    const mq = window.matchMedia("(max-width: 820px)");
    const apply = () => setCols(mq.matches ? 2 : 4);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs, ready]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (view.id !== "watch" || paused) return;
    const id = window.setInterval(() => {
      setProgress((value) => (value >= 100 ? 6 : value + 0.35));
    }, 180);
    return () => window.clearInterval(id);
  }, [view, paused]);

  function push(next: View) {
    setNote(null);
    setPaused(false);
    setProgress(6);
    setEditing(false);
    setStack((current) => [...current, next]);
    setFocus(0);
  }

  function showOnTv(next: View) {
    setNote(null);
    setEditing(false);
    setPaused(false);
    setStack(next.id === "home" ? [{ id: "home" }] : [{ id: "home" }, next]);
    setFocus(0);
    setPane("tv");
  }

  function back() {
    setNote(null);
    setEditing(false);
    setPaused(false);
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
    setFocus(0);
  }

  function openApp(id: string) {
    if (id === "ads" || id === "promo") {
      push({ id: "bloat", app: id });
      return;
    }
    if (sideApps.some((app) => app.id === id)) {
      push({ id: "tool", app: id });
      return;
    }
    const known: Record<string, View> = {
      kino: { id: "kino" },
      youtube: { id: "youtube" },
      hdmi: { id: "hdmi" },
      usb: { id: "usb" },
      ivi: { id: "ivi" },
      music: { id: "music" },
      gallery: { id: "gallery" },
      browser: { id: "browser" },
      weather: { id: "weather" },
      files: { id: "files" },
      apps: { id: "apps" },
      settings: { id: "settings" },
    };
    const next = known[id];
    if (next) push(next);
  }

  function countFor(current: View) {
    if (current.id === "home") return 6;
    if (current.id === "apps") {
      return 1 + shelfApps.length + (["ads", "promo"] as const).filter((id) => !prefs.hidden.includes(id)).length + prefs.installed.length;
    }
    if (current.id === "settings") return 8;
    if (current.id === "picture") return 4;
    if (current.id === "sound") return 3;
    if (current.id === "network") return 1 + networks.length;
    if (current.id === "system") return 2;
    if (current.id === "screen") return 6;
    if (current.id === "store") return 1 + storeRows(prefs.platform).length;
    if (current.id === "lgdev") return 4;
    if (current.id === "tool") return 2;
    if (current.id === "kino" || current.id === "ivi") return 1 + films.length;
    if (current.id === "youtube") return 1 + videos.length;
    if (current.id === "hdmi") return 4;
    if (current.id === "usb") return 5;
    if (current.id === "music") return 1 + tracks.length;
    if (current.id === "gallery") return 1 + shots.length;
    if (current.id === "browser") return 1 + pages.length;
    if (current.id === "files") return 4;
    if (current.id === "film" || current.id === "watch" || current.id === "bloat") return 2;
    return 1;
  }

  function activate(index: number) {
    const current = refs.current.view;
    if (current.id !== "home" && index === 0) {
      back();
      return;
    }
    if (current.id === "home") {
      openApp(["kino", "youtube", "hdmi", "usb", "apps", "settings"][index] ?? "kino");
      return;
    }
    if (current.id === "settings") {
      const pages = ["picture", "sound", "network", "system", "screen", "store", "lgdev"] as const;
      const id = pages[index - 1];
      if (id) push({ id });
      return;
    }
    if (current.id === "picture") {
      if (index === 1) {
        const order = pictureModes.map((mode) => mode.id);
        const at = order.indexOf(prefs.picture);
        const mode = pictureModes[(at + 1) % pictureModes.length] ?? pictureModes[0];
        setPrefs((prev) => ({ ...prev, picture: mode.id, brightness: mode.brightness, contrast: mode.contrast }));
      }
      if (index === 2) setPrefs((prev) => ({ ...prev, brightness: stepValue(prev.brightness) }));
      if (index === 3) setPrefs((prev) => ({ ...prev, contrast: stepValue(prev.contrast) }));
      return;
    }
    if (current.id === "sound") {
      if (index === 1) {
        const order = soundModes.map((mode) => mode.id);
        const at = order.indexOf(prefs.sound);
        const mode = soundModes[(at + 1) % soundModes.length] ?? soundModes[0];
        setPrefs((prev) => ({ ...prev, sound: mode.id }));
      }
      if (index === 2) setPrefs((prev) => ({ ...prev, volume: stepValue(prev.volume) }));
      return;
    }
    if (current.id === "network") {
      const net = networks[index - 1];
      if (net) {
        setPrefs((prev) => ({ ...prev, wifi: net.id }));
        setToast(net.id === "Провод" ? "Кабель подключён" : `Сеть ${net.id}`);
      }
      return;
    }
    if (current.id === "system") {
      const order: SleepTimer[] = ["off", "15", "30", "60"];
      setPrefs((prev) => {
        const at = order.indexOf(prev.sleep);
        return { ...prev, sleep: order[(at + 1) % order.length] ?? "off" };
      });
      return;
    }
    if (current.id === "screen") {
      if (index === 0) back();
      if (index === 1) setEditing(true);
      if (index === 2 || index === 3) {
        const id = index === 2 ? "ads" : "promo";
        setPrefs((prev) => {
          const hidden = prev.hidden.includes(id) ? prev.hidden.filter((item) => item !== id) : [...prev.hidden, id];
          return { ...prev, hidden };
        });
      }
      if (index === 4) {
        localStorage.setItem(BACKUP_KEY, JSON.stringify({ ...prefs, savedAt: new Date().toISOString() }));
        setToast("Состояние экрана сохранено");
      }
      if (index === 5) {
        const raw = localStorage.getItem(BACKUP_KEY);
        if (!raw) {
          setToast("Сохранённой копии ещё нет");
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
          setToast("Экран возвращён к копии");
        } catch {
          setToast("Копия повреждена");
        }
      }
      return;
    }
    if (current.id === "store") {
      const row = storeRows(prefs.platform)[index - 1];
      if (!row) return;
      if (row.kind === "platform") {
        setPrefs((prev) => ({ ...prev, platform: row.id as PlatformId }));
        return;
      }
      if (row.kind === "sources") {
        setPrefs((prev) => ({ ...prev, unknownSources: !prev.unknownSources }));
        return;
      }
      if (row.kind === "box") {
        push({ id: "hdmi" });
        return;
      }
      if (row.kind === "lgdev") {
        setPrefs((prev) => ({ ...prev, platform: "lg" }));
        push({ id: "lgdev" });
        return;
      }
      if (prefs.platform === "lg") {
        if (!prefs.lgDev) {
          setToast("Сначала включите Developer Mode");
          return;
        }
        if (!prefs.lgKey) {
          setToast("Включите Key Server, иначе ноутбук не заберёт ключ");
          return;
        }
      } else if (!prefs.unknownSources) {
        setToast("Сначала разрешите неизвестные источники");
        return;
      }
      if (prefs.installed.includes(row.id)) {
        setToast("Уже установлено");
        return;
      }
      setPrefs((prev) => ({ ...prev, installed: [...prev.installed, row.id] }));
      setToast(`${row.name} установлено`);
      return;
    }
    if (current.id === "lgdev") {
      if (index === 1) {
        setPrefs((prev) => {
          if (prev.lgDev) {
            return { ...prev, platform: "lg", lgDev: false, lgKey: false, lgHours: 0, lgPass: "", installed: prev.installed.filter((id) => id !== "ipk") };
          }
          return { ...prev, platform: "lg", lgDev: true, lgHours: 50 };
        });
        setToast(prefs.lgDev ? "Сессия закрыта, пакет .ipk снят" : "Телевизор перезагрузится. Wi‑Fi может спросить пароль снова");
        return;
      }
      if (index === 2) {
        if (!prefs.lgDev) {
          setToast("Сначала включите Dev Mode");
          return;
        }
        setPrefs((prev) => ({ ...prev, lgKey: !prev.lgKey, lgPass: prev.lgPass || makeLgPass() }));
        return;
      }
      if (!prefs.lgDev) {
        setToast("Сначала включите Dev Mode");
        return;
      }
      if (prefs.lgHours >= 999) {
        setToast("Сессия уже продлена");
        return;
      }
      setPrefs((prev) => ({ ...prev, lgHours: 999 }));
      setToast("Сессия продлена до 999 часов");
      return;
    }
    if (current.id === "tool") {
      setPrefs((prev) => ({ ...prev, installed: prev.installed.filter((id) => id !== current.app) }));
      setToast("Программа удалена");
      back();
      return;
    }
    if (current.id === "film") {
      const film = films.find((item) => item.id === current.filmId);
      if (film) push({ id: "watch", title: film.title, kicker: film.meta, minutes: film.minutes });
      return;
    }
    if (current.id === "watch") {
      setPaused((value) => !value);
      return;
    }
    if (current.id === "bloat") {
      setPrefs((prev) => ({ ...prev, hidden: prev.hidden.includes(current.app) ? prev.hidden : [...prev.hidden, current.app] }));
      setToast("Модуль скрыт");
      back();
      return;
    }
    if (current.id === "apps") {
      const visibleBloat = (["ads", "promo"] as const).filter((id) => !prefs.hidden.includes(id));
      const id = [...shelfApps.map((app) => app.id), ...visibleBloat, ...prefs.installed][index - 1];
      if (id) openApp(id);
      return;
    }
    if (current.id === "kino" || current.id === "ivi") {
      const film = films[index - 1];
      if (film) push({ id: "film", filmId: film.id, from: current.id });
      return;
    }
    if (current.id === "youtube") {
      const video = videos[index - 1];
      if (video) push({ id: "watch", title: video.title, kicker: `${video.channel} · ${video.length}`, minutes: video.minutes });
      return;
    }
    if (current.id === "hdmi") {
      if (index === 1) push({ id: "watch", title: "HDMI 1", kicker: "Ресивер · сигнал есть", minutes: 90 });
      else setNote(index === 2 ? "HDMI 2: нет сигнала" : "HDMI 3: нет сигнала");
      return;
    }
    if (current.id === "usb") {
      if (index === 1) push({ id: "watch", title: "Фильм.mp4", kicker: "USB · семейное видео", minutes: 64 });
      if (index === 2) push({ id: "gallery" });
      if (index === 3) push({ id: "music" });
      if (index === 4) push({ id: "page", pageId: "hdmi-help" });
      return;
    }
    if (current.id === "music") {
      const track = tracks[index - 1];
      if (track) push({ id: "watch", title: track.title, kicker: track.meta, minutes: 4 });
      return;
    }
    if (current.id === "gallery") {
      const shot = shots[index - 1];
      if (shot) push({ id: "photo", shot: shot.id });
      return;
    }
    if (current.id === "browser") {
      const page = pages[index - 1];
      if (page) push({ id: "page", pageId: page.id });
      return;
    }
    if (current.id === "files") {
      if (index === 1) push({ id: "folder", title: "Отпуск", lines: ["Хребет.jpg", "Берег.jpg", "Причал.jpg"] });
      if (index === 2) push({ id: "page", pageId: "hdmi-help" });
      if (index === 3) push({ id: "watch", title: "Семейное.mp4", kicker: "Файлы", minutes: 41 });
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof Element && event.target.closest(".desk, .proto-switch")) return;
      const state = refs.current;
      if (state.editing) {
        if (event.key === "Escape" || event.key === "Enter") {
          event.preventDefault();
          setEditing(false);
          document.getElementById("screen-title")?.blur();
        }
        return;
      }
      const arrows = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
      if (!arrows.includes(event.key) && event.key !== "Enter" && event.key !== " " && event.key !== "Escape" && event.key !== "Backspace") {
        return;
      }
      event.preventDefault();
      if (event.key === "Escape" || event.key === "Backspace") {
        if (state.view.id !== "home") back();
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        activate(state.focus);
        return;
      }
      const slider = sliderKey(state.view.id, state.focus);
      if (slider && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        const step = event.key === "ArrowRight" ? 5 : -5;
        setPrefs((prev) => ({ ...prev, [slider]: Math.min(100, Math.max(0, prev[slider] + step)) }));
        return;
      }
      const total = countFor(state.view);
      const gridViews = new Set(["apps", "kino", "ivi", "youtube", "gallery"]);
      let next = state.focus;
      if (state.view.id === "home") next = moveHome(state.focus, event.key, state.cols);
      else if (gridViews.has(state.view.id)) next = moveGrid(state.focus, event.key, state.cols, total - 1);
      else next = moveList(state.focus, event.key, total);
      setFocus(next);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (editing) document.getElementById("screen-title")?.focus();
  }, [editing]);

  useEffect(() => {
    const total = countFor(view);
    if (focus > total - 1) {
      setFocus(Math.max(0, total - 1));
      return;
    }
    const node = document.querySelector<HTMLElement>("[data-on='true']");
    node?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [focus, stack, prefs.platform]);

  const on = (index: number) => (focus === index ? "is-on" : "");
  const bind = (index: number) => ({
    "data-on": focus === index ? "true" : "false",
    className: on(index),
    onClick: () => {
      setFocus(index);
      activate(index);
    },
  });

  const visibleBloat = (["ads", "promo"] as const).filter((id) => !prefs.hidden.includes(id));

  return (
    <div className="proto" data-pane={pane}>
      <div className="proto-switch">
        <button type="button" className={pane === "tv" ? "is-on" : ""} onClick={() => setPane("tv")}>
          Телевизор
        </button>
        <button type="button" className={pane === "desk" ? "is-on" : ""} onClick={() => setPane("desk")}>
          Ноутбук
        </button>
      </div>
      <Desk prefs={prefs} setPrefs={setPrefs} toast={setToast} showOnTv={showOnTv} />
      <main className="stage">
      <div className="photo" style={{ backgroundImage: `url(${lake})`, filter: pictureFilter(prefs) }} />
      <div className="scrim" />
      <div className="frame">
        <header className="top">
          <div className="brand">UNC</div>
          <div className="status">
            <WifiIcon />
            <Clock />
            {prefs.sleep !== "off" && <span className="sleep">{prefs.sleep} мин</span>}
          </div>
        </header>

        {view.id === "home" ? (
          <div className="home">
            <div className="hero">
              <h1 className="title">
                {prefs.title === defaultPrefs.title ? (
                  <>
                    Домашний
                    <br />
                    кинотеатр
                  </>
                ) : (
                  prefs.title
                )}
              </h1>
              <div className="rule" />
            </div>
            <div>
              <div className="tiles">
                <button type="button" {...bind(0)} className={`tile ${on(0)}`}>
                  <span className="mark-k">K</span>
                  <span className="tile-label">Кинопоиск</span>
                </button>
                <button type="button" {...bind(1)} className={`tile ${on(1)}`}>
                  <YouTubeMark />
                  <span className="tile-label">YouTube</span>
                </button>
                <button type="button" {...bind(2)} className={`tile mid ${on(2)}`}>
                  <HdmiMark />
                  <span className="tile-label">HDMI</span>
                </button>
                <button type="button" {...bind(3)} className={`tile mid ${on(3)}`}>
                  <UsbMark />
                  <span className="tile-label">USB</span>
                </button>
              </div>
              <div className="footer">
                <button type="button" {...bind(4)} className={`navbtn ${on(4)}`}>
                  <AppsIcon />
                  Все приложения
                </button>
                <button type="button" {...bind(5)} className={`navbtn ${on(5)}`}>
                  <GearIcon />
                  Настройки
                </button>
              </div>
            </div>
          </div>
        ) : (
          <Section
            title={titleFor(view)}
            back={bind(0)}
            bare={view.id === "watch" || view.id === "photo"}
          >
            {view.id === "apps" && (
              <div className="grid-cards">
                {shelfApps.map((app, index) => (
                  <button type="button" key={app.id} {...bind(index + 1)} className={`card ${on(index + 1)}`}>
                    <span className={`app-mark ${app.id === "kino" ? "amber" : ""}`}>{app.mark}</span>
                    <strong>{app.name}</strong>
                  </button>
                ))}
                {visibleBloat.map((id, index) => (
                  <button type="button" key={id} {...bind(shelfApps.length + 1 + index)} className={`card ${on(shelfApps.length + 1 + index)}`}>
                    <span className="app-mark">{bloatCopy[id].name.slice(0, 1)}</span>
                    <strong>{bloatCopy[id].name}</strong>
                    <small>{bloatCopy[id].hint}</small>
                  </button>
                ))}
                {prefs.installed.map((id, index) => {
                  const app = sideApps.find((item) => item.id === id);
                  const at = shelfApps.length + visibleBloat.length + index + 1;
                  return (
                    <button type="button" key={id} {...bind(at)} className={`card ${on(at)}`}>
                      <span className="app-mark">{(app?.name ?? id).slice(0, 1)}</span>
                      <strong>{app?.name ?? id}</strong>
                      <small>Установлено</small>
                    </button>
                  );
                })}
              </div>
            )}

            {view.id === "settings" && (
              <div className="stack">
                {(
                  [
                    ["Изображение", "Режим, яркость, контраст"],
                    ["Звук", soundModes.find((mode) => mode.id === prefs.sound)?.name ?? "Звук"],
                    ["Сеть", prefs.wifi],
                    ["Система", prefs.sleep === "off" ? "Таймер сна выключен" : `Сон через ${prefs.sleep} мин`],
                    ["Экран", prefs.title],
                    ["Сторонние программы", platforms.find((item) => item.id === prefs.platform)?.name ?? ""],
                    ["Developer Mode", prefs.lgDev ? "LG · сессия открыта" : "LG webOS · выключен"],
                  ] as const
                ).map(([name, hint], index) => (
                  <button type="button" key={name} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{name}</strong>
                      <small>{hint}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {view.id === "picture" && (
              <div className="stack">
                <p className="lead">Режим меняет картинку целиком. Нажатие на ползунок прибавляет, стрелки влево и вправо двигают точнее.</p>
                <button type="button" {...bind(1)} className={`choice ${on(1)}`}>
                  <span>
                    <strong>Режим</strong>
                    <small>Кино, стандарт, яркий или игра</small>
                  </span>
                  <em>{pictureModes.find((mode) => mode.id === prefs.picture)?.name}</em>
                </button>
                <SliderRow index={2} label="Яркость" value={prefs.brightness} on={on} bind={bind} />
                <SliderRow index={3} label="Контраст" value={prefs.contrast} on={on} bind={bind} />
              </div>
            )}

            {view.id === "sound" && (
              <div className="stack">
                <p className="lead">Ночной режим тише по краям, чтобы не будить дом. Громкость здесь же.</p>
                <button type="button" {...bind(1)} className={`choice ${on(1)}`}>
                  <span>
                    <strong>Режим звука</strong>
                    <small>Кино, стандарт или ночь</small>
                  </span>
                  <em>{soundModes.find((mode) => mode.id === prefs.sound)?.name}</em>
                </button>
                <SliderRow index={2} label="Громкость" value={prefs.volume} on={on} bind={bind} />
              </div>
            )}

            {view.id === "network" && (
              <div className="stack">
                <p className="lead">Сейчас выбрана сеть «{prefs.wifi}».</p>
                {networks.map((net, index) => (
                  <button type="button" key={net.id} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{net.id}</strong>
                      <small>{net.hint}</small>
                    </span>
                    <em>{prefs.wifi === net.id ? "Вкл" : ""}</em>
                  </button>
                ))}
              </div>
            )}

            {view.id === "system" && (
              <div className="stack">
                <p className="lead">Таймер гасит экран, программы и сеть не трогает. UNC · Android 12 · проектор.</p>
                <button type="button" {...bind(1)} className={`choice ${on(1)}`}>
                  <span>
                    <strong>Таймер сна</strong>
                    <small>Выкл, 15, 30 или 60 минут</small>
                  </span>
                  <em>{prefs.sleep === "off" ? "Выкл" : `${prefs.sleep} мин`}</em>
                </button>
              </div>
            )}

            {view.id === "store" && (
              <div className="stack">
                <p className="lead">{platforms.find((item) => item.id === prefs.platform)?.guide}</p>
                {storeRows(prefs.platform).map((row, index) => (
                  <button type="button" key={row.key} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{row.name}</strong>
                      <small>{row.hint}</small>
                    </span>
                    <em>
                      {row.kind === "platform" && prefs.platform === row.id ? "Выбрано" : ""}
                      {row.kind === "sources" ? (prefs.unknownSources ? "Вкл" : "Выкл") : ""}
                      {row.kind === "app" && prefs.installed.includes(row.id) ? "Есть" : ""}
                      {row.kind === "lgdev" ? (prefs.lgDev ? "Вкл" : "Выкл") : ""}
                    </em>
                  </button>
                ))}
              </div>
            )}

            {view.id === "lgdev" && (
              <div className="stack">
                <p className="lead">
                  Приложение Developer Mode ставят из магазина LG и входят аккаунтом с сайта разработчика. Страна вещания на телевизоре должна совпадать с этим аккаунтом. Ноутбук и телевизор в одной сети.
                </p>
                <button type="button" {...bind(1)} className={`choice ${on(1)}`}>
                  <span>
                    <strong>Dev Mode Status</strong>
                    <small>Включение перезагружает телевизор</small>
                  </span>
                  <em>{prefs.lgDev ? "Вкл" : "Выкл"}</em>
                </button>
                <button type="button" {...bind(2)} className={`choice ${on(2)}`}>
                  <span>
                    <strong>Key Server</strong>
                    <small>{prefs.lgKey ? `Пароль ${prefs.lgPass} · шесть знаков, как на экране` : "Отдаёт ключ по команде ares-novacom"}</small>
                  </span>
                  <em>{prefs.lgKey ? "Вкл" : "Выкл"}</em>
                </button>
                <button type="button" {...bind(3)} className={`choice ${on(3)}`}>
                  <span>
                    <strong>Сессия</strong>
                    <small>{prefs.lgDev ? `Осталось ${prefs.lgHours} ч` : "Пока режим выключен"}</small>
                  </span>
                  <em>{prefs.lgDev ? "Продлить" : ""}</em>
                </button>
                {prefs.lgDev && (
                  <pre className="cmd">{`IP ${lgTv.ip}
порт ${lgTv.port} · ${lgTv.user}
ares-setup-device
имя ${lgTv.name} · порт ${lgTv.port}
${prefs.lgKey ? `пароль ${prefs.lgPass}\nares-novacom --device ${lgTv.name} --getkey\nares-install --device ${lgTv.name} ./app.ipk` : "Key Server выключен — пароля ещё нет"}`}</pre>
                )}
              </div>
            )}

            {view.id === "tool" && (
              <div className="stack">
                <p className="lead">{sideApps.find((app) => app.id === view.app)?.about}</p>
                <button type="button" {...bind(1)} className={`choice ${on(1)}`}>
                  <span>
                    <strong>Удалить</strong>
                    <small>Программа исчезнет из списка</small>
                  </span>
                </button>
              </div>
            )}

            {view.id === "screen" && (
              <div className="stack">
                <label className="field">
                  <span>Название экрана</span>
                  <input
                    id="screen-title"
                    data-on={focus === 1 ? "true" : "false"}
                    className={focus === 1 ? "is-on" : ""}
                    maxLength={32}
                    value={prefs.title}
                    onFocus={() => {
                      setFocus(1);
                      setEditing(true);
                    }}
                    onChange={(event) => setPrefs((prev) => ({ ...prev, title: event.target.value.slice(0, 32) }))}
                    onBlur={() => {
                      setEditing(false);
                      setPrefs((prev) => ({ ...prev, title: prev.title.trim() || defaultPrefs.title }));
                    }}
                  />
                </label>
                {(["ads", "promo"] as const).map((id, index) => {
                  const hidden = prefs.hidden.includes(id);
                  return (
                    <button type="button" key={id} {...bind(index + 2)} className={`choice ${on(index + 2)}`}>
                      <span>
                        <strong>{bloatCopy[id].name}</strong>
                        <small>{bloatCopy[id].hint}</small>
                      </span>
                      <em>{hidden ? "Скрыто" : "На экране"}</em>
                    </button>
                  );
                })}
                <button type="button" {...bind(4)} className={`choice ${on(4)}`}>
                  <span>
                    <strong>Сохранить состояние</strong>
                    <small>Копия до следующих правок</small>
                  </span>
                </button>
                <button type="button" {...bind(5)} className={`choice ${on(5)}`}>
                  <span>
                    <strong>Вернуть как было</strong>
                    <small>Последняя сохранённая копия</small>
                  </span>
                </button>
                <p className="lead">Стрелки двигают рамку. Enter открывает. Esc или Backspace — назад. Название меняется с клавиатуры, когда выбрано поле.</p>
              </div>
            )}

            {(view.id === "kino" || view.id === "ivi") && (
              <>
                <h2 className="section-title">{view.id === "kino" ? "Смотреть сегодня" : "Подборка Иви"}</h2>
                <div className="grid-cards">
                  {films.map((film, index) => (
                    <button type="button" key={film.id} {...bind(index + 1)} className={`card ${on(index + 1)}`}>
                      <span className="poster" style={{ backgroundImage: `url(${lake})`, backgroundPosition: film.pos }} />
                      <strong>{film.title}</strong>
                      <small>{film.meta}</small>
                    </button>
                  ))}
                </div>
              </>
            )}

            {view.id === "film" && <FilmDetail filmId={view.filmId} playClass={on(1)} playBind={bind(1)} />}

            {view.id === "youtube" && (
              <div className="grid-cards">
                {videos.map((video, index) => (
                  <button type="button" key={video.id} {...bind(index + 1)} className={`card ${on(index + 1)}`}>
                    <span className="thumb" style={{ backgroundImage: `url(${lake})`, backgroundPosition: video.pos }}>
                      <span className="badge">{video.length}</span>
                    </span>
                    <strong>{video.title}</strong>
                    <small>{video.channel}</small>
                  </button>
                ))}
              </div>
            )}

            {view.id === "hdmi" && (
              <div className="stack">
                <p className="lead">Выберите вход. На HDMI 1 уже есть картинка с ресивера.</p>
                {[
                  ["HDMI 1", "Ресивер · сигнал есть"],
                  ["HDMI 2", "Нет сигнала"],
                  ["HDMI 3", "Нет сигнала"],
                ].map(([name, hint], index) => (
                  <button type="button" key={name} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{name}</strong>
                      <small>{hint}</small>
                    </span>
                  </button>
                ))}
                {note && <p className="note">{note}</p>}
              </div>
            )}

            {view.id === "usb" && (
              <div className="stack">
                <p className="lead">Флешка UNC. Откройте фильм, фото или музыку.</p>
                {[
                  ["Фильм.mp4", "1 ч 04 мин"],
                  ["Отпуск", "12 фото"],
                  ["Плейлист", "4 трека"],
                  ["Инструкция.txt", "HDMI"],
                ].map(([name, hint], index) => (
                  <button type="button" key={name} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{name}</strong>
                      <small>{hint}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {view.id === "music" && (
              <div className="stack">
                {tracks.map((track, index) => (
                  <button type="button" key={track.id} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{track.title}</strong>
                      <small>{track.meta}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {view.id === "gallery" && (
              <div className="grid-cards">
                {shots.map((shot, index) => (
                  <button type="button" key={shot.id} {...bind(index + 1)} className={`card ${on(index + 1)}`}>
                    <span className="thumb" style={{ backgroundImage: `url(${lake})`, backgroundPosition: shot.pos }} />
                    <strong>{shot.title}</strong>
                  </button>
                ))}
              </div>
            )}

            {view.id === "photo" && <Photo shot={view.shot} />}

            {view.id === "browser" && (
              <div className="stack">
                {pages.map((page, index) => (
                  <button type="button" key={page.id} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{page.title}</strong>
                      <small>Закладка</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {view.id === "page" && <Article pageId={view.pageId} />}

            {view.id === "weather" && (
              <div>
                <p className="weather-temp">4°</p>
                <h2 className="section-title">Озеро, вечер</h2>
                <p className="lead">Тихо, без ветра. Хребет ещё держит закат, к ночи до минус одного. Для проектора яркость лучше оставить ниже середины.</p>
              </div>
            )}

            {view.id === "files" && (
              <div className="stack">
                {[
                  ["Отпуск", "Папка · 3 снимка"],
                  ["Инструкция HDMI.pdf", "Документ"],
                  ["Семейное.mp4", "Видео"],
                ].map(([name, hint], index) => (
                  <button type="button" key={name} {...bind(index + 1)} className={`choice ${on(index + 1)}`}>
                    <span>
                      <strong>{name}</strong>
                      <small>{hint}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {view.id === "folder" && (
              <div className="stack">
                {view.lines.map((line) => (
                  <div className="choice" key={line}>
                    <strong>{line}</strong>
                  </div>
                ))}
              </div>
            )}

            {view.id === "bloat" && (
              <div>
                <p className="lead">{bloatCopy[view.app].body}</p>
                <button type="button" {...bind(1)} className={`play ${on(1)}`}>
                  Скрыть снова
                </button>
              </div>
            )}

            {view.id === "watch" && (
              <Watch
                title={view.title}
                kicker={view.kicker}
                paused={paused}
                progress={progress}
                pauseClass={on(1)}
                onPause={() => {
                  setFocus(1);
                  setPaused((value) => !value);
                }}
              />
            )}
          </Section>
        )}
        {toast && <p className="toast">{toast}</p>}
      </div>
    </main>
    </div>
  );
}

function titleFor(view: View) {
  switch (view.id) {
    case "apps":
      return "Все приложения";
    case "settings":
      return "Настройки";
    case "picture":
      return "Изображение";
    case "sound":
      return "Звук";
    case "network":
      return "Сеть";
    case "system":
      return "Система";
    case "screen":
      return "Экран";
    case "store":
      return "Программы";
    case "lgdev":
      return "Developer Mode";
    case "tool":
      return sideApps.find((app) => app.id === view.app)?.name ?? "Программа";
    case "kino":
      return "Кинопоиск";
    case "ivi":
      return "Иви";
    case "film":
      return films.find((film) => film.id === view.filmId)?.title ?? "Фильм";
    case "youtube":
      return "YouTube";
    case "hdmi":
      return "HDMI";
    case "usb":
      return "USB";
    case "music":
      return "Музыка";
    case "gallery":
      return "Галерея";
    case "photo":
      return shots.find((shot) => shot.id === view.shot)?.title ?? "Фото";
    case "browser":
      return "Браузер";
    case "page":
      return pages.find((page) => page.id === view.pageId)?.title ?? "Страница";
    case "weather":
      return "Погода";
    case "files":
      return "Файлы";
    case "folder":
      return view.title;
    case "bloat":
      return bloatCopy[view.app].name;
    case "watch":
      return view.kicker;
    default:
      return "UNC";
  }
}

function SliderRow({
  index,
  label,
  value,
  on,
  bind,
}: {
  index: number;
  label: string;
  value: number;
  on: (index: number) => string;
  bind: (index: number) => { className: string; onClick: () => void; "data-on": string };
}) {
  return (
    <button type="button" {...bind(index)} className={`choice ${on(index)}`}>
      <span>
        <strong>{label}</strong>
        <small>{value}</small>
      </span>
      <span className="meter" aria-hidden="true">
        <span style={{ width: `${value}%` }} />
      </span>
    </button>
  );
}

function Clock() {
  const [label, setLabel] = useState("21:08");
  useEffect(() => {
    const format = () => new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    setLabel(format());
    const id = window.setInterval(() => setLabel(format()), 10000);
    return () => window.clearInterval(id);
  }, []);
  return <time>{label}</time>;
}

function Section({
  title,
  back,
  bare,
  children,
}: {
  title: string;
  back: { className: string; onClick: () => void; "data-on": string };
  bare?: boolean;
  children: ReactNode;
}) {
  if (bare) {
    return (
      <>
        <div className="sheet-bar">
          <button type="button" {...back} className={`textbtn ${back.className}`}>
            <BackIcon />
            Назад
          </button>
        </div>
        {children}
      </>
    );
  }
  return (
    <section className="sheet" aria-label={title}>
      <div className="sheet-bar">
        <button type="button" {...back} className={`textbtn ${back.className}`}>
          <BackIcon />
          Назад
        </button>
        <h2 className="sheet-kicker">{title}</h2>
      </div>
      <div className="sheet-scroll">{children}</div>
    </section>
  );
}

function FilmDetail({
  filmId,
  playClass,
  playBind,
}: {
  filmId: string;
  playClass: string;
  playBind: { className: string; onClick: () => void; "data-on": string };
}) {
  const film = films.find((item) => item.id === filmId) ?? films[0];
  return (
    <div className="detail">
      <div className="wide-poster poster" style={{ backgroundImage: `url(${lake})`, backgroundPosition: film.pos }} />
      <div className="detail-copy">
        <h2>{film.title}</h2>
        <p className="meta">{film.meta}</p>
        <p className="lead">{film.blurb}</p>
        <button type="button" {...playBind} className={`play ${playClass}`}>
          <PlayIcon />
          Смотреть
        </button>
      </div>
    </div>
  );
}

function Watch({
  title,
  kicker,
  paused,
  progress,
  pauseClass,
  onPause,
}: {
  title: string;
  kicker: string;
  paused: boolean;
  progress: number;
  pauseClass: string;
  onPause: () => void;
}) {
  const mins = Math.max(1, Math.round((progress / 100) * 48));
  return (
    <div className="watch">
      <img className="watch-photo" src={lake} alt="" />
      <div className="watch-shade" />
      <div className="watch-ui">
        <p className="sheet-kicker">{kicker}</p>
        <h2>{title}</h2>
        {kicker.includes("UNC") && (
          <div className="eq" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </div>
        )}
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="meta">{paused ? "Пауза" : "Идёт показ"} · {mins} мин</p>
        <div className="watch-actions">
          <button type="button" data-on={pauseClass ? "true" : "false"} className={`play ${pauseClass}`} onClick={onPause}>
            <PlayIcon />
            {paused ? "Дальше" : "Пауза"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Photo({ shot }: { shot: string }) {
  const item = shots.find((entry) => entry.id === shot) ?? shots[0];
  return (
    <div className="watch">
      <img className="watch-photo" src={lake} alt={item.title} style={{ objectPosition: item.pos }} />
      <div className="watch-shade" />
      <div className="watch-ui">
        <h2>{item.title}</h2>
      </div>
    </div>
  );
}

function Article({ pageId }: { pageId: string }) {
  const page = pages.find((item) => item.id === pageId) ?? pages[0];
  return (
    <div>
      <h2 className="section-title">{page.title}</h2>
      <p className="lead">{page.body}</p>
    </div>
  );
}
