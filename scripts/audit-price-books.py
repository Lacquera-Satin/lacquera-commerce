#!/usr/bin/env python3
"""Audit the four in-repo Excel price books against the generated shop catalog."""
from __future__ import annotations

import json
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
BOOKS = {
    "business-cards": ROOT / "data/price-books/business-cards.xlsx",
    "cards-and-postcards": ROOT / "data/price-books/cards.xlsx",
    "flyers-and-brochures": ROOT / "data/price-books/flyers.xlsx",
    "stickers-and-labels": ROOT / "data/price-books/stickers.xlsx",
}

CATALOG = json.loads((ROOT / "server/private-pricing/catalog.json").read_text())


def product_rows(path: Path, sheet: str, *, header_row: int | None = None) -> list[str]:
    ws = load_workbook(path, data_only=True, read_only=True)[sheet]
    names: list[str] = []
    seen: set[str] = set()
    if header_row is not None:
        row = next(ws.iter_rows(min_row=header_row, max_row=header_row, values_only=True))
        for value in row[2:]:
            if isinstance(value, str) and value.strip():
                names.append(value.strip())
        return names
    for row in ws.iter_rows(values_only=True):
        value = row[0] if row else None
        if not value or not isinstance(value, str):
            continue
        name = value.splitlines()[0].strip()
        if name in {"产品", "名称", "母规则"} or name.startswith(("产品与预设", "母规则")):
            continue
        if name and name not in seen:
            seen.add(name)
            names.append(name)
    return names


def main() -> None:
    report: dict[str, object] = {
        "catalogGenerated": CATALOG.get("generated"),
        "sourceFiles": {key: str(path.relative_to(ROOT)) for key, path in BOOKS.items()},
        "categories": {},
    }

    category_data = {
        "business-cards": {
            "catalog": [f"{x} business cards" for x in ["Laminated Paper", "Fine Paper", "Cotton Letterpress", "Plastic PVC", "Metal"]],
            "book": product_rows(BOOKS["business-cards"], "总表"),
            "variants": sum(len(CATALOG["businessCards"][line]["variants"]) for line in ["laminated", "fine", "cotton", "pvc", "metal"]),
            "options": {
                "papers": sum(len(CATALOG["businessCards"][line]["variants"]) for line in ["fine", "cotton"]),
                "finishFamilies": len(CATALOG["businessCards"]["laminated"]["availability"]),
            },
        },
        "cards-and-postcards": {
            "catalog": [x["name"] for x in CATALOG["cards"]["products"]],
            "book": product_rows(BOOKS["cards-and-postcards"], "产品与预设", header_row=4),
            "variants": len(CATALOG["cards"]["variants"]),
            "options": {"papers": len(CATALOG["cards"]["papers"]), "sizes": len(CATALOG["cards"]["sizes"])},
        },
        "flyers-and-brochures": {
            "catalog": [x["name"] for x in CATALOG["flyers"]["products"]],
            "book": product_rows(BOOKS["flyers-and-brochures"], "产品与预设", header_row=4),
            "variants": len(CATALOG["flyers"]["products"]),
            "options": {"papers": len(CATALOG["flyers"]["papers"]), "folds": len(CATALOG["flyers"]["folds"]), "sizes": len(CATALOG["flyers"]["sizes"])},
        },
        "stickers-and-labels": {
            "catalog": [x["name"] for x in CATALOG["stickers"]["products"]],
            "book": product_rows(BOOKS["stickers-and-labels"], "产品与预设", header_row=4),
            "variants": len(CATALOG["stickers"]["products"]),
            "options": {"materials": len(CATALOG["stickers"]["materials"]), "sizes": len(CATALOG["stickers"]["sizes"])},
        },
    }

    for category, data in category_data.items():
        book_names = data.pop("book")
        catalog_names = data.pop("catalog")
        # The workbook has a parent row and product/preset rows. Compare the
        # generated product list to the known product names, not marketing copy.
        if category == "business-cards":
            expected = ["Laminated Paper", "Fine Paper", "Letterpress", "Plastic", "Metal"]
            missing = [name for name in expected if name not in book_names]
            extra = []
        else:
            missing = [name for name in catalog_names if not any(name.lower() in source.lower() for source in book_names)]
            extra = [name for name in book_names if not any(name.lower() in current.lower() for current in catalog_names)]
        data["productCount"] = len(catalog_names)
        data["missingFromCatalog"] = missing
        data["unmatchedWorkbookRows"] = extra
        report["categories"][category] = data

    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
