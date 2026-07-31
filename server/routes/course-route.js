const router = require("express").Router();
const mongoose = require("mongoose");
const Course = require("../models").course;
const courseValation = require("../validation").courseValidation;

router.use((req, res, next) => {
  console.log("course route 正在接受一個request..");
  next();
});

// 獲得系統中所有課程
router.get("/", async (req, res) => {
  try {
    let courseFound = await Course.find({})
      .populate("instructor", ["username", "email"])
      .exec();
    return res.send(courseFound);
  } catch (e) {
    return res.status(500).send(e);
  }
});

// 用講師id來尋找課程
router.get("/instructor/:_instructor_id", async (req, res) => {
  let { _instructor_id } = req.params;
  try {
    let courseFound = await Course.find({ instructor: _instructor_id })
      .populate("instructor", ["username", "email"])
      .exec();
    // 沒有課程是正常結果，不是錯誤。回 404 會讓前端的 axios 拋例外，
    // 頁面因此走進錯誤分支而不是顯示「還沒有課程」。
    return res.send(courseFound);
  } catch (e) {
    return res.status(500).send(e);
  }
});

// 使用學生id來尋找學生所註冊的課程
router.get("/student/:_student_id", async (req, res) => {
  let { _student_id } = req.params;
  try {
    let courseFound = await Course.find({ students: _student_id })
      .populate("instructor", ["username", "email"])
      .exec();
    return res.send(courseFound);
  } catch (e) {
    return res.status(500).send(e);
  }
});

// 用課程名稱尋找課程
router.get("/findByName/:name", async (req, res) => {
  let { name } = req.params;
  try {
    // 原本是完全比對，使用者得一字不差打出課程全名才找得到，
    // 少一個字就回空陣列——實際使用時看起來就跟搜尋壞掉一樣。
    // 改成不分大小寫的部分比對，並跳脫特殊字元，避免使用者輸入的
    // 正規表達式符號改變查詢語意。
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let courseFound = await Course.find({ title: { $regex: escaped, $options: "i" } })
      .populate("instructor", ["username", "email"])
      .exec();
    return res.send(courseFound);
  } catch (e) {
    return res.status(500).send(e);
  }
});

// 用課程id尋找課程
router.get("/:_id", async (req, res) => {
  let { _id } = req.params;
  try {
    let courseFound = await Course.findOne({ _id })
      .populate("instructor", ["username", "email"])
      .exec();
    return res.send(courseFound);
  } catch (e) {
    return res.status(500).send(e);
  }
});

router.post("/", async (req, res) => {
  // 驗證數據符合規範
  let { error } = courseValation(req.body);
  if (error) return res.status(400).send(error.details[0].message);
  if (req.user.isStudent()) {
    return res
      .status(400)
      .send("只有講師才能發布新課程。若有講師身分，請透過講師帳號登入。");
  }

  let { title, description, price } = req.body;
  try {
    let newCourse = new Course({
      title,
      description,
      price,
      instructor: req.user._id,
    });
    let savedCourse = await newCourse.save();
    return res.send({
      message: "新課程已經保存。",
      savedCourse,
    });
  } catch (e) {
    return res.status(500).send("無法創建課程....");
  }
});

// 讓學生透過id註冊新課程
router.post("/enroll/:_id", async (req, res) => {
  let { _id } = req.params;

  // 發布課程有擋講師身分，註冊課程卻沒有擋，講師也能把自己加進學生名單。
  if (!req.user.isStudent()) {
    return res.status(403).send("只有學生才能註冊課程。");
  }

  // 格式不合法的 id 會讓 Mongoose 拋 CastError 變成 500，
  // 但這其實是使用者給了錯的東西，該回 404。
  if (!mongoose.isValidObjectId(_id)) {
    return res.status(404).send("找不到課程，無法註冊。");
  }

  try {
    let course = await Course.findOne({ _id }).exec();

    // 原本沒有這個檢查，課程不存在時 course 是 null，
    // 下一行的 course.students 直接 TypeError 變成 500。
    if (!course) {
      return res.status(404).send("找不到課程，無法註冊。");
    }

    // students 存的是字串，req.user._id 是 ObjectId，比對前要先轉型。
    // 沒有這道檢查的話，同一個學生可以重複按、把自己塞進名單無限多次，
    // 課程的學生人數也會跟著灌水。
    const studentId = req.user._id.toString();
    if (course.students.includes(studentId)) {
      return res.status(409).send("你已經註冊過這門課程了。");
    }

    course.students.push(studentId);
    await course.save();
    return res.send({
      message: "已經成功註冊課程。",
    });
  } catch (e) {
    // 不要把原始錯誤字串接給前端，那會洩漏資料庫結構與內部路徑。
    console.log(e);
    return res.status(500).send("無法註冊課程，請稍後再試。");
  }
});

// 更改課程
router.patch("/:_id", async (req, res) => {
  // 驗證數據符合規範
  let { error } = courseValation(req.body);
  if (error) return res.status(400).send(error.details[0].message);

  let { _id } = req.params;
  // 確認課程存在
  try {
    let courseFound = await Course.findOne({ _id });
    if (!courseFound) {
      return res.status(400).send("找不到課程，無法更新課程內容");
    }

    // 使用者必須是該課程講師，才能編輯課程
    if (courseFound.instructor.equals(req.user._id)) {
      let updatedCourse = await Course.findOneAndUpdate({ _id }, req.body, {
        new: true,
        runValidators: true,
      });
      return res.send({
        message: "課程已經被更新成功",
        updatedCourse,
      });
    } else {
      return res.status(403).send("只有此課程的講師才能編輯課程。");
    }
  } catch (e) {
    return res.status(500).send(e);
  }
});

router.delete("/:_id", async (req, res) => {
  let { _id } = req.params;
  // 確認課程存在
  try {
    let courseFound = await Course.findOne({ _id });
    if (!courseFound) {
      return res.status(400).send("找不到課程，無法刪除課程內容");
    }

    // 使用者必須是該課程講師，才能刪除課程
    if (courseFound.instructor.equals(req.user._id)) {
      let deleteCourse = await courseFound.deleteOne({ _id }).exec();
      return res.send({
        message: "課程已經被刪除成功",
        deleteCourse,
      });
    } else {
      return res.status(403).send("只有此課程的講師才能刪除課程。");
    }
  } catch (e) {
    return res.status(500).send(e);
  }
});

module.exports = router;
