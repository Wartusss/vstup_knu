#!/usr/bin/env python3
                                                     

                                                                         
                                                                                  
   

from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "search-index.json"
IGNORED_DIRS = {"dist", ".git", "node_modules", "artifacts", "tools"}
SPACE_RE = re.compile(r"\s+")


def clean(value: str | None) -> str:
    return SPACE_RE.sub(" ", value or "").strip()


def route_for(file_path: Path) -> str:
    relative = file_path.relative_to(ROOT).as_posix()
    if relative == "index.html":
        return "/"
    return f"/{relative.removesuffix('index.html')}"


def classify(route: str) -> str:
    if route == "/":
        return "home"
    if route == "/vsi-novyny/":
        return "news-listing"
    if route.startswith("/vsi-novyny/"):
        return "news"
    if route == "/zasidannia/":
        return "meeting-listing"
    if route.startswith("/zasidannia/"):
        return "meeting"
    if route in {"/register/", "/reset/", "/vkhid/", "/vkhid/view-remind/"}:
        return "service"
    if route == "/forma-zvorotnoho-zviazku/":
        return "form"
    if route == "/dni-vidkrytykh-dverei/":
        return "event-listing"
    if route.startswith("/study-programs/") or route == "/study-programs/":
        return "catalogue"
    return "page"


def local_url(route: str, href: str) -> str:
    raw = clean(href)
    if not raw:
        return route
    parsed = urlparse(raw)
    if parsed.scheme or raw.startswith(("mailto:", "tel:", "//")):
        return raw
    if raw.startswith("#"):
        return f"{route}{raw}"
    base = f"https://search.local{route}"
    resolved = urljoin(base, raw)
    parsed_resolved = urlparse(resolved)
    return parsed_resolved.path + (f"?{parsed_resolved.query}" if parsed_resolved.query else "") + (
        f"#{parsed_resolved.fragment}" if parsed_resolved.fragment else ""
    )


def first_description(soup: BeautifulSoup, scope) -> str:
    meta = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
    if meta and clean(meta.get("content")):
        return clean(meta.get("content"))
    for paragraph in scope.select("p"):
        text = clean(paragraph.get_text(" ", strip=True))
        if len(text) >= 30:
            return text[:360]
    return ""


def visible_text(scope, *, max_chars: int = 120_000) -> str:
    clone = BeautifulSoup(str(scope), "html.parser")
    for element in clone.select("script, style, noscript, template, svg"):
        element.decompose()
    text = clean(clone.get_text(" ", strip=True))
    return text[:max_chars]


def page_title(soup: BeautifulSoup, route: str) -> str:
    for selector in ("main h1", "h1", "title"):
        node = soup.select_one(selector)
        title = clean(node.get_text(" ", strip=True) if node else "")
        if title:
            return title
    return "Головна" if route == "/" else route.strip("/").replace("-", " ").title()


def add_record(records: list[dict], **record) -> None:
    normalized = {
        "title": clean(record.get("title")),
        "description": clean(record.get("description")),
        "content": clean(record.get("content")),
        "url": clean(record.get("url")),
        "type": clean(record.get("type")) or "page",
    }
    if not normalized["title"] or not normalized["url"]:
        return
    records.append(normalized)


def extract_document_records(soup: BeautifulSoup, route: str, records: list[dict]) -> None:
    for card in soup.select("[data-doc-item]"):
        title_node = card.select_one("h2, h3, .doc-title")
        link = card.select_one("a[href]")
        title = clean(title_node.get_text(" ", strip=True) if title_node else "")
        if not title or not link:
            continue
        description_parts = []
        for selector in ("small", "p", ".doc-category-badge"):
            node = card.select_one(selector)
            value = clean(node.get_text(" ", strip=True) if node else "")
            if value and value not in description_parts:
                description_parts.append(value)
        content = visible_text(card, max_chars=8_000)
        add_record(
            records,
            title=title,
            description=" · ".join(description_parts) or "Документ вступної кампанії КНУ",
            content=content,
            url=local_url(route, link.get("href", "")),
            type="document",
        )


