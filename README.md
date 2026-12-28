# 我的手語詞典

自己練台灣手語用的詞典和練習本：每天三個詞、學習筆記、複習卡、學習紀錄，還有一隻黑貓。手機、平板、電腦都能用。

- 網站：純 HTML、CSS、JavaScript，不用安裝任何東西，也沒有使用外部套件
- 影片：直接從 jw.org 播放官方的台灣手語版聚會手冊。這個 repo 沒有放任何影片
- 資料：Supabase（跟「傳道手帳」同一個專案、同一組帳號，資料分開存）
- 上線：GitHub Pages，Settings → Pages → Deploy from a branch → `main`、`/ (root)`

**筆記和學習紀錄都在 Supabase，不在這個 repo 裡。** 安全說明在 [`docs/SECURITY.md`](docs/SECURITY.md)。

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html`、`sw.js` | 由 `tools/gen.py` 產生，不要直接改 |
| `tools/template.html` | 每一頁的內容（要改頁面就改這裡） |
| `style.css` | 版面和配色 |
| `app.js` | 詞典、練習、複習、紀錄、設定 |
| `cloud.js` | 登入和同步 |
| `jw.js` | 向 jw.org 查影片網址，直接播放 |
| `signs.js`、`cat.js` | 手形和位置的圖、貓咪 |
| `config.js` | Supabase 網址和 Publishable key（可以公開的那一把） |
| `packs/` | 之後要加的新詞，打開詞典時會自動加進來 |
| `supabase/001_sign_dictionary.sql` | 資料表和權限，可以重複執行 |

## 改完要做的事

1. 把 `tools/gen.py` 裡的 `V` 加 1，手機才不會讀到舊的檔案。
2. 執行 `python3 tools/gen.py`。
3. 推送到 `main`，等 1–2 分鐘。

## 加新一週的詞

1. 新增 `packs/<代號>.json`：

   ```json
   {
     "words": [
       {
         "id": "w2027-02-01",
         "name": "詞彙名稱",
         "cat": "分類",
         "day": "2027-01-07",
         "file": "mwb_TSL_202701_02",
         "dur": 206.873,
         "start": 12.5,
         "end": 14.2,
         "ok": false,
         "ref": "1/11－17 聚會手冊第1節第1段"
       }
     ]
   }
   ```

2. 把代號加進 `packs/index.json`，例如 `["w2027-02"]`。

每一包只會加一次。已經有的詞不會重複，只會多一個片段，原本的筆記和進度不會動到。

這裡是公開的，只放詞彙名稱和影片時間，**不要放個人的筆記**。
