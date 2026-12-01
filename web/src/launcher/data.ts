export type View =
  | { id: "home" }
  | { id: "apps" }
  | { id: "settings" }
  | { id: "picture" }
  | { id: "sound" }
  | { id: "network" }
  | { id: "system" }
  | { id: "screen" }
  | { id: "store" }
  | { id: "lgdev" }
  | { id: "tool"; app: string }
  | { id: "kino" }
  | { id: "ivi" }
  | { id: "film"; filmId: string; from: "kino" | "ivi" }
  | { id: "youtube" }
  | { id: "hdmi" }
  | { id: "usb" }
  | { id: "music" }
  | { id: "gallery" }
  | { id: "photo"; shot: string }
  | { id: "browser" }
  | { id: "page"; pageId: string }
  | { id: "weather" }
  | { id: "files" }
  | { id: "folder"; title: string; lines: string[] }
  | { id: "bloat"; app: "ads" | "promo" }
  | { id: "watch"; title: string; kicker: string; minutes: number };

export type PlatformId = "android" | "xiaomi" | "samsung" | "lg" | "fire";
export type PictureMode = "cinema" | "standard" | "vivid" | "game";
export type SoundMode = "cinema" | "standard" | "night";
export type SleepTimer = "off" | "15" | "30" | "60";

export type Prefs = {
  title: string;
  hidden: string[];
  picture: PictureMode;
  brightness: number;
  contrast: number;
  sound: SoundMode;
  volume: number;
  wifi: string;
  sleep: SleepTimer;
  unknownSources: boolean;
  platform: PlatformId;
  installed: string[];
  lgDev: boolean;
  lgKey: boolean;
  lgHours: number;
  lgPass: string;
};

export const defaultPrefs: Prefs = {
  title: "Домашний кинотеатр",
  hidden: ["ads", "promo"],
  picture: "cinema",
  brightness: 46,
  contrast: 58,
  sound: "cinema",
  volume: 35,
  wifi: "UNC-Дом",
  sleep: "off",
  unknownSources: false,
  platform: "android",
  installed: [],
  lgDev: false,
  lgKey: false,
  lgHours: 0,
  lgPass: "",
};

export const pictureModes: { id: PictureMode; name: string; brightness: number; contrast: number }[] = [
  { id: "cinema", name: "Кино", brightness: 46, contrast: 58 },
  { id: "standard", name: "Стандарт", brightness: 55, contrast: 48 },
  { id: "vivid", name: "Яркий", brightness: 72, contrast: 70 },
  { id: "game", name: "Игра", brightness: 64, contrast: 52 },
];

export const soundModes: { id: SoundMode; name: string }[] = [
  { id: "cinema", name: "Кино" },
  { id: "standard", name: "Стандарт" },
  { id: "night", name: "Ночь" },
];

export const networks = [
  { id: "UNC-Дом", hint: "5 ГГц · хороший сигнал" },
  { id: "UNC-Гости", hint: "2.4 ГГц" },
  { id: "Провод", hint: "Ethernet" },
];

export const platforms: { id: PlatformId; name: string; hint: string; guide: string }[] = [
  {
    id: "android",
    name: "Android TV и Google TV",
    hint: "Sony, TCL, Hisense, приставки",
    guide: "Семь нажатий на «Сборку Android TV» в разделе О системе открывают меню разработчика. Потом в «Приложения → Безопасность → Неизвестные источники» включают Downloader. Он принимает адрес или короткий код и отдаёт файл системному установщику.",
  },
  {
    id: "xiaomi",
    name: "Xiaomi и Redmi",
    hint: "Флешка или приложение «Телевизор»",
    guide: "APK кладут на флешку и открывают в файлах телевизора, разрешив неизвестные источники. С телефона то же делает штатное приложение «Телевизор»: оно присылает файл по сети, без флешки.",
  },
  {
    id: "samsung",
    name: "Samsung Tizen",
    hint: "Файл APK телевизор не примет",
    guide: "Tizen ставит только программы из своего магазина. Режим разработчика (в приложениях код 12345 и IP компьютера) нужен, чтобы с ноутбука проверять свои web-приложения, а не чужие APK. Обычные сторонние программы смотрят через Android-приставку в HDMI.",
  },
  {
    id: "lg",
    name: "LG webOS",
    hint: "Магазин LG или пакет .ipk",
    guide: "APK на webOS не запускается. Пакет .ipk ставится только пока включён Developer Mode: вход аккаунтом LG, Dev Mode и Key Server, затем с ноутбука ares-install. Сессия временная.",
  },
  {
    id: "fire",
    name: "Fire TV",
    hint: "Downloader и неизвестные источники",
    guide: "В «My Fire TV → About» имя устройства нажимают 7 раз. В параметрах разработчика для Downloader включают установку из неизвестных источников. Дальше в Downloader вводят адрес или код.",
  },
];