def extract_faq_records(soup: BeautifulSoup, route: str, records: list[dict]) -> None:
    for item in soup.select("[data-faq-item]"):
        title = clean(item.get("data-title"))
        if not title:
            node = item.select_one(".faq-question-title, summary")
            title = clean(node.get_text(" ", strip=True) if node else "")
        content = clean(item.get("data-search")) or visible_text(item, max_chars=16_000)
        preview = item.select_one(".faq-preview-cell")
        description = clean(preview.get_text(" ", strip=True) if preview else "")
        item_id = clean(item.get("id"))
        add_record(
            records,
            title=title,
            description=description or content[:360],
            content=content,
            url=f"{route}#{item_id}" if item_id else route,
            type="faq",
        )


def extract_program_records(soup: BeautifulSoup, route: str, records: list[dict]) -> None:
    year_match = re.search(r"(?:^|/)(?:y-)?(20\d{2})(?:/|$)", route)
    year = year_match.group(1) if year_match else ("2026" if route == "/study-programs/" else "")
    for group in soup.select(".accordion-item[data-program-title]"):
        group_title = clean(group.get("data-program-title"))
        code = clean(group.get("data-program-code"))
        degree = clean(group.get("data-program-degree"))
        rows = group.select("tr.study-program")
        if not rows:
            add_record(
                records,
                title=group_title,
                description=clean(" · ".join(value for value in (code, degree, year) if value)),
                content=visible_text(group, max_chars=24_000),
                url=route,
                type="program",
            )
            continue
        for row in rows:
            first_cell = row.select_one("td")
            second_cell = row.select("td")[-1] if row.select("td") else None
            title = ""
            if first_cell:
                explicit_title = first_cell.select_one(".study-program-title")
                if explicit_title:
                    title = clean(explicit_title.get_text(" ", strip=True))
                else:
                    title_clone = BeautifulSoup(str(first_cell), "html.parser")
                    for element in title_clone.select(
                        "sub, .program-status-row, .study-program-document-actions, .u-hidden"
                    ):
                        element.decompose()
                    title = clean(title_clone.get_text(" ", strip=True))
            title = title or group_title
            variant = clean(row.get("data-variant-source"))
            unit = clean(second_cell.get_text(" ", strip=True) if second_cell else "")
            description = " · ".join(
                value for value in (code, group_title, degree, variant, unit, year) if value
            )
            add_record(
                records,
                title=title,
                description=description[:720],
                content=visible_text(row, max_chars=24_000),
                url=f"{route}#{clean(row.get('id'))}" if clean(row.get('id')) else route,
                type="program",
            )


def build() -> list[dict]:
    records: list[dict] = []
    html_files = sorted(
        path
        for path in ROOT.rglob("index.html")
        if not any(part in IGNORED_DIRS for part in path.relative_to(ROOT).parts)
    )

    for file_path in html_files:
        route = route_for(file_path)
        soup = BeautifulSoup(file_path.read_text(encoding="utf-8"), "html.parser")
        scope = soup.select_one("main") or soup.body or soup
        page_type = classify(route)
        page_content_limit = 30_000 if page_type == "catalogue" or route == "/documents/" else 120_000
        add_record(
            records,
            title=page_title(soup, route),
            description=first_description(soup, scope),
            content=visible_text(scope, max_chars=page_content_limit),
            url=route,
            type=page_type,
        )

        if route == "/documents/":
            extract_document_records(soup, route, records)
        if route == "/faq/":
            extract_faq_records(soup, route, records)
        if route.startswith("/study-programs/") and route != "/study-programs/y-2026/":
            extract_program_records(soup, route, records)

    deduplicated: list[dict] = []
    seen: set[tuple[str, str, str]] = set()
    for record in records:
        key = (record["type"], record["url"], record["title"].casefold())
        if key in seen:
            continue
        seen.add(key)
        deduplicated.append(record)

    return deduplicated


if __name__ == "__main__":
    index = build()
    OUTPUT.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Created {OUTPUT.relative_to(ROOT)} with {len(index)} searchable records.")
