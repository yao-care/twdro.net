import json
import os

from pipeline.run import (
    _load_source, route_intl_alerts, run_source,
    AUTO_PATHS_PATH, PR_PATHS_PATH, PR_BODY_PATH,
)
from pipeline.report import Candidate
from pipeline.scrub import ScrubResult
from pipeline.sources.intl_rules import IntlRules, ALERT_SLUG, DEFAULT_URLS


def _raw(pages: dict) -> bytes:
    return json.dumps(pages).encode("utf-8")


def test_parse_emits_single_alert_with_page_fingerprints():
    raw = _raw({
        "https://a.org/rules": {"hash": "aaa", "ok": True},
        "https://b.org/rulebook.pdf": {"hash": "bbb", "ok": True},
    })
    recs = IntlRules().parse(raw)
    assert len(recs) == 1
    r = recs[0]
    assert r.slug == ALERT_SLUG
    # 規則頁不涉個資 → 不跑 CKIP
    assert r.free_text_fields == []
    urls = [p["url"] for p in r.data["pages"]]
    assert urls == ["https://a.org/rules", "https://b.org/rulebook.pdf"]
    assert r.data["pages"][0]["content_hash"] == "aaa"
    assert "手動" in r.data["note"]


def test_prev_hashes_reads_last_alert(tmp_path):
    alert_dir = tmp_path / "pipeline" / "state" / "intl-alerts"
    alert_dir.mkdir(parents=True)
    (alert_dir / f"{ALERT_SLUG}.yml").write_text(
        "pages:\n"
        "  - url: https://a.org/rules\n    content_hash: oldhash\n",
        encoding="utf-8",
    )
    prev = IntlRules(content_root=str(tmp_path))._prev_hashes()
    assert prev == {"https://a.org/rules": "oldhash"}


def test_load_source_intl_default_and_env(monkeypatch):
    monkeypatch.delenv("INTL_RULE_URLS", raising=False)
    src = _load_source("fai_fida_rules")
    assert isinstance(src, IntlRules)
    assert any("dronesoccer.org" in u for u in src.urls)

    monkeypatch.setenv("INTL_RULE_URLS", "https://x.org/a, https://y.org/b")
    src2 = _load_source("fai_fida_rules")
    assert src2.urls == ["https://x.org/a", "https://y.org/b"]


def test_route_intl_alerts_goes_to_pr_never_auto(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    c = Candidate(slug=ALERT_SLUG,
                  path="pipeline/state/intl-alerts/rule-change-alert.yml",
                  changed=True, scrub=ScrubResult())
    route_intl_alerts([c], "pipeline/state/manifest.json")
    # 官方規則變更一律走 PR，絕不自動併 main
    assert not os.path.exists(AUTO_PATHS_PATH)
    pr_paths = open(PR_PATHS_PATH, encoding="utf-8").read()
    assert "rule-change-alert.yml" in pr_paths
    assert "pipeline/state/manifest.json" in pr_paths     # merge 後收斂變更偵測
    body = open(PR_BODY_PATH, encoding="utf-8").read()
    assert "切勿自動改寫官方規則" in body


def test_default_urls_hold_only_byte_stable_rule_files():
    """監看對象必須是「位元組變＝規則變」的檔案，不是前端框架產生的頁面（2026-08-27）。

    `https://www.dronesoccer.org/dronesoccer/rules` 曾在清單裡兩次觸發假警報：那是
    Next.js SPA，HTML 帶著每次部署都換的 buildId，而 pageProps 是空的——規則內容
    根本不在 HTML 裡，指紋只偵測得到對方重新部署。把它釘死在清單外。
    """
    assert "https://www.dronesoccer.org/dronesoccer/rules" not in DEFAULT_URLS
    assert all(u.rsplit("?", 1)[0].endswith((".pdf", ".svg")) for u in DEFAULT_URLS), DEFAULT_URLS


def test_fida_class40_rulebook_is_watched():
    """站上 rulebooks/fida-2026 引用的那一份必須在監看清單裡（2026-12-22 前漏了它）。"""
    assert "https://www.dronesoccer.org/static/files/Rule-book-1.pdf" in DEFAULT_URLS


def test_failed_page_is_not_a_change_but_real_change_still_alerts(tmp_path, monkeypatch):
    """抓不到 ≠ 規則變了；同時別頁真的變了仍要告警（2026-11 FAI 403 誤報的回歸測試）。"""
    monkeypatch.chdir(tmp_path)
    a, b = "https://a.org/r.pdf", "https://b.org/r.pdf"
    content = {a: b"A1", b: b"B1"}

    class Resp:
        def __init__(self, c): self.content = c
        def raise_for_status(self):
            if self.content is None:
                raise RuntimeError("403")
    monkeypatch.setattr("requests.get", lambda u, **k: Resp(content[u]))

    def run():
        return run_source(IntlRules([a, b]), "m.json", lambda _t: [], "health.json")[1]

    assert run() is True          # 建立基準
    assert run() is False
    content[a] = None
    assert run() is False         # 抓不到：不告警
    assert a in json.load(open("health.json", encoding="utf-8"))["fai_fida_rules"]
    content[b] = b"B2"
    assert run() is True          # 另一頁真的變了：照樣告警
    content[a] = b"A1"
    assert run() is False         # 恢復且內容相同：不告警，失敗紀錄清掉
    assert json.load(open("health.json", encoding="utf-8")) == {}
    content[a] = b"A2"
    assert run() is True


def test_unwatchable_pages_are_listed_but_never_fetched():
    """擋自動讀取的官方頁要標示出來，但不去抓（否則每輪都失敗、每輪都告警）。"""
    from pipeline.sources.intl_rules import UNWATCHABLE
    assert not any("fai.org" in u for u in DEFAULT_URLS)
    d = IntlRules().parse(_raw({"https://a.org/r.pdf": {"hash": "a", "ok": True}}))[0].data
    assert {x["url"] for x in d["unwatchable"]} == set(UNWATCHABLE)
