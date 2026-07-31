/**
 * 示範資料。
 *
 * 用法：npm run seed
 *
 * 建立兩組示範帳號與幾門課程，並讓示範學生預先選好其中兩門。
 * 沒有這一步的話，第一次打開網站的人看到的是空白的課程頁——
 * 分不出是功能壞掉還是自己還沒選課，而要自己註冊兩個帳號、
 * 發布課程、再切換身分選課才看得到完整流程，多數人不會做到那一步。
 *
 * 這個腳本可以重複執行：已經存在的帳號與課程會跳過，不會產生重複資料。
 */

const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const User = require("./models").user;
const Course = require("./models").course;

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/mernDB";

const DEMO_PASSWORD = "demo1234";

const DEMO_USERS = [
  {
    username: "示範講師",
    email: "instructor@demo.com",
    password: DEMO_PASSWORD,
    role: "instructor",
  },
  {
    username: "示範學生",
    email: "student@demo.com",
    password: DEMO_PASSWORD,
    role: "student",
  },
];

const DEMO_COURSES = [
  {
    title: "React 前端入門",
    description: "從元件、狀態到路由，帶你完成第一個可互動的前端應用。",
    price: 1200,
  },
  {
    title: "Node.js 後端實戰",
    description: "用 Express 與 MongoDB 打造 RESTful API，含身分驗證。",
    price: 1500,
  },
  {
    title: "JavaScript 基礎打底",
    description: "作用域、非同步與常見陷阱，補齊自學時最容易漏掉的部分。",
    price: 900,
  },
  {
    title: "網站部署與維運",
    description: "環境變數、建置流程與雲端部署，讓專案真的能上線。",
    price: 1800,
  },
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log(`已連線到 ${MONGO_URI}`);

  const created = { users: 0, courses: 0, enrolments: 0 };

  // 建立示範帳號。密碼的雜湊由 user model 的 pre-save middleware 處理，
  // 這裡不能自己先 hash，否則會被雜湊兩次而永遠登入不了。
  const users = {};
  for (const demo of DEMO_USERS) {
    let user = await User.findOne({ email: demo.email });
    if (!user) {
      user = await new User(demo).save();
      created.users += 1;
      console.log(`  建立帳號：${demo.email}（${demo.role}）`);
    } else {
      console.log(`  已存在，略過：${demo.email}`);
    }
    users[demo.role] = user;
  }

  // 建立示範課程，講師固定掛在示範講師名下。
  const courses = [];
  for (const demo of DEMO_COURSES) {
    let course = await Course.findOne({ title: demo.title });
    if (!course) {
      course = await new Course({
        ...demo,
        instructor: users.instructor._id,
      }).save();
      created.courses += 1;
      console.log(`  建立課程：${demo.title}`);
    } else {
      console.log(`  已存在，略過：${demo.title}`);
    }
    courses.push(course);
  }

  // 讓示範學生預先選好前兩門課，這樣一登入就看得到學生端的課程列表。
  const studentId = users.student._id.toString();
  for (const course of courses.slice(0, 2)) {
    if (!course.students.includes(studentId)) {
      course.students.push(studentId);
      await course.save();
      created.enrolments += 1;
      console.log(`  示範學生已選修：${course.title}`);
    }
  }

  console.log(
    `\n完成。新增 ${created.users} 個帳號、${created.courses} 門課程、${created.enrolments} 筆選課紀錄。`
  );
  console.log("\n示範帳號（密碼皆為 demo1234）：");
  console.log("  講師  instructor@demo.com");
  console.log("  學生  student@demo.com\n");

  await mongoose.disconnect();
}

seed().catch(async (e) => {
  console.error("建立示範資料失敗：", e.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
