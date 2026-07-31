# MERN 線上課程平台

一個以線上課程為主題的全端練習專案：學生可以瀏覽、搜尋、註冊課程；講師可以發布課程。

**這是一個課程作業專案。** 原始骨架來自線上課程教材，本篇 README 記錄的是我在骨架之上實際修復與強化過的部分——包含當時就會直接壞掉的錯誤、明顯的安全漏洞，以及讓專案能被部署到雲端所做的調整。修復過程與 commit 紀錄可在 git log 中查到，採用 [Conventional Commits](https://www.conventionalcommits.org/) 格式。

## 技術棧

- **前端**：React 18、React Router v7、Axios、Bootstrap 5
- **後端**：Node.js、Express、Passport.js（JWT）
- **資料庫**：MongoDB（Mongoose ODM）
- **驗證**：bcrypt 密碼雜湊、Joi 輸入驗證

## 本機啟動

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

## 修復紀錄

修復分成三個層級，數字越小影響越直接：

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

## 尚未做、但值得知道的限制

- 沒有自動化測試（unit / e2e）
- 沒有分頁機制，課程數量大時前端會一次載入全部資料
- 講師端沒有編輯或下架課程的功能，只能新增
- 忘記密碼、修改個人資料等帳號管理功能尚未實作
