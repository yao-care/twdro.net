"""賽事公告 adapter：主辦協會與教育機關的公告列表出現新的無人機足球標題，就開 PR 通知人工。

2026-12-22 改寫。原本是盯三個學校公告頁、把擷取到的賽事名稱寫成草稿自動併進 main；
那三頁下架後全是 404，抓取失敗又不出聲，實際上早就沒在監看。改寫後：

- 來源換成會持續更新的官方公告列表，清單在 announcement_sources.yml。
- 抓取、主題篩選、只報新標題、失敗沿用上次，全部沿用 news_watch，不再另寫一套。
- **不再自動產生草稿賽事**，一律走 PR 人審（站規鐵則 1：沒有任何一支可以自動併入 main）。
- 抓取失敗記天數，連續失敗達門檻 workflow 標記失敗（health.py）。
"""
from __future__ import annotations
import os

from pipeline.sources.news_watch import NewsWatch


class EventAnnouncements(NewsWatch):
    name = "event_announcements"
    out_dir = "pipeline/state/announcement-alerts"
    alert_slug = "event-announcements-alert"
    default_config = os.path.join(os.path.dirname(__file__), "announcement_sources.yml")
    track_failures = True
