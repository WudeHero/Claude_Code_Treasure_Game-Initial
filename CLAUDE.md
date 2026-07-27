# CLAUDE.md

本檔案為 Claude Code (claude.ai/code) 在此程式庫中作業時提供指引。

## 指令

```bash
npm install       # 安裝相依套件
npm run dev       # 啟動 Vite 開發伺服器 http://localhost:3000（會自動開啟瀏覽器）
npm run build     # 建置正式版至 ./build（target：esnext）
```

專案沒有設定 lint、test 或 typecheck 指令 —— 只有 `dev` 與 `build` 兩個 npm script。

## 架構

單頁式 React 18 + TypeScript 應用程式，使用 Vite（`@vitejs/plugin-react-swc`）打包。此專案由 Figma Make 匯出，以下數項慣例皆源自於此。

- **所有遊戲邏輯都集中在 [src/App.tsx](src/App.tsx)。** 它就是整個應用程式：3 個寶箱，其中一個隨機藏有寶藏（+$100），其餘為骷髏（−$50）。狀態（`boxes`、`score`、`gameEnded`）皆為本地 `useState`；當找到寶藏或所有寶箱都被打開時遊戲結束。開箱／關箱動畫使用 `motion/react`（rotateY 翻轉）。沒有 router、沒有後端、沒有資料持久化。
- `src/main.tsx` 將 `<App />` 掛載到 `#root`，並匯入 `src/index.css`。`index.html` 以 module 方式載入 `src/main.tsx`。
- 資源直接匯入元件中：圖片來自 `src/assets/`，音效來自 `src/audios/`（在 `App.tsx` 中透過 Web Audio / `Audio` API 播放）。
- `src/components/ui/` 是一套龐大的 shadcn/ui 元件庫（Radix primitives + `class-variance-authority`）。目前遊戲只用到 `Button`，其餘皆為未使用的鷹架，需要擴充 UI 時可直接取用。`src/components/ui/utils.ts` 匯出 `cn()`（clsx + tailwind-merge）—— 這是各 UI 元件通用的 class 合併輔助函式。

## 樣式 —— 重要陷阱

此專案的 Tailwind CSS **並非在編譯階段建置。** [src/index.css](src/index.css) 是一份**預先編譯好**的 Tailwind v4 樣式表（utility class + 底部的設計 token／`--background` 等），已直接簽入程式庫。這裡沒有 `tailwind.config`、沒有 PostCSS 設定，pipeline 中也沒有任何 Tailwind 建置步驟。

後果：你在 JSX 中新增的 Tailwind utility class，只有在 `index.css` 中已存在完全相同的 class 時才會生效。若你需要某個尚未存在的 utility，請自行在 `index.css` 手動加入對應的 CSS 規則（或改用 inline style／既有 class），不要假設該 class 會自動被產生。

## 匯入別名（alias）

[vite.config.ts](vite.config.ts) 定義了 `@` → `./src`，另外還有一長串**帶版本後綴的別名**（例如 `sonner@2.0.3` → `sonner`、`@radix-ui/react-dialog@1.1.6` → `@radix-ui/react-dialog`）。這些別名存在的原因是 Figma 匯出時在 `components/ui` 檔案中產生了帶版本號的 import 路徑。請保留原樣 —— 移除任何一個都會使對應的 `ui` 元件 import 失敗。

## 程式碼慣例

- 每個新函式的最上方都要加上一行摘要註解，並註明其輸入與輸出參數（此為 README／`src/guidelines/Guidelines.md` 的專案慣例）。
- 遵循 `App.tsx` 既有風格：以 Tailwind utility class 處理版面配置、以 `motion/react` 製作動畫、以函式元件搭配 hooks。
