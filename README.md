# 每日英文學習網站

這是一個可部署到 GitHub Pages 的純靜態網站，不需要伺服器或付費 API。

## 功能
- 每日最多 15 個新單字
- 英文單字卡、中文解釋、例句
- 使用瀏覽器語音合成朗讀英文
- 10 題隨機測驗
- 字根字首整理
- 單字搜尋
- 本機學習紀錄、匯出與匯入備份

## GitHub Pages 部署
1. 登入 GitHub，建立一個新的 Public repository，例如 `english-learning`。
2. 將本資料夾內的 `index.html` 上傳到 repository 根目錄。
3. 進入 repository 的 Settings → Pages。
4. 在 Build and deployment 選擇 `Deploy from a branch`。
5. Branch 選 `main`，資料夾選 `/ (root)`，按 Save。
6. 等待部署完成，網址通常是 `https://你的GitHub帳號.github.io/english-learning/`。

## 學習紀錄與隱私
學習紀錄存在各裝置自己的瀏覽器 localStorage。不同裝置不會自動同步。
可在網站「學習紀錄」匯出 JSON 備份，再於另一台裝置匯入。
清除網站資料、瀏覽器資料或使用無痕模式可能導致紀錄遺失。

## 目前詞庫
初始版本包含 100 個常用單字與 20 組字根字首。後續可持續擴充詞庫。
