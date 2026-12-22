import datetime
import json

from pipeline.health import FetchHealth, main

D = datetime.date


def test_first_failure_date_is_kept_and_recovery_clears_it():
    h = FetchHealth()
    assert h.update("s", {"u": "500"}, D(2026, 12, 1)) is True
    # 之後每天失敗、錯誤訊息換了也不改檔（否則每天一個 commit）
    assert h.update("s", {"u": "timeout"}, D(2026, 12, 2)) is False
    assert h.overdue("s", 3, D(2026, 12, 3)) == []
    rows = h.overdue("s", 3, D(2026, 12, 4))
    assert [(r["url"], r["days"]) for r in rows] == [("u", 3)]
    assert h.update("s", {}, D(2026, 12, 5)) is True
    assert h.overdue("s", 0, D(2026, 12, 5)) == []
    # 恢復後再失敗要重新起算
    h.update("s", {"u": "500"}, D(2026, 12, 10))
    assert h.overdue("s", 3, D(2026, 12, 11)) == []


def test_sources_do_not_affect_each_other():
    h = FetchHealth()
    h.update("a", {"u": "x"}, D(2026, 12, 1))
    h.update("b", {}, D(2026, 12, 9))
    assert len(h.overdue("a", 3, D(2026, 12, 9))) == 1


def test_cli_fails_only_past_threshold(tmp_path, capsys):
    p = tmp_path / "h.json"
    args = ["--source", "s", "--days", "3", "--health", str(p)]
    assert main(args) == 0                                  # 沒有紀錄檔
    old = (D.today() - datetime.timedelta(days=5)).isoformat()
    p.write_text(json.dumps({"s": {"u": {"first_failed_at": old, "error": "500"}}}), encoding="utf-8")
    assert main(args) == 1
    assert "::error::" in capsys.readouterr().out
