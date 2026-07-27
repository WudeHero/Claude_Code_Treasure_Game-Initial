---
description: 將此 Vite 專案部署到 GitHub Pages（首次設定與後續重新部署皆適用）
argument-hint: "[GitHub repo 網址，例如 https://github.com/OWNER/REPO]"
allowed-tools: Bash, PowerShell, Read, Write, Edit, Grep, Glob, WebFetch
---

把目前的專案部署到 GitHub Pages。若有提供參數，以它作為 repo 網址：$ARGUMENTS

這份流程是**幂等的**：已經完成的步驟請跳過，不要重複建立或覆蓋。先偵測現況，再只補上缺少的部分。

**無人值守執行**：一路做到底，中途不要為了確認而停下來。所有選擇都用下列預設值，不要問使用者：commit 訊息自行撰寫、repo 名稱取自專案資料夾名稱、可見性 public、分支 `main`。唯一允許中止的情況是**缺少認證**（`gh` 未登入且 remote 也不存在）——那時請明確說明卡在哪裡，其餘步驟能做的先做完。

## 步驟 1 — 偵測現況

平行執行以下檢查，據此決定後面哪些步驟需要做：

```bash
git rev-parse --is-inside-work-tree     # 是否已是 git repo
git remote -v                           # 是否已有 origin
git log --oneline -3                    # 是否已有 commit
ls .github/workflows/                   # 是否已有部署 workflow
```

同時確認 `gh` CLI 的狀態：

```bash
gh --version && gh auth status
```

- **找不到 `gh`**：用 `winget install --id GitHub.cli --exact --silent --accept-source-agreements --accept-package-agreements` 安裝。安裝後 `gh` 會進入系統 PATH，但**目前工作階段的環境變數不會更新**，因此請改用完整路徑 `"C:\Program Files\GitHub CLI\gh.exe"` 呼叫，直到 Claude Code 重新啟動為止。
- **未登入**：請使用者在自己的終端機執行 `gh auth login`（瀏覽器流程）。不要嘗試用 `gh auth login --with-token` 搭配 Git Credential Manager 裡的憑證——GCM 存的 `gho_` token 缺少 `read:org` scope，會被拒絕。
- **`gh` 可用且已登入**：步驟 5、6、7 走自動化路徑。否則走手動路徑，請使用者操作並等待回覆。

## 步驟 2 — Vite base path

GitHub Pages 的專案頁面掛在 `/<repo>/` 子路徑下，若 `base` 仍是 `/`，所有 JS/CSS/圖片都會 404（頁面一片空白）。

[vite.config.ts](vite.config.ts) 應包含 `resolveBase()`，從 CI 提供的 `GITHUB_REPOSITORY` 環境變數推導 base：專案頁面得到 `/<repo>/`，本機開發與 `*.github.io` 主頁 repo 則得到 `/`。**如果已經存在就不要動它**——這樣寫的用意是不必為 repo 改名而修改設定，`npm run dev` 也不受影響。若不存在，依此模式加入，並在函式上方按專案慣例寫一行含輸入／輸出的摘要註解。

## 步驟 3 — GitHub Actions workflow

確認 `.github/workflows/deploy.yml` 存在且內容為：push 到 `main`（外加 `workflow_dispatch`）時 `npm ci` → `npm run build` → 用 `actions/upload-pages-artifact` 上傳 **`./build`**（本專案的 `outDir` 是 `build`，不是預設的 `dist`）→ `actions/deploy-pages` 部署。

必要的 job 權限：`contents: read`、`pages: write`、`id-token: write`；並加上 `concurrency: { group: pages, cancel-in-progress: false }`。

## 步驟 4 — 本機驗證後再推送

推之前先在本機證明 build 會產出正確路徑，不要用 CI 當測試環境：

```powershell
$env:GITHUB_REPOSITORY = "OWNER/REPO"; npm run build
```

然後檢查 `build/index.html` 的 `src`／`href` 是否為 `/REPO/assets/...`。正確才繼續。

## 步驟 5 — commit 與推送

`node_modules/` 與 `build/` 已在 `.gitignore` 中。**不要把 `.claude/settings.json` 或 `.claude/settings.local.json` 納入版控**——它們會累積工作階段專屬的 permission 條目（暫存目錄絕對路徑、一次性 bundle hash），對其他人沒有意義；兩者都已列入 `.gitignore`，若被 stage 就 `git rm --cached`。

若 remote 尚未設定：

- **有 `gh`**：`gh repo create <name> --public --source=. --remote=origin`。repo 名稱預設取專案資料夾名稱，除非參數另有指定；不要為了確認名稱或 public/private 而停下來詢問。
- **沒有 `gh`**：向使用者索取 repo 網址（**請對方建立空的 repo，不要勾選 README/.gitignore**），再 `git remote add origin <url>`，用 `git ls-remote origin` 確認可連線。

接著 `git push -u origin main`。

## 步驟 6 — 啟用 Pages（僅首次）

**有 `gh`**：直接把 Pages 來源設為 Actions，不需要使用者操作。

```bash
gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow
```

若回傳 409（已啟用）則忽略；若原本是 branch 模式，改用 `-X PUT` 更新。設定完成後重跑第一次的 workflow：`gh run rerun <run-id>`（用 `gh run list -L 5` 取得 id）。

**沒有 `gh`**：請使用者前往 `Settings → Pages → Build and deployment → Source`，選 **GitHub Actions**，然後進入失敗的那次 run 按 **Re-run all jobs**。提醒使用者**不要**點該頁下方 Jekyll／Static HTML 卡片的 Configure，那會多產生一個不需要的 workflow 檔。

不論哪條路徑：**第一次 push 觸發的 run 幾乎一定會失敗**（約 20 秒後在 `configure-pages` 步驟報 `Get Pages site failed`），因為當下 Pages 尚未啟用。這是預期行為，不是設定錯誤。要避開它，就在第一次 push 之前先執行上面的 `gh api` 啟用 Pages。

## 步驟 7 — 驗證真的上線

有 `gh` 的話先等 workflow 結束並在失敗時取得原因，不要叫使用者去貼 log：

```bash
gh run watch --exit-status          # 等待最新一次 run
gh run view --log-failed            # 失敗時直接看出錯步驟的輸出
```

但**不要只看 Actions 是綠燈就回報成功**，要實際抓線上內容確認：

```bash
base="https://OWNER.github.io/REPO"
curl -s "$base/" | grep -o 'assets/[A-Za-z0-9_.-]*'      # 取得實際部署的檔名
curl -s -o /dev/null -w "%{http_code}\n" "$base/<上面取得的 js 路徑>"
```

**務必從線上的 `index.html` 讀出實際檔名再去驗證**：CI build 產生的 hash 與本機不同，拿本機檔名去測會得到誤導性的 404。同時抓下 bundle，grep 本次改動的字串，確認部署的是新版程式碼而非快取的舊版。

回報時附上網址（路徑**區分大小寫**，須與 repo 名稱完全一致），並提醒使用者瀏覽器可能需要 Ctrl+F5 清快取。之後每次 push 到 `main` 都會自動重新部署，不需再碰 Settings。
