from typing import List

from app.schemas.common import BillItemIn


def rule_duplicate_items(items: List[BillItemIn]) -> List[dict]:
    seen = {}
    flags = []
    for item in items:
        key = item.description.lower()
        if key in seen:
            flags.append({"rule": "duplicate", "detail": f"Duplicate charge for {item.description}"})
        else:
            seen[key] = True
    return flags


def rule_high_price(items: List[BillItemIn], threshold: float = 10000.0) -> List[dict]:
    flags = []
    for item in items:
        if item.total_price > threshold:
            flags.append({"rule": "high_price", "detail": f"{item.description} costs {item.total_price}"})
    return flags


def rule_irrelevant(items: List[BillItemIn]) -> List[dict]:
    flags = []
    for item in items:
        if any(word in item.description.lower() for word in ["gift", "misc", "snack"]):
            flags.append({"rule": "irrelevant", "detail": f"Irrelevant item: {item.description}"})
    return flags


def run_rules(items: List[BillItemIn]) -> List[dict]:
    flags: List[dict] = []
    for func in (rule_duplicate_items, rule_high_price, rule_irrelevant):
        flags.extend(func(items))
    return flags
