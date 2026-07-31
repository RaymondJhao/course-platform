import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CourseService from "../services/course.service";

const EnrollComponent = ({ currentUser, setCurrentUser }) => {
  const navigate = useNavigate();
  let [searchInput, setSearchInput] = useState("");
  let [courses, setCourses] = useState([]);
  let [isLoading, setIsLoading] = useState(true);
  let [message, setMessage] = useState("");

  const isStudent = currentUser && currentUser.user.role === "student";
  const studentId = currentUser?.user?._id;

  const handleTakeToLogin = () => {
    navigate("/login");
  };
  const handleChangeInput = (e) => {
    setSearchInput(e.target.value);
  };

  /**
   * 載入全部課程。
   *
   * 原本這一頁進來是空白的，學生得先猜出課程名稱才看得到東西——
   * 但他根本還不知道系統裡有哪些課。預設列出所有已發布的課程，
   * 搜尋只是用來縮小範圍。
   */
  const loadAllCourses = useCallback(() => {
    setIsLoading(true);
    setMessage("");
    CourseService.getAll()
      .then((response) => {
        setCourses(response.data);
        if (response.data.length === 0) {
          setMessage("目前還沒有任何已發布的課程。");
        }
      })
      .catch((err) => {
        console.log(err);
        setMessage(
          err.response?.data || "無法取得課程列表，請確認後端是否已啟動。"
        );
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!isStudent) {
      setIsLoading(false);
      return;
    }
    loadAllCourses();
  }, [isStudent, loadAllCourses]);

  const handleSearch = () => {
    // 搜尋框清空時回到完整列表，使用者不必再想辦法「取消搜尋」。
    if (!searchInput.trim()) {
      loadAllCourses();
      return;
    }

    setIsLoading(true);
    setMessage("");
    CourseService.getCourseByName(searchInput.trim())
      .then((response) => {
        setCourses(response.data);
        if (response.data.length === 0) {
          setMessage(`找不到名稱包含「${searchInput.trim()}」的課程。`);
        }
      })
      .catch((err) => {
        console.log(err);
        setMessage(err.response?.data || "搜尋失敗，請確認後端是否已啟動。");
      })
      .finally(() => setIsLoading(false));
  };

  const handleEnroll = (courseId) => {
    setMessage("");
    CourseService.enroll(courseId)
      .then(() => {
        window.alert("課程註冊成功。重新導向到課程頁面。");
        navigate("/course");
      })
      .catch((err) => {
        // 後端會擋重複註冊（409）與非學生身分（403），
        // 這些訊息一定要顯示，否則使用者按了沒反應只會一直重按。
        console.log(err);
        setMessage(err.response?.data || "註冊課程失敗，請稍後再試。");
      });
  };

  return (
    <div style={{ padding: "3rem" }}>
      {!currentUser && (
        <div>
          <p>你必須先登入，才能註冊課程</p>
          <button className="btn btn-primary btn-lg" onClick={handleTakeToLogin}>
            導向登入頁面
          </button>
        </div>
      )}

      {currentUser && currentUser.user.role === "instructor" && (
        <div>
          <h1>只有學生才能註冊課程</h1>
        </div>
      )}

      {isStudent && (
        <>
          <h2 className="mb-3">所有課程</h2>

          <div className="search input-group mb-3">
            <input
              onChange={handleChangeInput}
              value={searchInput}
              type="text"
              className="form-control"
              placeholder="輸入課程名稱的一部分即可，例如「React」；留空則顯示全部"
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <button onClick={handleSearch} className="btn btn-primary">
              搜尋
            </button>
          </div>

          {message && (
            <div className="alert alert-warning" role="alert">
              {message}
            </div>
          )}

          {isLoading && <p>課程載入中...</p>}

          {!isLoading && courses.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap" }}>
              {courses.map((course) => {
                // students 存的是字串 id，比對前不必轉型，
                // 但 currentUser 來自 localStorage，型別要當成字串處理。
                const alreadyEnrolled = course.students.includes(studentId);

                return (
                  <div
                    key={course._id}
                    className="card"
                    style={{ width: "18rem", margin: "0 1rem 1rem 0" }}
                  >
                    <div className="card-body d-flex flex-column">
                      <h5 className="card-title">{course.title}</h5>
                      <p className="card-text flex-grow-1">
                        {course.description}
                      </p>
                      {course.instructor && (
                        <p className="text-muted mb-1">
                          <small>講師：{course.instructor.username}</small>
                        </p>
                      )}
                      <p className="mb-1">價格：{course.price}</p>
                      <p className="mb-3">
                        目前的學生人數：{course.students.length}
                      </p>

                      {/*
                        已經註冊過的課程直接標示出來，而不是讓使用者按下去
                        才收到 409。資料就在手上，沒有理由讓他白按一次。
                      */}
                      {alreadyEnrolled ? (
                        <button className="btn btn-secondary" disabled>
                          已註冊
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEnroll(course._id)}
                          className="btn btn-primary"
                        >
                          註冊課程
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EnrollComponent;
