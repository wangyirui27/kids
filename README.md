# 少儿启蒙（Kids Island）

iOS WKWebView 壳 + H5 闯关（英语地图 / 数学小桌）。
Bundle ID：`com.modelisms.kids`

## 产品 / 技术文档（2026-08-13）

| 入口 | 路径 |
|------|------|
| 产品总入口 | [`docs/PRODUCT.md`](docs/PRODUCT.md) |
| 技术总入口 | [`docs/TECH.md`](docs/TECH.md) |
| Codegraphy | [`docs/codegraphy.md`](docs/codegraphy.md) |
| 工程矩阵 00–12 | [`docs/graphify-team/README.md`](docs/graphify-team/README.md) |
| Graphify 图 | [`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md) · [`graphify-out/graph.html`](graphify-out/graph.html) |

生产真相：根目录 `index.html`+`script.js`+`style.css`；`npm start` → `backend/` 同端口静态+`/api/*`。学习同步 **`PUT /api/learning/state`**（无 upsert）。

## 快速开始（Web）

```bash
npm ci
npm ci --prefix backend
npm ci --prefix apps/backend
npm ci --prefix apps/frontend
npm test
# 静态预览：用任意静态服务器打开仓库根目录 index.html
```

## iOS / TestFlight

- **总交接（给接手 AI / 全量现状）** → [`docs/handoff-testflight-full-2026-08-07.md`](docs/handoff-testflight-full-2026-08-07.md)
- 开发人员交接（打包用） → [`docs/dev-handoff-testflight.md`](docs/dev-handoff-testflight.md)
- 签名/上传环境变量 → [`docs/testflight-secrets.md`](docs/testflight-secrets.md)
- ASC / TestFlight 表单草稿 → [`docs/testflight-asc-form.md`](docs/testflight-asc-form.md)
- 工程清单 → [`docs/testflight-checklist.md`](docs/testflight-checklist.md)
- 内测冒烟 → [`docs/testflight-smoke.md`](docs/testflight-smoke.md)
- 技术同事接手 issue 模板 → [`.github/ISSUE_TEMPLATE/testflight-handoff.yml`](.github/ISSUE_TEMPLATE/testflight-handoff.yml)

```bash
git clone https://github.com/wangyirui27/baby-chuangguan.git
cd baby-chuangguan
git fetch --all --tags
git checkout <verified_commit>   # 用 handoff issue / TESTFLIGHT_HANDOFF_CARD 的 SHA，不要盲传最新 main
npm ci
npm ci --prefix backend
npm ci --prefix apps/backend
npm ci --prefix apps/frontend
bash tools/ship-testflight.sh --static-check
bash tools/pack-app-www.sh /tmp/kids-www-check
npm run testflight:preflight
npm run testflight:verify-handoff
npm run probe:asset-packs -- --dry-run  # 可选：只列 OSS 样本 URL，不联网
open ios/BabyEnglishIsland.xcodeproj
# 或装好 Xcode + Team 后：
# DEVELOPMENT_TEAM=你的ID ALLOW_PROVISIONING_UPDATES=1 bash tools/ship-testflight.sh --upload
# 重复传同版本时：把 <next-build> 设为高于 ASC 已有构建号的正整数
# DEVELOPMENT_TEAM=你的ID ALLOW_PROVISIONING_UPDATES=1 BUILD_NUMBER=<next-build> bash tools/ship-testflight.sh --upload
```

`.github/workflows/testflight-preflight.yml` 已启用无凭据 CI，push / PR 会跑同一套内容包、H5、壳工程交接门禁。它只证明 GitHub clean checkout 预检通过；Archive / Upload 仍必须由有完整 Xcode + Apple Developer Team 的技术同事执行。
`docs/testflight-github-actions-template.yml` 保留为源模板；需要重建时运行 `bash tools/enable-testflight-workflow.sh`。提交 workflow 文件仍需要 GitHub 凭据带 `workflow` scope。
技术同事接手时可用 GitHub 的 `TestFlight upload handoff` issue 模板填写 commit、Actions 绿勾、Archive/Upload 和真机冒烟结果；Issue 里不要填写任何 Apple 凭据或 Team ID。

`npm run testflight:verify-handoff` 会从当前已提交 HEAD 克隆一个干净副本、重装四处依赖并跑 `npm run testflight:preflight`，用于验证技术同事通过 GitHub 接手时不会缺文件。需要直接验远端固定提交时可用：`HANDOFF_CLONE_SOURCE=https://github.com/wangyirui27/baby-chuangguan.git HANDOFF_EXPECTED_SHA=<verified_commit> npm run testflight:verify-handoff`。
预检成功会输出 `TESTFLIGHT_HANDOFF_CARD`；Actions Summary 会生成 commit / run / 版本证据，`testflight-readiness-<sha>` artifact JSON 也内含可直接复制的 `handoffCard`，以及可填 issue 的 `handoffIssue`（标题/模板/run/artifact/命令/清单/密钥边界）。提取 artifact：Actions 绿 run → Artifacts → 下载 `testflight-readiness-<sha>`，或 `gh run download <run_id> -n testflight-readiness-<sha>` 后执行 `node -e "const r=require('./testflight-readiness.json'); console.log(r.handoffCard); console.log(JSON.stringify(r.handoffIssue,null,2))"`。
数学 story 31 条是包内离线资源，不走 `asset-packs.json` / OSS；OSS 抽检只覆盖海岛/沙漠 L11–200。

`DEVELOPMENT_TEAM=你的ID ALLOW_PROVISIONING_UPDATES=1 bash tools/ship-testflight.sh --upload`；或本地复制 `ios/Config/Team.xcconfig.example` 为 ignored 的 `ios/Config/Team.xcconfig` 后填 Team。若已配置 ASC API Key，脚本会自动允许 provisioning updates，可不显式设置。生产 API 写入 `ios/BabyEnglishIsland/shell-config.json` 的 `apiBase`（HTTPS，无尾 `/`）。内容内测 `apiBase` 可空，`allowLocalMockLogin=true` 只用于通过强制登录门，不授予 VIP。
TestFlight 默认 `TEMP_LOCAL_FULL_ACCESS=false`，本地壳不会绕过 11 关以后的付费墙。

## 后端

见 `backend/README.md`。密钥只用 `backend/.env`（参考 `.env.example`），**不要提交 `.env`**。

## 仓库约定

- 不提交：`.env`、本地 `data/*.json`、截图、AI 中间态（`_gen` / `_dreamina-raw`）、付费课全量 mp4
- 进 TF 包：runtime + 海岛/沙漠 L01–10 + 数学 story 31 条（见 `tools/pack-app-www.sh`）
