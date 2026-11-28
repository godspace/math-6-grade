"""Выгрузка отчётов Яндекс.Метрики (и Вебмастера, если хватает доступов) в CSV.

Токен: `.secrets/yandex.txt` (одна строка, OAuth-токен приложения «Для доступа к API»).
Запуск:  python -X utf8 tools/metrics_fetch.py --days 90
        python -X utf8 tools/metrics_fetch.py --days 90 --webmaster

Пишет файлы в `_reports/` (в .gitignore): utf-8-sig, разделитель `,`, без pandas.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import sys
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
TOKEN_FILE = ROOT / ".secrets" / "yandex.txt"
OUT_DIR = ROOT / "_reports"

COUNTER = 106746549
HOST_ID = "https:godspace.github.io:443"
METRIKA = "https://api-metrika.yandex.net"
WEBMASTER = "https://api.webmaster.yandex.net/v4"

# Человекочитаемые подписи метрик (в CSV шапка на русском, как в интерфейсе Метрики).
METRIC_TITLES = {
    "ym:s:visits": "Визиты",
    "ym:s:users": "Посетители",
    "ym:s:bounceRate": "Отказы, %",
    "ym:s:avgVisitDurationSeconds": "Время на сайте, с",
    "ym:s:pageDepth": "Глубина просмотра",
    "ym:s:pageviews": "Просмотры",
}

DIM_TITLES = {
    "ym:s:lastsignTrafficSource": "Источник",
    "ym:s:lastsignSearchEngine": "Поисковая система",
    "ym:s:startURLPath": "Страница входа",
    "ym:s:deviceCategory": "Устройство",
    "ym:s:searchPhrase": "Поисковая фраза",
    "ym:s:referalSource": "Сайт-источник",
    "ym:s:date": "Дата",
}

DIMENSIONS = [d for d in DIM_TITLES if d != "ym:s:referalSource"]
BASE_METRICS = list(METRIC_TITLES)


def read_token() -> str:
    if not TOKEN_FILE.exists():
        sys.exit(f"Нет файла с токеном: {TOKEN_FILE}")
    token = TOKEN_FILE.read_text(encoding="utf-8").strip()
    if not token:
        sys.exit(f"Файл с токеном пуст: {TOKEN_FILE}")
    return token


def get(url: str, headers: dict, **params) -> requests.Response:
    resp = requests.get(url, headers=headers, params=params or None, timeout=90)
    return resp


def api_error(resp: requests.Response) -> str:
    try:
        data = resp.json()
    except ValueError:
        return resp.text[:200]
    return f"{data.get('error_code', '')} {data.get('error_message', data)}".strip()


def metrika_headers(token: str) -> dict:
    return {"Authorization": f"OAuth {token}", "Content-Type": "application/x-yametrika+json"}


def metrika_rows(
    token: str,
    dimension: str,
    metrics: list[str],
    date1: str,
    date2: str,
    limit: int = 10000,
    titles: dict | None = None,
    filters: str | None = None,
):
    """Один отчёт stat/v1/data: возвращает (шапка, строки, итоги)."""
    titles = titles or METRIC_TITLES
    resp = get(
        f"{METRIKA}/stat/v1/data",
        metrika_headers(token),
        ids=COUNTER,
        dimensions=dimension,
        metrics=",".join(metrics),
        date1=date1,
        date2=date2,
        accuracy="full",
        lang="ru",
        limit=limit,
        filters=filters,
        sort="-" + metrics[0],
    )
    if resp.status_code != 200:
        raise RuntimeError(f"stat/v1/data {dimension}: {resp.status_code} {api_error(resp)}")
    data = resp.json()
    header = [DIM_TITLES.get(dimension, dimension)] + [titles.get(m, m) for m in metrics]
    rows = []
    for item in data.get("data", []):
        name = (item.get("dimensions") or [{}])[0].get("name") or "(не определено)"
        rows.append([name] + list(item.get("metrics") or []))
    return header, rows, list(data.get("totals") or [])


def write_csv(name: str, header: list, rows: list, totals: list | None = None) -> Path:
    OUT_DIR.mkdir(exist_ok=True)
    path = OUT_DIR / name
    with path.open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.writer(fh, delimiter=";")
        writer.writerow(header)
        if totals:
            writer.writerow(["ИТОГО"] + totals)
        writer.writerows(rows)
    return path


def metrika_goals(token: str) -> list[dict]:
    resp = get(f"{METRIKA}/management/v1/counter/{COUNTER}/goals", metrika_headers(token))
    if resp.status_code != 200:
        print(f"  цели: {resp.status_code} {api_error(resp)}", flush=True)
        return []
    return resp.json().get("goals", [])


def fetch_metrika(token: str, date1: str, date2: str) -> None:
    print(f"Метрика {COUNTER}, период {date1}..{date2}", flush=True)
    for dimension in DIMENSIONS:
        try:
            header, rows, totals = metrika_rows(token, dimension, BASE_METRICS, date1, date2)
        except RuntimeError as err:
            print(f"  {dimension}: {err}", flush=True)
            continue
        path = write_csv(f"metrika_{dimension.split(':')[-1]}.csv", header, rows, totals)
        print(f"  {path.name}: строк {len(rows)}", flush=True)

    try:
        header, rows, totals = metrika_rows(
            token,
            "ym:s:referalSource",
            BASE_METRICS,
            date1,
            date2,
            filters="ym:s:lastsignTrafficSource=='referral'",
        )
    except RuntimeError as err:
        print(f"  referalSource: {err}", flush=True)
    else:
        path = write_csv("metrika_referalSource.csv", header, rows, totals)
        print(f"  {path.name}: строк {len(rows)}", flush=True)

    goals = metrika_goals(token)
    print(f"  целей в счётчике: {len(goals)}", flush=True)
    if goals:
        metrics, titles = [], {}
        for goal in goals:
            gid, gname = goal["id"], goal.get("name") or str(goal["id"])
            metrics += [f"ym:s:goal{gid}reaches", f"ym:s:goal{gid}conversionRate"]
            titles[f"ym:s:goal{gid}reaches"] = f"Достижения «{gname}»"
            titles[f"ym:s:goal{gid}conversionRate"] = f"Конверсия «{gname}», %"
        header, rows, totals = metrika_rows(
            token, "ym:s:startURLPath", metrics, date1, date2, titles=titles
        )
        path = write_csv("metrika_goals.csv", header, rows, totals)
        print(f"  {path.name}: строк {len(rows)}", flush=True)


QUERY_INDICATORS = ["TOTAL_SHOWS", "TOTAL_CLICKS", "AVG_SHOW_POSITION", "AVG_CLICK_POSITION"]


def week_windows(date1: str, date2: str) -> list[tuple[str, str]]:
    """Вебмастер отдаёт запросы окнами не длиннее недели — режем период на недели."""
    start = dt.date.fromisoformat(date1)
    end = dt.date.fromisoformat(date2)
    windows = []
    while end >= start:
        begin = max(start, end - dt.timedelta(days=6))
        windows.append((begin.isoformat(), end.isoformat()))
        end = begin - dt.timedelta(days=1)
    return windows


def query_week(url: str, headers: dict, begin: str, end: str) -> list[dict]:
    """Все запросы одного недельного окна (с постраничной догрузкой)."""
    items, limit = [], 500
    while True:
        resp = get(
            url,
            headers,
            order_by="TOTAL_SHOWS",
            query_indicator=QUERY_INDICATORS,
            device_type_indicator="ALL",
            date_from=begin,
            date_to=end,
            limit=limit,
            offset=len(items),
        )
        if resp.status_code != 200:
            raise RuntimeError(f"{resp.status_code} {api_error(resp)}")
        page = resp.json().get("queries", [])
        items += page
        if len(page) < limit:
            return items


def webmaster_headers(token: str) -> dict:
    return {"Authorization": f"OAuth {token}"}


def webmaster_user_id(token: str) -> str | None:
    resp = get(f"{WEBMASTER}/user/", webmaster_headers(token))
    if resp.status_code != 200:
        print(f"  Вебмастер user: {resp.status_code} {api_error(resp)}", flush=True)
        return None
    return str(resp.json().get("user_id"))


def fetch_webmaster(token: str, date1: str, date2: str) -> None:
    """Вебмастер: запросы по хосту с показами/кликами/позициями + история индексирования."""
    print(f"Вебмастер {HOST_ID}, период {date1}..{date2}", flush=True)
    uid = webmaster_user_id(token)
    if not uid:
        return
    headers = webmaster_headers(token)
    url = f"{WEBMASTER}/user/{uid}/hosts/{HOST_ID}/search-queries/popular"

    windows = week_windows(date1, date2)
    agg: dict[str, dict] = {}
    week_rows = []
    for begin, end in windows:
        try:
            items = query_week(url, headers, begin, end)
        except RuntimeError as err:
            print(f"  запросы {begin}..{end}: {err}", flush=True)
            if "403" in str(err):
                print("  → в приложении OAuth не хватает доступа Вебмастера (scope COMMON)", flush=True)
                return
            continue
        shows = clicks = 0.0
        for item in items:
            text = (item.get("query_text") or "").strip().lower()
            if not text:
                continue
            ind = item.get("indicators") or {}
            cur = agg.setdefault(
                text,
                {"shows": 0.0, "clicks": 0.0, "pos_show": 0.0, "pos_click": 0.0},
            )
            w_shows = float(ind.get("TOTAL_SHOWS") or 0)
            w_clicks = float(ind.get("TOTAL_CLICKS") or 0)
            cur["shows"] += w_shows
            cur["clicks"] += w_clicks
            cur["pos_show"] += float(ind.get("AVG_SHOW_POSITION") or 0) * w_shows
            cur["pos_click"] += float(ind.get("AVG_CLICK_POSITION") or 0) * w_clicks
            shows += w_shows
            clicks += w_clicks
        week_rows.append([f"{begin}..{end}", len(items), int(shows), int(clicks)])

    rows = []
    for text, cur in agg.items():
        shows, clicks = cur["shows"], cur["clicks"]
        rows.append(
            [
                text,
                int(shows),
                int(clicks),
                round(clicks / shows * 100, 1) if shows else 0,
                round(cur["pos_show"] / shows, 1) if shows else None,
                round(cur["pos_click"] / clicks, 1) if clicks else None,
            ]
        )
    rows.sort(key=lambda row: (-row[1], -row[2], row[0]))
    path = write_csv(
        "webmaster_queries.csv",
        ["Запрос", "Показы", "Клики", "CTR, %", "Ср. позиция показа", "Ср. позиция клика"],
        rows,
    )
    print(f"  {path.name}: строк {len(rows)}", flush=True)
    path = write_csv(
        "webmaster_queries_weeks.csv",
        ["Неделя", "Запросов", "Показы", "Клики"],
        week_rows,
    )
    live = [row for row in week_rows if row[1]]
    print(f"  {path.name}: строк {len(week_rows)}, недель с данными {len(live)}", flush=True)
    if live:
        print(f"  последняя неделя с данными: {live[0][0]}", flush=True)

    resp = get(
        f"{WEBMASTER}/user/{uid}/hosts/{HOST_ID}/indexing/history/",
        headers,
        date_from=date1,
        date_to=date2,
    )
    if resp.status_code != 200:
        print(f"  индексирование: {resp.status_code} {api_error(resp)}", flush=True)
        return
    indicators = resp.json().get("indicators", {})
    days: dict[str, dict] = {}
    for key, points in indicators.items():
        for point in points or []:
            days.setdefault(point["date"], {})[key] = point["value"]
    keys = sorted({k for day in days.values() for k in day})
    rows = [[date] + [days[date].get(k) for k in keys] for date in sorted(days)]
    path = write_csv("webmaster_indexing.csv", ["Дата"] + keys, rows)
    print(f"  {path.name}: строк {len(rows)}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Выгрузка отчётов Метрики и Вебмастера в CSV")
    parser.add_argument("--days", type=int, default=90, help="глубина периода в днях (по умолчанию 90)")
    parser.add_argument("--webmaster", action="store_true", help="докачать отчёты Вебмастера")
    args = parser.parse_args()

    token = read_token()
    date2 = (dt.date.today() - dt.timedelta(days=1)).isoformat()
    date1 = (dt.date.today() - dt.timedelta(days=args.days)).isoformat()

    fetch_metrika(token, date1, date2)
    if args.webmaster:
        fetch_webmaster(token, date1, date2)
    print(f"Готово: {OUT_DIR}", flush=True)


if __name__ == "__main__":
    main()

