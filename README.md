# 合成 AI 娘 · Merge Pocket

拖动瞄准，松手投放。相同角色碰到一起就会进化。每局从两颗豆包开始，堆过警戒线 1.5 秒后结算。

[直接玩](https://ai-merge-pocket.deed.page/) · [备用入口](https://jyhty.github.io/ai-merge-pocket/)

## 合成与收集

豆包 → GLM → Kimi → Qwen → DeepSeek → Grok → Gemini → Claude → ChatGPT

| 随机掉落 | 豆包 | GLM | Kimi | Qwen |
| --- | ---: | ---: | ---: | ---: |
| 本局首次合出 Qwen 前 | 75% | 25% | 0% | 0% |
| 本局首次合出 Qwen 后 | 40% | 30% | 20% | 10% |

图鉴只记录本局实际投放或合成的角色。查看预告或配方不会点亮头像。确认重开或刷新页面后，九个头像全部变灰；取消重开或暂停会保留本局进度。

## 本地游玩

下载项目并打开 `index.html` 即可游玩。桌面上可以用左右方向键瞄准、空格投放、P 暂停。

## 源码与验证

游戏直接运行仓库根目录的 HTML、CSS 和 JavaScript。物理与掉落规则在 `engine.js`，操作及图鉴在 `game.js`，棋盘绘制在 `renderer.js`，首次合成提示在 `milestones.js`。GitHub Pages 从本仓库的 `main` 根目录发布。

九张头像的小图随网页一起加载，高清 WebP 就绪后自动替换。更新 `assets/avatars` 里的头像后，用装有 Pillow 的 Python 运行 `python tools/embed-avatar-previews.py`，即可同步网页内嵌的小图。

使用 Node.js 可运行以下检查。

```sh
node tests/engine.cjs
node tests/drop-rates.cjs
```

[角色插画来源与许可](ART-CREDITS.md) · [字体许可](assets/fonts/OFL.txt)
