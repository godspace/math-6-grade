"""Выгрузка данных Google Search Console (запросы, страницы, sitemap, инспекция URL).

Ключ: `.secrets/google.json` — JSON сервисного аккаунта Google Cloud
(роль в GSC: «Полный» — чтобы отправлять sitemap; «Ограниченный» хватит для чтения).
Ресурс: `.secrets/google_site.txt` — одна строка ровно как в GSC
(`sc-domain:godspace.github.io` или `https://godspace.github.io/math-6-grade/`).

Зависимость: `python -m pip install google-auth` (подпись JWT сервисного аккаунта).

Запуск:
    python -X utf8 tools/gsc_fetch.py --sites                    # какие ресурсы доступны
    python -X utf8 tools/gsc_fetch.py                            # запросы за 28 дней
    python -X utf8 tools/gsc_fetch.py --days 90 --limit 50
    python -X utf8 tools/gsc_fetch.py --dims query,page
    python -X utf8 tools/gsc_fetch.py --dims page --start 2026-11-01 --end 2026-11-24
    python -X utf8 tools/gsc_fetch.py --sitemaps
    python -X utf8 tools/gsc_fetch.py --submit https://godspace.github.io/math-6-grade/sitemap.xml
    python -X utf8 tools/gsc_fetch.py --inspect https://godspace.github.io/math-6-grade/trainers/fractions/mixed_complex.html

Пишет `_reports/gsc_<режим>_<дата>.csv` (utf-8-sig, разделитель `,`) и `.json`.
Коды возврата: 0 - успех, 1 - ошибка (нет ключа/нет доступа/ошибка API).
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import sys
from pathlib import Path
from urllib.parse import quote

import requests

for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(errors="replace")
    except (AttributeError, ValueError):
        pass

ROOT = Path(__file__).resolve().parent.parent
KEY_FILE = ROOT / ".secrets" / "google.json"
SITE_FILE = ROOT / ".secrets" / "google_site.txt"
OUT_DIR = ROOT / "_reports"

SCOPE = "https://www.googleapis.com/auth/webmasters"
SEARCH_ANALYTICS = "https://searchconsole.googleapis.com/webmasters/v3/sites/{site}/searchAnalytics/query"
SITES = "https://www.googleapis.com/webmasters/v3/sites"
SITEMAPS = "https://www.googleapis.com/webmasters/v3/sites/{site}/sitemaps"
SITEMAP = "https://www.googleapis.com/webmasters/v3/sites/{site}/sitemaps/{feed}"
INSPECT = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"

# Подписи для CSV — как в интерфейсе GSC.
DIM_TITLES = {
    "query": "Запрос",
    "page": "Страница",
    "country": "Страна",
    "device": "Устройство",
    "date": "Дата",
    "searchAppearance": "Представление в поиске",
}
METRIC_TITLES = ("Клики", "Показы", "CTR %", "Позиция")


def die(msg: str) -> None:
    sys.exit(f"ОШИБКА: {msg}")


def client_email() -> str:
    try:
        return json.loads(KEY_FILE.read_text(encoding="utf-8")).get("client_email", "?")
    except (OSError, ValueError):
        return "?"


def get_token() -> str:
    try:
        from google.auth.transport.requests import Request
        from google.oauth2 import service_account
    except ImportError:
        die("нет пакета google-auth → python -m pip install google-auth")
    if not KEY_FILE.exists():
        die(f"нет файла ключа {KEY_FILE} (см. SEO_PLAN.md §12.5)")
    creds = service_account.Credentials.from_service_account_file(str(KEY_FILE), scopes=[SCOPE])
    try:
        creds.refresh(Request())
    except Exception as exc:  # сеть, битый или отозванный ключ
        die(f"не удалось получить access_token: {exc}")
    return creds.token


def api(method: str, url: str, token: str, **kwargs) -> dict:
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    resp = requests.request(method, url, headers=headers, timeout=90, **kwargs)
    if resp.status_code >= 400:
        try:
            msg = resp.json().get("error", {}).get("message") or resp.text[:300]
        except ValueError:
            msg = resp.text[:300]
        die(f"{method} {url.split('googleapis.com')[-1]} → {resp.status_code}: {msg}")
    return resp.json() if resp.content else {}


def resolve_site(token: str, explicit: str | None) -> str:
    if explicit:
        return explicit
    if SITE_FILE.exists():
        site = SITE_FILE.read_text(encoding="utf-8").strip()
        if site:
            return site
    entries = api("GET", SITES, token).get("siteEntry") or []
    sites = [e.get("siteUrl", "") for e in entries]
    if not sites:
        die(f"сервисный аккаунт не добавлен ни в один ресурс GSC; его email: {client_email()}")
    if len(sites) == 1:
        return sites[0]
    die("ресурсов несколько, укажи нужный через --site или .secrets/google_site.txt:\n  " + "\n  ".join(sites))


def write_rows(rows: list[list], header: list[str], mode: str, raw: dict) -> Path:
    OUT_DIR.mkdir(exist_ok=True)
    base = OUT_DIR / f"gsc_{mode}_{dt.date.today().isoformat()}"
    with base.with_suffix(".csv").open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(header)
        writer.writerows(rows)
    base.with_suffix(".json").write_text(json.dumps(raw, ensure_ascii=False, indent=2), encoding="utf-8")
    return base.with_suffix(".csv")


def cmd_sites(token: str) -> int:
    entries = api("GET", SITES, token).get("siteEntry") or []
    if not entries:
        print(f"Ресурсов нет. Добавь {client_email()} в GSC → Настройки → Пользователи и разрешения.")
        return 1
    for entry in entries:
        print(f"{entry.get('siteUrl'):60} {entry.get('permissionLevel')}")
    return 0


def cmd_report(args, token: str) -> int:
    site = resolve_site(token, args.site)
    end = dt.date.fromisoformat(args.end) if args.end else dt.date.today() - dt.timedelta(days=args.lag)
    start = dt.date.fromisoformat(args.start) if args.start else end - dt.timedelta(days=args.days - 1)
    dims = [d.strip() for d in args.dims.split(",") if d.strip()]
    unknown = [d for d in dims if d not in DIM_TITLES]
    if unknown:
        die(f"неизвестные измерения: {', '.join(unknown)}; допустимо: {', '.join(DIM_TITLES)}")
    payload = {
        "startDate": start.isoformat(),
        "endDate": end.isoformat(),
        "dimensions": dims,
        "rowLimit": args.limit,
        "type": args.type,
    }
    raw = api("POST", SEARCH_ANALYTICS.format(site=quote(site, safe="")), token, json=payload)
    rows = []
    for row in raw.get("rows") or []:
        clicks = int(row.get("clicks") or 0)
        impressions = int(row.get("impressions") or 0)
        ctr = round(100 * float(row.get("ctr") or 0), 2)
        position = round(float(row.get("position") or 0), 1)
        rows.append([*(row.get("keys") or []), clicks, impressions, ctr, position])
    header = [DIM_TITLES[d] for d in dims] + list(METRIC_TITLES)
    path = write_rows(rows, header, "-".join(dims), raw) if rows else None
    print(f"Ресурс: {site}")
    print(f"Период: {start} .. {end} (GSC отдаёт данные с задержкой ~2 дня, lag={args.lag})")
    print(f"Строк: {len(rows)}" + (f" → {path}" if path else " (пусто: за период нет показов)"))
    for row in rows[: args.print_rows]:
        print("  " + " | ".join(str(v) for v in row))
    return 0


def cmd_sitemaps(args, token: str) -> int:
    site = resolve_site(token, args.site)
    if args.submit:
        feed = quote(args.submit, safe="")
        api("PUT", SITEMAP.format(site=quote(site, safe=""), feed=feed), token)
        print(f"Отправлено: {args.submit} → {site}")
        return 0
    raw = api("GET", SITEMAPS.format(site=quote(site, safe="")), token)
    items = raw.get("sitemap") or []
    if not items:
        print(f"{site}: sitemap не привязан")
        return 0
    for item in items:
        submitted = (item.get("contents") or [{}])[0].get("submitted", 0)
        pending = "да" if item.get("isPending") else "нет"
        print(f"{item.get('path')} | отправлен: {item.get('lastSubmitted', '-')} | "
              f"прочитан: {item.get('lastDownloaded', '-')} | ожидает обхода: {pending} | "
              f"ошибки: {item.get('errors', 0)} | предупреждения: {item.get('warnings', 0)} | "
              f"URL в файле: {submitted}")
    return 0


def cmd_inspect(args, token: str) -> int:
    site = resolve_site(token, args.site)
    raw = api("POST", INSPECT, token, json={"inspectionUrl": args.inspect, "siteUrl": site})
    status = raw.get("inspectionResult", {}).get("indexStatusResult", {})
    print(f"URL: {args.inspect}")
    print(f"Ресурс: {site}")
    for key, title in (
        ("verdict", "Вердикт"),
        ("coverageState", "Состояние"),
        ("robotsTxtState", "robots.txt"),
        ("indexingState", "Индексирование"),
        ("lastCrawlTime", "Последний обход"),
        ("pageFetchState", "Загрузка страницы"),
        ("googleCanonical", "Canonical у Google"),
        ("userCanonical", "Canonical на странице"),
    ):
        print(f"  {title}: {status.get(key, '-')}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Google Search Console: выгрузка и проверки")
    parser.add_argument("--site", default=None, help="ресурс GSC, напр. sc-domain:godspace.github.io")
    parser.add_argument("--sites", action="store_true", help="список доступных ресурсов")
    parser.add_argument("--dims", default="query", help="измерения через запятую (query,page,...)")
    parser.add_argument("--days", type=int, default=28, help="длина периода, дней (по умолчанию 28)")
    parser.add_argument("--start", default=None, help="начало периода, YYYY-MM-DD")
    parser.add_argument("--end", default=None, help="конец периода, YYYY-MM-DD")
    parser.add_argument("--lag", type=int, default=2, help="отступ от сегодня, дней (задержка GSC)")
    parser.add_argument("--limit", type=int, default=100, help="строк в ответе API")
    parser.add_argument("--print-rows", type=int, default=15, help="сколько строк печатать в консоль")
    parser.add_argument("--type", default="web", help="тип поиска: web, image, video, news, discover")
    parser.add_argument("--sitemaps", action="store_true", help="список sitemap ресурса")
    parser.add_argument("--submit", default=None, help="отправить sitemap (URL)")
    parser.add_argument("--inspect", default=None, help="инспекция URL")
    args = parser.parse_args()

    token = get_token()
    if args.sites:
        return cmd_sites(token)
    if args.sitemaps or args.submit:
        return cmd_sitemaps(args, token)
    if args.inspect:
        return cmd_inspect(args, token)
    return cmd_report(args, token)


if __name__ == "__main__":
    sys.exit(main())
