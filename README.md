# course-platform — MERN 線上課程平台

一個以線上課程為主題的全端練習專案：學生可以瀏覽、搜尋、註冊課程；講師可以發布課程。後端針對「課程」這個核心資源實作了完整的 CRUD API（新增、查詢、更新、刪除），並搭配 JWT 身分驗證與角色權限控管（學生／講師）——目前前端只做了新增與查詢的操作介面，編輯／刪除課程的畫面還沒補上（詳見文末限制列表），但 API 本身已經可以直接呼叫測試。

**這是一個課程作業專案。** 原始骨架來自線上課程教材，本篇 README 記錄的是我在骨架之上實際修復與強化過的部分——包含當時就會直接壞掉的錯誤、明顯的安全漏洞，以及讓專案能被部署到雲端所做的調整。修復過程與 commit 紀錄可在 git log 中查到，採用 [Conventional Commits](https://www.conventionalcommits.org/) 格式。

> 專案未部署線上 demo（後端需要常駐的 MongoDB 連線，免費方案容易休眠或到期，體驗不穩定），以下用截圖呈現實際畫面；完整操作流程可參考文末的示範帳號與本機啟動步驟。

## 畫面預覽

<!-- TODO: 換成實際截圖或 GIF，建議放 3-4 張：首頁、登入（示範帳號一鍵填入）、學生選課列表、講師發布課程 -->

| 首頁 | 登入 |
|---|---|
| ![首頁](./docs/screenshots/home.png) | ![登入](./docs/screenshots/login.png) |

| 學生選課 | 講師發布課程 |
|---|---|
| ![選課列表](./docs/screenshots/enroll.png) | ![發布課程](./docs/screenshots/post-course.png) |

## 技術棧

- **前端**：React 18、React Router v7、Axios、Bootstrap 5
- **後端**：Node.js、Express、Passport.js（JWT）
- **資料庫**：MongoDB（Mongoose ODM）
- **驗證**：bcrypt 密碼雜湊、Joi 輸入驗證

## API 概覽：課程資源的 CRUD

課程（course）是這個系統的核心資源，四種操作都有對應的權限控管——只有課程的講師本人能編輯或刪除該課程，其他人即使登入也不行。完整路由定義在 `server/routes/course-route.js`。

| CRUD | 方法 | 路徑 | 說明 |
|---|---|---|---|
| Create | `POST` | `/api/courses` | 講師發布新課程 |
| Read | `GET` | `/api/courses` | 取得所有已發布課程 |
| Read | `GET` | `/api/courses/:_id` | 取得單一課程 |
| Read | `GET` | `/api/courses/findByName/:name` | 依名稱模糊搜尋（不分大小寫） |
| Read | `GET` | `/api/courses/instructor/:_instructor_id` | 取得某講師發布的課程 |
| Read | `GET` | `/api/courses/student/:_student_id` | 取得某學生已選修的課程 |
| Update | `PATCH` | `/api/courses/:_id` | 講師編輯自己的課程（限本人） |
| Delete | `DELETE` | `/api/courses/:_id` | 講師刪除自己的課程（限本人） |

另外還有兩組非 CRUD 但同樣重要的端點：`POST /api/courses/enroll/:_id`（學生選修課程，寫入多對多關聯）與 `POST /api/user/register`、`POST /api/user/login`、`GET /api/user/me`（帳號註冊、登入、session 驗證）。除了 `/register`、`/login` 外，其餘課程與使用者端點都需要在請求標頭帶上 JWT token（`passport-jwt` 驗證）。

## 本機啟動

以下是最快能跑起來的步驟；更完整的環境變數說明、API 細節、畫面結構分別在 [server/README.md](./server/README.md) 與 [client/README.md](./client/README.md)。

### 1. 後端

```bash
cd server
cp .env.example .env
```

打開 `.env`，填入一組隨機字串當 `PASSPORT_SECRET`（可用下方指令產生），並確認 `MONGO_URI` 指向你本機或雲端的 MongoDB：

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

安裝套件並啟動：

```bash
npm install
npm run dev      # nodemon，開發用
# 或 npm start   # 一般啟動
```

### 2. 建立示範資料（選用，但建議）

```bash
npm run seed
```

會建立兩組示範帳號與四門課程，讓示範學生預先選修兩門，登入後就能直接看到有資料的畫面，不必從零開始操作一次完整流程。

- 講師：`instructor@demo.com` / `demo1234`
- 學生：`student@demo.com` / `demo1234`

登入頁面也有「一鍵填入示範帳號」按鈕。

### 3. 前端

```bash
cd client
cp .env.example .env    # 本機開發可以不改，預設會連到 localhost:8080
npm install
npm start
```

預設會在 `http://localhost:3000` 啟動，並呼叫 `http://localhost:8080` 的後端 API。

## 部署

前後端分開部署（例如後端用 Render/Railway，前端用 Vercel/Netlify）時，需要設定：

**後端**
- `PORT`：多數平台會自動注入，不需要自己設定
- `MONGO_URI`：雲端 MongoDB（例如 MongoDB Atlas）的連線字串
- `PASSPORT_SECRET`：必填，缺少會直接啟動失敗
- `CLIENT_ORIGIN`：前端實際部署後的網址，用於 CORS 白名單

**前端**
- `REACT_APP_API_URL`：後端實際部署後的網址

`create-react-app` 只在 build 當下讀取 `REACT_APP_` 開頭的環境變數並寫死進產物，所以前端環境變數要在建置前設定好，執行期無法再更改。

## 從骨架到能上線：我做了什麼

拿到課程骨架後，先完整讀過一次前後端程式碼，把發現的問題按影響程度分成三層——會直接壞掉的錯誤、安全性問題、部署相關——再逐層處理，而不是想到哪改到哪。動手前先建立 git 版本控制當安全網，確保任何一步都能回退；每個修復各自成一支 commit，方便追蹤與檢視。

**會直接壞掉的錯誤**
- 註冊頁 JSX 結構錯誤導致頁面整個空白
- 課程搜尋為完全比對，打錯一個字就找不到任何課程
- 課程搜尋/查詢遇到查無資料時回傳 404，被前端當成錯誤處理，導致明明有課程卻顯示不出來
- 選課 API 路由寫法錯誤（`/_id` 而非 `/:_id`），造成路由永遠對不上
- 登入頁輸入框缺少 `value`，一鍵填入示範帳號等操作不會反映到畫面上

**安全性問題**
- API 回應直接回傳整個使用者物件（含密碼雜湊），改為白名單模式只回傳必要欄位
- JWT 沒有設定過期時間，改為 1 天後過期
- 選課 API 沒有驗證身分與課程是否存在、是否重複註冊，補上完整檢查
- 前端從未驗證 token 是否仍然有效，登入狀態只看 localStorage 有沒有資料；補上啟動時呼叫 `/me` 驗證，並在收到 401 時統一清除登入狀態

**部署相關**
- MongoDB 連線字串、port、前端 API 網址、CORS 允許來源，原本全部寫死在程式碼裡，改為讀取環境變數並提供 `.env.example`
- CORS 原本對所有網域開放，改為白名單指定前端網址

三層修完之後，專案從「只能在寫程式的那台電腦上跑」變成「換一台機器、換一組資料庫，照 README 走一遍就能起來」。

## 尚未做、但值得知道的限制

- 沒有自動化測試（unit / e2e）
- 沒有分頁機制，課程數量大時前端會一次載入全部資料
- 前端沒有編輯或刪除課程的操作介面，只能新增（後端 API 已支援，見上方 CRUD 表格）
- 忘記密碼、修改個人資料等帳號管理功能尚未實作
