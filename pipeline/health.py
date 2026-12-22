"""抓取健康度：記錄哪個來源從哪天開始抓不到，連續失敗夠久才告警。

為什麼（2026-12-22）：organizer_articles 與 intl_rules 原本在抓取失敗時會改變指紋，
於是「抓不到」被當成「有變更」開 PR——國際規則那次三份檔案指紋全都沒變，主辦官網那次
更糟，照著 merge 會把已知的文章標題洗成空白。修法是把兩件事拆開：

- 抓取失敗**不進變更偵測**，上一次的狀態原封不動（見 run.run_source）。
- 失敗另外記在 fetch-health.json，連續失敗達門檻天數才讓 workflow 標記失敗。

檔案只記「從哪天開始失敗」，天數用算的：這樣只有「開始失敗」與「恢復」兩個時點會改檔，
不會每天多一個 commit。錯誤訊息也只留第一次的，理由相同。
"""
from __future__ import annotations
import argparse
import datetime
import json
import os
import sys

DEFAULT_HEALTH = "pipeline/state/fetch-health.json"


class FetchHealth:
    def __init__(self, data: dict | None = None) -> None:
        self._data: dict[str, dict[str, dict]] = {k: dict(v) for k, v in (data or {}).items()}

    @classmethod
    def load(cls, path: str) -> "FetchHealth":
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                return cls(json.load(f))
        return cls()

    def update(self, source: str, failures: dict[str, str], today: datetime.date) -> bool:
        """用這一輪的失敗清單（{網址: 錯誤}）更新紀錄，回傳是否有變動。

        不在清單裡的網址＝這輪抓到了（或已不監看），紀錄清掉、天數歸零。
        """
        before = self._data.get(source, {})
        after = {
            url: before.get(url) or {"first_failed_at": today.isoformat(), "error": err[:200]}
            for url, err in failures.items()
        }
        if after == before:
            return False
        if after:
            self._data[source] = after
        else:
            self._data.pop(source, None)
        return True

    def overdue(self, source: str, threshold_days: int, today: datetime.date) -> list[dict]:
        """連續失敗達門檻天數的網址。"""
        out = []
        for url, row in sorted(self._data.get(source, {}).items()):
            days = (today - datetime.date.fromisoformat(row["first_failed_at"])).days
            if days >= threshold_days:
                out.append({"url": url, "days": days, **row})
        return out

    def save(self, path: str) -> None:
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(self._data, f, ensure_ascii=False, indent=2, sort_keys=True)
            f.write("\n")


def main(argv: list[str]) -> int:
    """workflow 最後一步：連續失敗達門檻就 exit 1，讓 workflow 標記失敗並寄通知。"""
    p = argparse.ArgumentParser(description="檢查監看來源是否連續抓取失敗")
    p.add_argument("--source", required=True)
    p.add_argument("--days", type=int, required=True, help="連續失敗幾天才告警")
    p.add_argument("--health", default=DEFAULT_HEALTH)
    args = p.parse_args(argv)
    rows = FetchHealth.load(args.health).overdue(args.source, args.days, datetime.date.today())
    for r in rows:
        print(f"::error::[{args.source}] 連續 {r['days']} 天抓不到 {r['url']}"
              f"（自 {r['first_failed_at']}：{r['error']}）")
    if not rows:
        print(f"[{args.source}] 沒有連續失敗達 {args.days} 天的來源。")
    return 1 if rows else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