export const sideApps: {
  id: string;
  name: string;
  hint: string;
  about: string;
  platforms: PlatformId[];
}[] = [
  {
    id: "downloader",
    name: "Downloader",
    hint: "Адрес или код, затем системный установщик",
    about: "Официальное приложение AFTVnews из магазина телевизора. Само по себе ничего не «ломает»: скачивает файл по адресу и открывает установщик системы.",
    platforms: ["android", "xiaomi", "fire"],
  },
  {
    id: "usb",
    name: "Файл с флешки",
    hint: "APK в файловом менеджере",
    about: "Файл .apk с флешки открывается как обычная установка, если этому менеджеру разрешены неизвестные источники.",
    platforms: ["android", "xiaomi", "fire"],
  },
  {
    id: "aptoide",
    name: "Aptoide TV",
    hint: "Второй магазин под пульт",
    about: "Отдельный магазин с витриной под пульт. Ставится один раз через Downloader или флешку, дальше программы берут уже из него.",
    platforms: ["android", "xiaomi", "fire"],
  },
  {
    id: "smarttube",
    name: "SmartTube",
    hint: "YouTube без рекламы",
    about: "Открытый клиент YouTube для телевизора. Его ставят файлом APK, потому что в Play его нет. Обновления тоже приходят файлом, не из магазина Google.",
    platforms: ["android", "xiaomi", "fire"],
  },
  {
    id: "ipk",
    name: "Пакет .ipk",
    hint: "С ноутбука, команда ares-install",
    about: "Это не Android-приложение. Пакет webOS появляется в лаунчере, пока на телевизоре включён Developer Mode.",
    platforms: ["lg"],
  },
];

export function pictureFilter(prefs: Prefs) {
  const brightness = 0.55 + (prefs.brightness / 100) * 0.9;
  const contrast = 0.8 + (prefs.contrast / 100) * 0.5;
  return `brightness(${brightness}) contrast(${contrast})`;
}

export const lgTv = {
  name: "unc",
  ip: "192.168.1.42",
  port: "9922",
  user: "prisoner",
};

export function makeLgPass() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz234567";
  let pass = "";
  for (let i = 0; i < 6; i += 1) pass += alphabet[Math.floor(Math.random() * alphabet.length)] ?? "A";
  return pass;
}

export function storeRows(platform: PlatformId) {
  const rows: { key: string; kind: "platform" | "sources" | "app" | "box" | "lgdev"; id: string; name: string; hint: string }[] = platforms.map((item) => ({
    key: item.id,
    kind: "platform" as const,
    id: item.id,
    name: item.name,
    hint: item.hint,
  }));
  if (platform === "samsung") {
    rows.push({
      key: "box",
      kind: "box",
      id: "box",
      name: "Приставка по HDMI",
      hint: "Сторонние программы ставятся уже на ней, не на телевизоре",
    });
    return rows;
  }
  if (platform === "android" || platform === "xiaomi" || platform === "fire") {
    rows.push({
      key: "sources",
      kind: "sources",
      id: "sources",
      name: "Неизвестные источники",
      hint: "Разрешение дают одному установщику, не всем подряд",
    });
  }
  for (const app of sideApps) {
    if (app.platforms.includes(platform)) {
      if (platform === "lg") {
        rows.push({
          key: "lgdev",
          kind: "lgdev",
          id: "lgdev",
          name: "Developer Mode",
          hint: "Dev Mode, Key Server и пароль из шести знаков",
        });
      }
      rows.push({ key: app.id, kind: "app", id: app.id, name: app.name, hint: app.hint });
    }
  }
  return rows;
}

export const films = [
  {
    id: "shore",
    title: "Тихий берег",
    meta: "Драма · 2024 · 1 ч 48 мин",
    blurb: "Семья возвращается к озеру, которое помнит их лучше, чем они сами.",
    pos: "52% 42%",
    minutes: 108,
  },
  {
    id: "north",
    title: "Северный свет",
    meta: "Приключения · 2023 · 2 ч 04 мин",
    blurb: "Проводник ведёт группу через перевал, пока не погасла последняя связь.",
    pos: "70% 28%",
    minutes: 124,
  },
  {
    id: "house",
    title: "Дом у воды",
    meta: "Кино · 2022 · 1 ч 36 мин",
    blurb: "Архитектор ставит стеклянный дом и понимает, что в нём уже кто-то живёт.",
    pos: "30% 62%",
    minutes: 96,
  },
  {
    id: "last",
    title: "Последний рейс",
    meta: "Триллер · 2025 · 1 ч 52 мин",
    blurb: "Ночной паром, один лишний билет и пассажир, которого нет в списке.",
    pos: "80% 55%",
    minutes: 112,
  },
  {
    id: "echo",
    title: "Эхо хребта",
    meta: "Документальный · 2021 · 1 ч 28 мин",
    blurb: "Год в хижине смотрителя над долиной, где погода решает всё.",
    pos: "40% 20%",
    minutes: 88,
  },
  {
    id: "glass",
    title: "Стеклянный час",
    meta: "Фантастика · 2024 · 1 ч 41 мин",
    blurb: "В городе, где вечер длится девять минут, она ищет пропавший закат.",
    pos: "60% 78%",
    minutes: 101,
  },
] as const;

