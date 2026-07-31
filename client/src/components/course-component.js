import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CourseService from "../services/course.service";

const CourseComponent = ({ currentUser, setCurrentUser }) => {
  const [courseData, setCourseData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const handleTakeToLogin = () => {
    navigate("/login");
  };

  useEffect(() => {
    if (!currentUser) {
      setIsLoading(false);
      return;
    }

    const _id = currentUser.user._id;
    const request =
      currentUser.user.role === "instructor"
        ? CourseService.get(_id)
        : CourseService.getEnrolledCourses(_id);

    request
      .then((response) => {
        setCourseData(response.data);
        setMessage("");
      })
      .catch((e) => {
        // 原本只是 console.log，畫面上完全沒有任何跡象，
        // 使用者只會看到一片空白，分不出是沒有課程還是請求失敗。
        console.log(e);
        setMessage(
          e.response?.data || "無法取得課程資料，請確認後端伺服器是否已啟動。"
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
    // currentUser 換人（例如登出再登入另一個身分）時要重新抓，
    // 依賴陣列留空會讓畫面停在前一個使用者的課程上。
  }, [currentUser]);

  return (
    <div style={{ padding: "3rem" }}>
      {!currentUser && (
        <div>
          <p>您必須先登入才能看到課程</p>
          <button className="btn btn-primary" onClick={handleTakeToLogin}>
            回到登入頁面
          </button>
        </div>
      )}
      {currentUser && currentUser.user.role == "instructor" && (
        <div>
          <h1>歡迎來到講師的課程頁面</h1>
        </div>
      )}
      {currentUser && currentUser.user.role == "student" && (
        <div>
          <h1>歡迎來到學生的課程頁面</h1>
        </div>
      )}
      {currentUser && message && (
        <div className="alert alert-warning" role="alert">
          {message}
        </div>
      )}

      {currentUser && isLoading && !message && <p>課程載入中...</p>}

      {/*
        空狀態一定要有。原本沒有課程時整片空白，
        使用者分不出是「還沒有課程」還是「載入失敗」。
      */}
      {currentUser && !isLoading && !message && courseData && courseData.length === 0 && (
        <div className="alert alert-info" role="alert">
          {currentUser.user.role === "instructor"
            ? "你還沒有發布任何課程，點選上方的「新增課程」開始。"
            : "你還沒有註冊任何課程，點選上方的「註冊課程」搜尋並選課。"}
        </div>
      )}

      {currentUser && courseData && courseData.length !== 0 && (
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          {courseData.map((course) => {
            return (
              <div
                key={course._id}
                className="card"
                style={{ width: "18rem", margin: "1rem" }}
              >
                <div className="card-body">
                  <h5 className="card-title">課程名稱:{course.title}</h5>
                  <p style={{ margin: "0.5rem 0rem" }} className="card-text">
                    {course.description}
                  </p>
                  <p style={{ margin: "0.5rem 0rem" }}>
                    學生人數: {course.students.length}
                  </p>
                  <p style={{ margin: "0.5rem 0rem" }}>
                    課程價格: {course.price}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CourseComponent;
