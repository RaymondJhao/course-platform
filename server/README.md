# course-platform-server

MERN 線上課程平台的後端 API。負責使用者驗證（JWT）與課程資源的完整 CRUD。

專案總覽、技術棧、修復紀錄請見[根目錄 README](../README.md)；這份文件只講後端本身：怎麼啟動、環境變數、以及每一支 API 的細節。

## 啟動

```bash
cp .env.example .env
# 打開 .env，填入 PASSPORT_SECRET（見下方環境變數說明）

npm install
npm run dev      # nodemon，程式碼變動自動重啟
# 或 npm start   # 一般啟動，不會自動重啟

npm run seed     # 選用：建立示範帳號與課程
```

預設監聽 `http://localhost:8080`。

## 環境變數

複製 `.env.example` 為 `.env` 後填入，`.env` 已被 `.gitignore` 排除，不會進版本控制。

| 變數 | 必填 | 說明 |
|---|---|---|
| `PASSPORT_SECRET` | 是 | 簽發與驗證 JWT 的密鑰。缺少的話伺服器會在啟動時直接印出錯誤並結束，不會用 `undefined` 當密鑰硬跑。產生方式：`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `MONGO_URI` | 否 | MongoDB 連線字串，預設 `mongodb://localhost:27017/mernDB` |
| `PORT` | 否 | 監聽的 port，多數部署平台會自動注入，預設 `8080` |
| `CLIENT_ORIGIN` | 否 | 前端網址，用於 CORS 白名單，預設 `http://localhost:3000` |

## 資料模型

**User** (`models/user-model.js`)
- `username`、`email`（唯一）、`password`（bcrypt 雜湊後儲存）、`role`（`student` 或 `instructor`）、`date`
- `toPublicJSON()`：白名單模式，只回傳 `_id, username, email, role, date`，任何回應都不會外洩密碼雜湊
- `comparePassword()`、`isStudent()` / `isInstructor()` 等實例方法

**Course** (`models/course-model.js`)
- `title`、`description`、`price`、`instructor`（關聯 User）、`students`（已選修的 User id 陣列）

## API

除了 `POST /api/user/register`、`POST /api/user/login` 外，其餘端點都需要在 `Authorization` 標頭帶上登入時取得的 token（格式 `JWT <token>`），由 `passport-jwt` 驗證。

### 使用者與驗證 — `/api/user`

| 方法 | 路徑 | 說明 | 驗證 |
|---|---|---|---|
| `POST` | `/register` | 註冊帳號，需指定 `role` | Joi 驗證 username/email/password/role |
| `POST` | `/login` | 登入，回傳 `token` 與使用者資訊 | Joi 驗證 email/password |
| `GET` | `/me` | 驗證目前 token 是否仍有效，回傳使用者資訊 | 需登入 |

`/register`、`/login` 錯誤情境：email 已被註冊回 `400`；帳密錯誤回 `401`；輸入不符規範（例如密碼少於 6 碼）回 `400`，內容是 Joi 給的訊息。

### 課程 — `/api/courses`（CRUD）

| CRUD | 方法 | 路徑 | 權限 | 說明 |
|---|---|---|---|---|
| Create | `POST` | `/` | 需登入，僅講師 | 發布新課程 |
| Read | `GET` | `/` | 需登入 | 取得所有已發布課程 |
| Read | `GET` | `/:_id` | 需登入 | 取得單一課程 |
| Read | `GET` | `/findByName/:name` | 需登入 | 依名稱模糊搜尋，不分大小寫，輸入的正規表達式特殊字元會被跳脫 |
| Read | `GET` | `/instructor/:_instructor_id` | 需登入 | 取得某講師發布的所有課程 |
| Read | `GET` | `/student/:_student_id` | 需登入 | 取得某學生已選修的所有課程 |
| Update | `PATCH` | `/:_id` | 需登入，僅該課程講師本人 | 編輯課程內容 |
| Delete | `DELETE` | `/:_id` | 需登入，僅該課程講師本人 | 刪除課程 |
| — | `POST` | `/enroll/:_id` | 需登入，僅學生 | 選修課程（寫入 `students` 陣列，重複選修回 `409`） |

課程的新增與編輯都會先跑 `courseValidation`（Joi）：`title`、`description` 需 6–50 字，`price` 需在 10–9999 之間。

`PATCH`／`DELETE` 都會先確認課程存在（不存在回 `400`），再確認 `req.user` 是不是該課程的講師本人（不是的話回 `403`），避免任何登入使用者都能改別人的課程。

### 錯誤狀態碼慣例

| 狀態碼 | 情境 |
|---|---|
| `400` | 輸入不符驗證規則、資源存在但操作不合法（如編輯不存在的課程） |
| `401` | 未登入或帳密錯誤 |
| `403` | 已登入但沒有權限（例如講師嘗試選課、非本人編輯課程） |
| `404` | 資源不存在或 id 格式不合法 |
| `409` | 狀態衝突（重複選修同一門課程） |
| `500` | 未預期的伺服器錯誤 |
