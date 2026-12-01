"""Install the TV Desk APK on an authorized Xiaomi Android TV or Google TV."""
import argparse
import ipaddress
from pathlib import Path
import re
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
PACKAGE = "tech.krasivo.tvdesk"


def adb(*args, timeout=20):
    binary = ROOT / "platform-tools" / ("adb.exe" if sys.platform == "win32" else "adb")
    command = str(binary) if binary.is_file() else shutil.which("adb")
    if command is None:
        raise ValueError("Установите Android SDK Platform Tools рядом с комплектом или добавьте adb в PATH.")
    result = subprocess.run([command, *args], stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, encoding="utf-8", errors="replace", timeout=timeout)
    if result.returncode:
        raise ValueError(result.stdout.strip() or f"ADB завершился с кодом {result.returncode}.")
    return result.stdout.strip()


def select_device(requested):
    listing = adb("devices")
    devices = dict(line.split()[:2] for line in listing.splitlines()
                   if re.fullmatch(r"\S+[ \t]+(?:device|offline|unauthorized|recovery|sideload)", line))
    if requested is None and len(devices) == 1:
        requested = next(iter(devices))
    if requested is None:
        raise ValueError(f"Подключите один телевизор или укажите --device.\n{listing}")
    if devices.get(requested) != "device":
        raise ValueError(f"Телевизор недоступен. Проверьте адрес и подтвердите отладку на ТВ.\n{listing}")
    return requested


def main():
    parser = argparse.ArgumentParser(description="Проверка Xiaomi TV и установка TV Desk.")
    parser.add_argument("--connect", metavar="IP:PORT", help="Подключиться к указанному телевизору")
    parser.add_argument("--device", metavar="SERIAL", help="Идентификатор из adb devices")
    parser.add_argument("--install", action="store_true", help="Установить или обновить TV Desk")
    args = parser.parse_args()
    if args.connect and args.device:
        parser.error("Укажите либо --connect, либо --device.")
    try:
        if args.connect:
            try:
                address, port = args.connect.split(":")
                ipaddress.IPv4Address(address)
                if not re.fullmatch(r"[1-9][0-9]{0,4}", port) or int(port) > 65535:
                    raise ValueError()
            except ValueError:
                raise ValueError("Введите IPv4 и порт в формате 192.168.1.50:5555.") from None
            print(adb("connect", args.connect))
        serial = select_device(args.connect or args.device)
        target = ("-s", serial)
        properties = {}
        for prop in ("manufacturer", "brand", "model"):
            properties[prop] = adb(*target, "shell", "getprop", f"ro.product.{prop}")
        sdk = adb(*target, "shell", "getprop", "ro.build.version.sdk")
        print(f"Устройство: {properties['manufacturer']} {properties['model']} · API Android {sdk}")
        features = set(adb(*target, "shell", "pm", "list", "features").splitlines())
        if not features.intersection({"feature:android.software.leanback", "feature:android.hardware.type.television"}):
            raise ValueError("Устройство не объявило поддержку Android TV.")
        if not {properties["manufacturer"].casefold(), properties["brand"].casefold()}.intersection({"xiaomi", "redmi"}):
            raise ValueError("Устройство не сообщило Xiaomi или Redmi в свойствах производителя и бренда.")
        if not sdk.isdecimal() or int(sdk) < 24:
            raise ValueError("TV Desk требует Android 7 (API 24) или новее.")
        if not args.install:
            print("Проверка пройдена. Для установки повторите команду с --install.")
            return 0
        apk = ROOT / "TV-Desk.apk"
        if not apk.is_file():
            raise ValueError(f"Файл TV-Desk.apk должен находиться рядом с папкой Xiaomi: {apk}")
        print(adb(*target, "install", "-r", str(apk), timeout=180))
        print("TV Desk установлен. Откройте его в списке приложений на телевизоре.")
        print("В TV Desk можно открыть выбор домашнего экрана, если прошивка поддерживает эту настройку.")
        return 0
    except (OSError, ValueError, subprocess.TimeoutExpired) as error:
        print(f"Операция не завершена. {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
