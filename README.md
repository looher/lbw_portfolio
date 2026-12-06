# 劉博文作品集

- [公開網站](https://looher.github.io/lbw_portfolio/)
- [作品集編輯器](https://looher.github.io/lbw_portfolio/admin/)

## 更新作品與履歷

1. 在編輯器的「作品」「履歷」「成果」或「城大檔案」新增與排序條目。履歷可分為工作經歷、教育經歷和項目經歷。
2. 在「標籤」建立多語標籤，再到各條目勾選。公開作品的標籤會生成作品篩選選項。「外觀」可設定作品與成果的初始顯示數量，填 0 即顯示全部。
3. 作品可上傳封面與詳情圖集。可分別設定圖片裁切焦點、比例、寬度、對齊與圓角，以及標題的順序、顏色與字級。「外觀」可設定預設圖片圓角與首屏作品圖。多圖作品可在卡片按左右箭頭切換。點擊即時預覽中的元素可選擇該元素，使用「測試操作」可試用網站的連結和按鈕。
4. 「儲存草稿」只保存在目前瀏覽器。「匯出」可備份草稿、媒體和版面設定，「匯入」可換一台電腦繼續編輯。已勾選「只保留於草稿」的條目不會進入 GitHub 提交。
5. 發佈時使用僅對 `looher/lbw_portfolio` 有 **Contents: Read and write** 權限的 [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)。權杖只保留在編輯頁記憶體。提交成功後，GitHub Pages 由 `main /docs` 更新。可從編輯器的狀態列查看該次提交。

新增圖片支援 JPEG、PNG、WebP、AVIF 和 GIF，每張最多 12 MB。履歷與作品集可各上傳一份 25 MB 以下 PDF，也可貼公開網址。發佈更新後，即使某個已公開的附件不再顯示，GitHub 歷史仍可能保留舊版本。

公開網站可切換英文、繁體中文與簡體中文。編輯器中的簡體欄位可單獨填寫。留空時，網站會將繁體內容轉為簡體。

## 本機開發

```sh
npm ci
npm run dev
npm run build
```

`public/content/site.json` 為來源內容，`docs/` 為可直接部署的產物。網頁編輯器一次提交會同步修改兩份內容及用到的附件。改動版型或程式前先同步 GitHub 上的最新提交，再重新建置 `docs/`。
