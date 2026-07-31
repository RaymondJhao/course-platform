# course-platform-client

MERN 線上課程平台的前端。學生登入後瀏覽、搜尋、選修課程；講師登入後發布、編輯、刪除課程。

專案總覽、技術棧、修復紀錄請見[根目錄 README](../README.md)；這份文件只講前端本身：怎麼啟動、環境變數、以及畫面結構。

以 [Create React App](https://github.com/facebook/create-react-app) 建置。

## 啟動

```bash
cp .env.example .env    # 本機開發可以不改，預設會連到 localhost:8080
npm install
npm start
```

會在 `http://localhost:3000` 啟動，並呼叫 `.env` 裡 `REACT_APP_API_URL` 指定的後端 API（未設定時預設 `http://localhost:8080`）。啟動前建議先照[後端 README](../server/README.md)把 server 跑起來。

## 環境變數

| 變數 | 必填 | 說明 |
|---|---|---|
| `REACT_APP_API_URL` | 否 | 後端 API 網址，預設 `http://localhost:8080` |

`create-react-app` 只在 `npm run build` 當下讀取 `REACT_APP_` 開頭的環境變數並寫死進產物，執行期無法再更改，部署前務必先設定好。

## 畫面結構

| 元件 | 路徑 | 說明 |
|---|---|---|
| `home-component` | `/` | 首頁，介紹系統 |
| `login-component` | `/login` | 登入，含示範帳號一鍵填入 |
| `register-component` | `/register` | 註冊，身分（學生／講師）以按鈕選擇 |
| `course-component` | `/course` | 登入後的課程總覽（依身分顯示不同內容） |
| `enroll-component` | `/enroll` | 學生選課頁，進頁即列出所有已發布課程，可搜尋 |
| `postCourse-component` | `/postCourse` | 講師發布新課程 |
| `editCourse-component` | `/editCourse/:id` | 講師編輯或刪除自己的課程，前端會先比對登入者與課程講師是否同一人 |
| `profile-component` | `/profile` | 個人資訊 |
| `nav-component` / `Layout` | — | 導覽列與頁面外框 |

## 與後端溝通

所有 API 呼叫集中在 `src/services/`：

- `services/api.js`：共用的 axios 實例。統一在 request 攔截器掛上 token、在 response 攔截器處理全域 401（清除登入狀態，非登入頁則導向 `/login`）
- `services/auth.service.js`：註冊、登入、`/me` session 驗證
- `services/course.service.js`：課程的 CRUD 與選課

`App.js` 啟動時會呼叫 `AuthService.me()` 確認 token 是否仍然有效，避免 token 過期後畫面仍顯示登入狀態、卻讓每個請求都收到 401。

## 常用指令

```bash
npm start       # 開發模式
npm run build   # 建置正式版，輸出到 build/
npm test        # 執行測試
```
