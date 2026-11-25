#!/usr/bin/env bash
# 変更があれば自動でコミットして GitHub に送る（Claude Code の作業が終わるたびに実行される）
cd "$(dirname "$0")/.." || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -q -m "自動保存 $(date '+%Y-%m-%d %H:%M')" || exit 0
fi
# まだ送っていないコミットがあれば送る（ネットにつながっていなければ次回また試す）
if git remote get-url origin >/dev/null 2>&1; then
  if [ -n "$(git log --oneline @{u}..HEAD 2>/dev/null)" ] || ! git rev-parse @{u} >/dev/null 2>&1; then
    git push -q -u origin HEAD >/dev/null 2>&1 || true
  fi
fi
exit 0
