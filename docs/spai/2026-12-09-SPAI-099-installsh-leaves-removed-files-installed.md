---
type: Todo
title: "install.sh leaves removed files installed"
timestamp: 2026-12-09 15:49:33
status: todo
source: claude-code
tags: [review, bug, install]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "install.sh ponechává odstraněné soubory nainstalované"
---

# SPAI-099: install.sh leaves removed files installed

. install.sh leaves removed files installed @velin-herdr :review:bug:install:

install.sh:36 copies agent/*.mjs without clearing (approval.mjs still installed); a removed or renamed mod or theme stays loaded. uninstall leaves ~/.local/bin/velin-agent{,.cmd}, velin/agent/ and hc templates. README.md:114 says it writes only velin-* files. Fix: clear the target velin files before copying, extend uninstall, correct the README.
