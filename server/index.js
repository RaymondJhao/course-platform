const express = require("express");
const app = express();
const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();
const authRoute = require("./routes").auth;
const courseRoute = require("./routes").course;
const passport = require("passport");
require("./config/passport")(passport);
const cors = require("cors");

/**
 * 設定一律從環境變數讀取，只在本機開發時退回預設值。
 *
 * 原本連線字串與 port 都寫死在程式碼裡，等於這個專案只能跑在
 * 「某個人的筆電上」——換一台機器、部署到雲端、或 MongoDB 不在
 * 預設位置，都得回頭改原始碼再 commit 一次。
 */
const PORT = process.env.PORT || 8080;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/mernDB";
// 前端網址。部署後前後端不同網域，必須明確允許，
// 但也不該像原本那樣對所有網域全開。
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

// 少了密鑰的話 JWT 會用 undefined 當 secret，簽出來的 token 誰都能偽造。
// 這種錯誤在執行期不會有明顯徵兆，所以直接在啟動時擋下來。
if (!process.env.PASSPORT_SECRET) {
  console.error(
    "\n[設定錯誤] 找不到 PASSPORT_SECRET。\n" +
      "請複製 .env.example 成 .env 並填入一組隨機字串後再啟動。\n"
  );
  process.exit(1);
}

// 連結mongoDB
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(`已連線到 MongoDB：${MONGO_URI}`);
  })
  .catch((e) => {
    console.error("MongoDB 連線失敗，請確認資料庫是否已啟動：", e.message);
  });

// middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: CLIENT_ORIGIN }));

app.use("/api/user", authRoute);
app.use(
  "/api/courses",
  passport.authenticate("jwt", { session: false }),
  courseRoute
);

// 只有登入系統的人才能新增或是註冊課程

app.listen(PORT, () => {
  console.log(`後端伺服器聆聽在 port ${PORT}...`);
  console.log(`允許的前端來源：${CLIENT_ORIGIN}`);
});
