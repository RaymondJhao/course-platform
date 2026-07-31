import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { setUnauthorizedHandler } from "./services/api";
import Layout from "./components/Layout";
import HomeComponent from "./components/home-component";
import RegisterComponent from "./components/register-component";
import LoginComponent from "./components/login-component";
import ProfileComponent from "./components/profile-component";
import AuthService from "./services/auth.service";
import CourseComponent from "./components/course-component";
import PostCourseComponent from "./components/postCourse-component";
import EnrollComponent from "./components/enroll-component";
import EditCourseComponent from "./components/editCourse-component";

/**
 * 路由與登入狀態。
 *
 * 拆成獨立元件是因為 useNavigate 必須在 BrowserRouter 內部才能使用，
 * 而 token 失效時要導向登入頁正好需要它。
 */
function AppRoutes() {
  let [currentUser, setCurrentUser] = useState(AuthService.getCurrentUser());
  const navigate = useNavigate();

  /**
   * 啟動時向後端確認 token 還有效。
   *
   * 只讀 localStorage 是不夠的：token 過期、伺服器重啟換過密鑰、
   * 或帳號在別的地方被刪掉，那份資料都還在，畫面卻已經名不符實——
   * 使用者看到自己是登入狀態，點進任何頁面卻什麼都載不出來。
   *
   * 這裡刻意不導向登入頁。使用者可能只是想逛首頁，
   * 一開網站就被拉去登入是很惱人的；清掉狀態讓導覽列變回未登入即可。
   */
  useEffect(() => {
    if (!AuthService.getCurrentUser()) return;

    AuthService.me().catch(() => {
      AuthService.logout();
      setCurrentUser(null);
    });
  }, []);

  /**
   * 使用中途 token 失效時，才把人帶去登入頁。
   * 攔截器只知道「這組 token 不能用了」，該去哪裡是路由的責任。
   */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCurrentUser(null);
      window.alert("登入已過期，請重新登入。");
      navigate("/login", { replace: true });
    });

    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  return (
    <Routes>
        <Route
          path="/"
          element={
            <Layout currentUser={currentUser} setCurrentUser={setCurrentUser} />
          }
        >
          <Route index element={<HomeComponent />} />
          <Route path="register" element={<RegisterComponent />} />
          <Route
            path="login"
            element={
              <LoginComponent
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
              />
            }
          />
          <Route
            path="profile"
            element={
              <ProfileComponent
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
              />
            }
          />
          <Route
            path="course"
            element={
              <CourseComponent
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
              />
            }
          />
          <Route
            path="postCourse"
            element={
              <PostCourseComponent
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
              />
            }
          />
          <Route
            path="enroll"
            element={
              <EnrollComponent
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
              />
            }
          />
          <Route
            path="editCourse/:id"
            element={
              <EditCourseComponent
                currentUser={currentUser}
                setCurrentUser={setCurrentUser}
              />
            }
          />
        </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
