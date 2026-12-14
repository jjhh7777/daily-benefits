#!/usr/bin/env python3
"""data/events.json 형식 검사.

사용법:
    python3 scripts/validate_events.py [data/events.json]

검사 항목:
  - JSON 파싱, 최상위 키, events 배열
  - 항목별 필수 필드와 값 형식(카테고리, 날짜, https URL)
  - id 중복
  - 개인정보로 보이는 문자열(휴대전화 번호, 이메일 주소) 포함 여부
  - 마감이 지난 항목 수(경고)

종료 코드: 문제가 있으면 1, 없으면 0.
"""
from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

REQUIRED = ["id", "title", "org", "category", "prize", "deadline", "url"]
CATEGORIES = {"survey", "benefit"}
KST = timezone(timedelta(hours=9))
PHONE = re.compile(r"01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}")
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
ISO = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$")


def main(path: str) -> int:
    errors: list[str] = []
    warnings: list[str] = []

    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        print(f"ERROR  JSON을 읽지 못했습니다: {exc}")
        return 1

    if not isinstance(data, dict) or not isinstance(data.get("events"), list):
        print("ERROR  최상위에 events 배열이 없습니다.")
        return 1
    if not data.get("updatedAt"):
        warnings.append("updatedAt 이 비어 있습니다.")

    seen: dict[str, int] = {}
    expired = 0
    now = datetime.now(KST)

    for i, ev in enumerate(data["events"]):
        where = f"events[{i}]"
        if not isinstance(ev, dict):
            errors.append(f"{where}: 객체가 아닙니다.")
            continue
        label = ev.get("id") or where

        for key in REQUIRED:
            if key not in ev or ev[key] in ("", None) and key != "deadline":
                errors.append(f"{label}: 필수 필드 '{key}' 가 없습니다.")

        if ev.get("id"):
            if ev["id"] in seen:
                errors.append(f"{label}: id 가 events[{seen[ev['id']]}] 와 중복됩니다.")
            else:
                seen[ev["id"]] = i

        if ev.get("category") not in CATEGORIES:
            errors.append(f"{label}: category 는 survey 또는 benefit 이어야 합니다.")

        dl = ev.get("deadline")
        if dl is not None:
            if not isinstance(dl, str) or not ISO.match(dl):
                errors.append(f"{label}: deadline 형식이 ISO(+09:00)가 아닙니다: {dl!r}")
            else:
                try:
                    dt = datetime.fromisoformat(dl.replace("Z", "+00:00"))
                    if dt < now:
                        expired += 1
                except ValueError:
                    errors.append(f"{label}: deadline 을 해석할 수 없습니다: {dl!r}")

        for key in ("url", "applyUrl"):
            value = ev.get(key)
            if value is None:
                continue
            if not isinstance(value, str) or not value.startswith("https://"):
                errors.append(f"{label}: {key} 는 https 주소여야 합니다: {value!r}")

        for key in ("title", "org", "prize"):
            if ev.get(key) and not isinstance(ev[key], str):
                errors.append(f"{label}: {key} 는 문자열이어야 합니다.")

        # URL 은 숫자가 길게 이어져 오탐이 나므로, 사람이 읽는 텍스트만 검사한다.
        text_fields = ["title", "org", "prize", "target", "announce", "note", "region"]
        text_fields += [c for c in (ev.get("conditions") or []) if isinstance(c, str)]
        blob = " ".join(str(ev.get(k, "")) for k in text_fields)
        if PHONE.search(blob):
            errors.append(f"{label}: 휴대전화 번호로 보이는 값이 있습니다(개인정보 금지).")
        if EMAIL.search(blob):
            errors.append(f"{label}: 이메일 주소로 보이는 값이 있습니다(개인정보 금지).")

    if expired:
        warnings.append(f"마감이 지난 항목 {expired}건 — 화면에는 나오지 않지만 정리를 권합니다.")

    for w in warnings:
        print(f"WARN   {w}")
    for e in errors:
        print(f"ERROR  {e}")

    live = len(data["events"]) - expired
    print(f"\n{len(data['events'])}개 항목 · 진행 중 {live}개 · 오류 {len(errors)} · 경고 {len(warnings)}")
    return 1 if errors else 0


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else "data/events.json"
    sys.exit(main(target))
