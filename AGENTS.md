# Steeport

以下規範適用於整個 repo，包含新增功能與修改既有介面。

## Commit message

- 格式為 `SP-{number} {notion title}`。使用對應的 Notion 任務編號和原始標題，兩者以一個空格分隔。

## 模組路徑

- 匯入或重新匯出專案內的模組時，**一律使用 path alias**，包括同一資料夾內的模組和動態 `import()`。不要使用 `./` 或 `../` 開頭的相對路徑。
- `@/` 對應 `src/`，例如 `@/features/settings/settings`。`@scene/` 對應 `scene/`，例如 `@scene/layout.json`。
- 測試工具使用 `@tests/`，例如 `@tests/cafe-fixtures`。Node.js 腳本使用 `#scripts/`，例如 `#scripts/blog.mjs`。

## 樣式

- 全專案使用 **Tailwind CSS v4**。不要為元件撰寫 plain CSS、CSS Modules 或靜態 inline style。
- 把 utility class 直接寫在要套用樣式的元素上。React 使用 `className`，HTML 使用 `class`。互動狀態優先使用 `hover:`、`disabled:`、`aria-pressed:`、`data-*` 等 variant。
- 避免在父元素使用 `[&_button]:...`、`[&>svg]:...`、`*:` 或 `**:` 這類選擇器替子元素套樣式。多個元素共用樣式時，抽出共用的 class 字串或元件，條件組合可使用 `cn()`。
- 第三方元件優先使用它提供的 `className`、slot 或 render API。只有無法直接指定 class 的特殊情況（例如套件產生的內部 DOM）才可使用範圍明確的選擇器，並在程式碼旁註明原因。需要在 Tailwind 入口檔整合時，使用 `@layer` 與 `@apply`，保留套件必要的原廠樣式。
