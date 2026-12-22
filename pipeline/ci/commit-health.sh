#!/usr/bin/env bash
# 把 pipeline/state/fetch-health.json 的變動直接記進 main（只有這一個檔）。
# 不走 PR：它不是站上資料，只是「從哪天開始抓不到」；放進 PR 沒人 merge，天數就永遠歸零。
# 只有「開始失敗」與「恢復」會改檔，平常沒有 commit。GITHUB_TOKEN 推送不會觸發部署。
set -euo pipefail

FILE="pipeline/state/fetch-health.json"
[[ -e "$FILE" ]] || { echo "無抓取健康度紀錄，略過。"; exit 0; }

git add -- "$FILE"
if git diff --cached --quiet; then
  echo "抓取健康度無變動，略過。"
  exit 0
fi
git config user.name "twdro-pipeline[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit -m "data(pipeline): 更新監看來源抓取狀態"
git pull --rebase --autostash origin main
git push origin HEAD:main
