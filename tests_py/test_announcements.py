import json

from pipeline.run import _load_source, run_source
from pipeline.sources.announcements import EventAnnouncements

CFG = """sources:
  - label: 協會
    mode: json
    url: https://api.example/news
    items: data.items
    embed: content
    title: news_title
    link: https://example/news/{id}
    skip_re: news/9$
  - label: 教育網
    mode: json
    url: https://edu.example/list
    title: subject
    link: https://edu.example/news/{uuid}
  - label: 部
    mode: rss
    url: https://moe.example/rss
"""


class Res:
    def __init__(self, body):
        self._b = body
        self.content = body.encode("utf-8")
        self.text = body
        self.headers = {"Content-Type": "application/json; charset=utf-8"}

    def raise_for_status(self):
        if self._b == "FAIL":
            raise RuntimeError("403")

    def json(self):
        return json.loads(self._b)


def _news(*titles):
    return json.dumps({"data": {"items": [
        {"id": i, "content": json.dumps({"news_title": t})} for i, t in enumerate(titles)]}})


def _setup(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    (tmp_path / "c.yml").write_text(CFG, encoding="utf-8")
    pages = {
        "https://api.example/news": _news("第一屆無人機足球公開賽", "會員大會"),
        "https://edu.example/list": json.dumps([{"uuid": "u1", "subject": "無人機競賽得獎隊伍"}]),
        "https://moe.example/rss": "<rss><channel><item><title>無關新聞</title><link>x</link></item></channel></rss>",
    }
    monkeypatch.setattr("requests.get", lambda u, **k: Res(pages[u]))

    def run():
        c, changed = run_source(EventAnnouncements("c.yml"), "m.json", lambda _t: [], "h.json")
        return changed
    return pages, run


def _alert(tmp_path):
    import yaml
    return yaml.safe_load((tmp_path / "pipeline/state/announcement-alerts/event-announcements-alert.yml")
                          .read_text(encoding="utf-8"))


def test_reports_new_titles_with_public_links_and_result_flag(tmp_path, monkeypatch):
    pages, run = _setup(tmp_path, monkeypatch)
    assert run() is True
    d = _alert(tmp_path)
    assert {(i["title"], i["link"]) for i in d["new_items"]} == {
        ("第一屆無人機足球公開賽", "https://example/news/0"),
        ("無人機競賽得獎隊伍", "https://edu.example/news/u1")}
    assert [i["title"] for i in d["results_candidates"]] == ["無人機競賽得獎隊伍"]
    assert run() is False
    pages["https://api.example/news"] = _news("第一屆無人機足球公開賽", "會員大會", "第二屆無人機足球公開賽")
    assert run() is True
    assert [i["title"] for i in _alert(tmp_path)["new_items"]] == ["第二屆無人機足球公開賽"]


def test_failure_is_recorded_not_reported_as_change(tmp_path, monkeypatch):
    """舊版三個來源頁全 404 卻一聲不吭；失敗現在要留紀錄，但不能變成「有新公告」。"""
    pages, run = _setup(tmp_path, monkeypatch)
    run()
    ok = pages["https://api.example/news"]
    pages["https://api.example/news"] = "FAIL"
    assert run() is False
    assert "403" in json.load(open("h.json", encoding="utf-8"))["event_announcements"]["協會"]["error"]
    pages["https://api.example/news"] = ok
    assert run() is False
    assert json.load(open("h.json", encoding="utf-8")) == {}


def test_changed_json_shape_counts_as_failure(tmp_path, monkeypatch):
    pages, run = _setup(tmp_path, monkeypatch)
    run()
    pages["https://api.example/news"] = json.dumps({"data": {}})
    assert run() is False
    assert "協會" in json.load(open("h.json", encoding="utf-8"))["event_announcements"]


def test_load_source_and_shipped_config(monkeypatch):
    monkeypatch.delenv("ANNOUNCEMENT_SOURCES_CONFIG", raising=False)
    src = _load_source("event_announcements")
    assert isinstance(src, EventAnnouncements)
    rows = src._sources()
    assert len(rows) >= 3
    assert all(r["title"] and r["link"] for r in rows if r["mode"] == "json")
    # 新聞監看不記失敗天數（限流是常態）；公告監看要記
    assert not hasattr(_load_source("news_watch"), "failures")


def test_skip_re_excludes_articles(tmp_path, monkeypatch):
    pages, run = _setup(tmp_path, monkeypatch)
    pages["https://api.example/news"] = json.dumps({"data": {"items": [
        {"id": 9, "content": json.dumps({"news_title": "無人機足球人物專訪"})}]}})
    run()
    assert "人物專訪" not in str(_alert(tmp_path))