export const videos = [
  { id: "dawn", title: "Рассвет над озером", channel: "UNC", length: "12:04", pos: "50% 35%", minutes: 12 },
  { id: "hdmi", title: "Как выбрать вход HDMI", channel: "Мастерская", length: "6:40", pos: "20% 60%", minutes: 7 },
  { id: "pines", title: "Сосны после дождя", channel: "Тихие места", length: "18:22", pos: "75% 40%", minutes: 18 },
  { id: "dock", title: "Вечерний причал", channel: "UNC", length: "9:15", pos: "35% 80%", minutes: 9 },
] as const;

export const tracks = [
  { id: "lake", title: "Озеро вечером", meta: "UNC · 3:12" },
  { id: "pines", title: "Сосны", meta: "UNC · 4:01" },
  { id: "pier", title: "Тихий причал", meta: "UNC · 2:48" },
  { id: "pass", title: "Дорога к перевалу", meta: "UNC · 5:20" },
] as const;

export const shots = [
  { id: "ridge", title: "Хребет", pos: "60% 25%" },
  { id: "shore", title: "Берег", pos: "30% 70%" },
  { id: "mist", title: "Туман", pos: "50% 50%" },
  { id: "pines", title: "Сосны", pos: "15% 40%" },
  { id: "glow", title: "Закат", pos: "80% 30%" },
  { id: "water", title: "Вода", pos: "45% 85%" },
] as const;

export const pages = [
  {
    id: "kino",
    title: "Кинопоиск",
    body: "Подборка вечера уже на домашнем экране. Откройте плитку и выберите фильм пультом.",
  },
  {
    id: "weather",
    title: "Погода у озера",
    body: "Ясно, без ветра. Горы держат последний свет ещё около часа.",
  },
  {
    id: "hdmi-help",
    title: "Инструкция HDMI",
    body: "На пульте проектора выберите HDMI 1. Если кадра нет, проверьте кабель и питание приставки.",
  },
] as const;

export const bloatCopy = {
  ads: {
    name: "Рекомендации",
    hint: "Рекламная лента",
    body: "Модуль показывает чужие подборки поверх ваших приложений и держит лишний процесс в памяти. На домашнем экране его нет.",
  },
  promo: {
    name: "Акции магазина",
    hint: "Всплывающие предложения",
    body: "Витрина магазина открывалась сама и подтормаживала проектор. Её можно оставить скрытой.",
  },
} as const;

export function moveHome(index: number, key: string, cols: number): number {
  if (index >= 4) {
    if (key === "ArrowLeft") return Math.max(4, index - 1);
    if (key === "ArrowRight") return Math.min(5, index + 1);
    if (key === "ArrowUp") {
      if (cols === 4) return index === 4 ? 0 : 2;
      return index === 4 ? 2 : 3;
    }
    return index;
  }
  const col = index % cols;
  const row = Math.floor(index / cols);
  if (key === "ArrowLeft") return col === 0 ? index : index - 1;
  if (key === "ArrowRight") return col === cols - 1 || index === 3 ? index : index + 1;
  if (key === "ArrowUp") return row === 0 ? index : index - cols;
  if (key === "ArrowDown") {
    const rows = Math.ceil(4 / cols);
    if (row < rows - 1 && index + cols <= 3) return index + cols;
    return col < Math.ceil(cols / 2) ? 4 : 5;
  }
  return index;
}

export function moveGrid(index: number, key: string, cols: number, count: number): number {
  if (count <= 0) return 0;
  if (index <= 0) return key === "ArrowDown" ? 1 : 0;
  const i = index - 1;
  const col = i % cols;
  const max = count - 1;
  if (key === "ArrowLeft") return col === 0 ? index : index - 1;
  if (key === "ArrowRight") return col === cols - 1 || i >= max ? index : index + 1;
  if (key === "ArrowUp") return i < cols ? 0 : index - cols;
  if (key === "ArrowDown") return i + cols <= max ? index + cols : index;
  return index;
}

export function moveList(index: number, key: string, count: number): number {
  if (key === "ArrowDown") return Math.min(count - 1, index + 1);
  if (key === "ArrowUp") return Math.max(0, index - 1);
  return index;
}
