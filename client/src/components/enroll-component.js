import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CourseService from "../services/course.service";

const EnrollComponent = ({ currentUser, setCurrentUser }) => {
  const navigate = useNavigate();
  let [searchInput, setSearchInput] = useState("");
  let [searchResult, setSearchResult] = useState(null);
  let [message, setMessage] = useState("");

  const handleTakeToLogin = () => {
    navigate("/login");
  };
  const handleChangeInput = (e) => {
    setSearchInput(e.target.value);
  };

  const handleSearch = () => {
    setMessage("");
    CourseService.getCourseByName(searchInput)
      .then((data) => {
        setSearchResult(data.data);
        // 搜尋成功但沒有結果，也要講出來。
        // 只留一片空白的話，使用者分不出是沒有這門課還是搜尋壞了。
        if (data.data.length === 0) {
          setMessage(`找不到名稱包含「${searchInput}」的課程。`);
        }
      })
      .catch((err) => {
        console.log(err);
        setMessage(
          err.response?.data || "搜尋失敗，請確認後端是否已啟動。"
        );
      });
  };

  const handleEnroll = (e) => {
    e.preventDefault();
    setMessage("");
    CourseService.enroll(e.target.id)
      .then(() => {
        window.alert("課程註冊成功。重新導向到課程頁面。");
        navigate("/course");
      })
      .catch((err) => {
        // 後端現在會擋重複註冊（409）與非學生身分（403），
        // 這些訊息一定要顯示出來，否則使用者按了沒反應只會一直重按。
        console.log(err);
        setMessage(err.response?.data || "註冊課程失敗，請稍後再試。");
      });
  };

  return (
    <div style={{ padding: "3rem" }}>
      {!currentUser && (
        <div>
          <p>你必須先登入，才能註冊課程</p>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleTakeToLogin}
          >
            導向登入頁面
          </button>
        </div>
      )}
      {currentUser && currentUser.user.role === "instructor" && (
        <div>
          <h1>只有學生才能註冊課程</h1>
        </div>
      )}
      {currentUser && currentUser.user.role === "student" && (
        <div className="search input-group mb-3">
          <input
            onChange={handleChangeInput}
            value={searchInput}
            type="text"
            className="form-control"
            placeholder="輸入課程名稱的一部分即可，例如「React」"
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button onClick={handleSearch} className="btn btn-primary">
            搜尋
          </button>
        </div>
      )}

      {currentUser && message && (
        <div className="alert alert-warning" role="alert">
          {message}
        </div>
      )}
      {currentUser && searchResult && searchResult.length !== 0 && (
        <div>
          <p>我們從 API 返回的數據。</p>
          {searchResult.map((course) => (
            <div key={course._id} className="card" style={{ width: "18rem" }}>
              <div className="card-body">
                <h5 className="card-title">課程名稱：{course.title}</h5>
                <p className="card-text">{course.description}</p>
                <p>價格: {course.price}</p>
                <p>目前的學生人數: {course.students.length}</p>
                <a
                  href="#"
                  onClick={handleEnroll}
                  className="card-text btn btn-primary"
                  id={course._id}
                >
                  註冊課程
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EnrollComponent;
