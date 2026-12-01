#!/usr/bin/env python3
# Independent EMV / BR Code parser used to cross-check PixKit output.
# CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) and a straight TLV walk.
# This is a test fixture, not part of the published package.

from __future__ import annotations

import json
import re
import sys


def crc16ccitt(data: str) -> str:
    crc = 0xFFFF
    for ch in data:
        crc ^= ord(ch) << 8
        for _ in range(8):
            if crc & 0x8000:
                crc = ((crc << 1) ^ 0x1021) & 0xFFFF
            else:
                crc = (crc << 1) & 0xFFFF
    return f"{crc:04X}"


def parse_tlv(payload: str) -> list[dict]:
    fields: list[dict] = []
    offset = 0
    templates = {f"{i:02d}" for i in list(range(26, 52)) + [62] + list(range(80, 100))}
    while offset < len(payload):
        if offset + 4 > len(payload):
            raise ValueError(f"truncated TLV at {offset}")
        ident = payload[offset : offset + 2]
        length = int(payload[offset + 2 : offset + 4])
        start = offset + 4
        end = start + length
        if end > len(payload):
            raise ValueError(f"field {ident} overruns at {offset}")
        value = payload[start:end]
        node: dict = {"id": ident, "length": length, "value": value}
        if ident in templates:
            try:
                node["children"] = parse_tlv(value)
            except (ValueError, IndexError):
                pass
        fields.append(node)
        offset = end
    return fields


def child(fields: list[dict], ident: str):
    return next((f for f in fields if f["id"] == ident), None)


def child_val(template, ident: str):
    if not template:
        return None
    kids = template.get("children") or []
    found = child(kids, ident)
    return found["value"] if found else None


def parse_pix(payload: str) -> dict:
    payload = re.sub(r"[ \t]*\n[ \t]*", "", payload.replace("\r\n", "\n")).strip()
    if len(payload) < 8 or payload[-8:-4] != "6304":
        raise ValueError("missing CRC field 63")
    expected = crc16ccitt(payload[:-4])
    crc = payload[-4:]
    fields = parse_tlv(payload)
    account = None
    for field in fields:
        n = int(field["id"])
        if 26 <= n <= 51:
            gui = child_val(field, "00")
            if gui and gui.lower() == "br.gov.bcb.pix":
                account = field
                break
    additional = child(fields, "62")
    by_id = {f["id"]: f["value"] for f in fields}
    return {
        "crc": crc,
        "crcValid": crc.upper() == expected,
        "expectedCrc": expected,
        "payloadFormatIndicator": by_id.get("00"),
        "merchantCategoryCode": by_id.get("52"),
        "transactionCurrency": by_id.get("53"),
        "transactionAmount": by_id.get("54"),
        "countryCode": by_id.get("58"),
        "merchantName": by_id.get("59"),
        "merchantCity": by_id.get("60"),
        "key": child_val(account, "01"),
        "infoAdicional": child_val(account, "02"),
        "url": child_val(account, "25"),
        "txid": child_val(additional, "05"),
    }


if __name__ == "__main__":
    raw = sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read()
    json.dump(parse_pix(raw), sys.stdout, ensure_ascii=False)
    sys.stdout.write("\n")
