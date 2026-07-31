const router = require("express").Router();
const registerValidation = require("../validation").registerValidation;
const loginValidation = require("../validation").loginValidation;
const User = require("../models").user;
const jwt = require("jsonwebtoken");
const passport = require("passport");

// token 有效期限。
// 不設定的話簽出來的 token 永久有效，一旦外流就沒有任何自動失效機制，
// 使用者也無從撤銷。一天對這種規模的應用是合理的折衷：
// 夠長不會一直被登出，夠短讓外流的損害有邊界。
const TOKEN_EXPIRES_IN = "1d";

router.use((req, res, next) => {
  console.log("正在接收一個跟auth有關的請求");
  next();
});

router.get("/testAPI", (req, res) => {
  return res.send("成功連結auth route...");
});

router.post("/register", async (req, res) => {
  // 確認數據是否符合規範
  let { error } = registerValidation(req.body);
  if (error) return res.status(400).send(error.details[0].message);

  // 確認信箱是否被註冊過
  const emailExist = await User.findOne({ email: req.body.email });
  if (emailExist) return res.status(400).send("此信箱已經被註冊過了...");

  // 製作新用戶
  let { email, username, password, role } = req.body;
  let newUser = new User({ email, username, password, role });
  try {
    let savedUser = await newUser.save();
    return res.send({
      msg: "使用者成功儲存。",
      savedUser: savedUser.toPublicJSON(),
    });
  } catch (e) {
    console.log(e);
    return res.status(500).send("無法儲存使用者....");
  }
});

router.post("/login", async (req, res) => {
  // 確認數據是否符合規範
  let { error } = loginValidation(req.body);
  if (error) return res.status(400).send(error.details[0].message);

  // 確認信箱是否被註冊過
  const foundUser = await User.findOne({ email: req.body.email });
  if (!foundUser) {
    return res.status(401).send("無法找到使用者，請確認信箱是否正確...");
  }

  foundUser.comparePassword(req.body.password, (err, isMatch) => {
    if (err) return res.status(500).send(err);

    if (isMatch) {
      // 製作json web token
      const tokenOject = { _id: foundUser._id, email: foundUser.email };
      const token = jwt.sign(tokenOject, process.env.PASSPORT_SECRET, {
        expiresIn: TOKEN_EXPIRES_IN,
      });
      return res.send({
        msg: "成功登入",
        token: "JWT " + token,
        user: foundUser.toPublicJSON(),
      });
    } else {
      return res.status(401).send("密碼錯誤");
    }
  });
});

/**
 * 確認目前的 token 還有效。
 *
 * 前端原本只看 localStorage 有沒有東西就當作已登入，token 過期或被撤銷
 * 之後畫面照樣顯示登入狀態，使用者一路點下去每個請求都 401，
 * 卻沒有任何地方告訴他該重新登入。
 *
 * 有了這個端點，前端啟動時打一次就能確認 session 是不是真的還活著。
 */
router.get(
  "/me",
  passport.authenticate("jwt", { session: false }),
  (req, res) => {
    return res.send({ user: req.user.toPublicJSON() });
  }
);

module.exports = router;
