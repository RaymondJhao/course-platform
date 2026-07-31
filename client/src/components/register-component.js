import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthService from "../services/auth.service";

const RegisterComponent = () => {
  const navigate = useNavigate();
  let [username, setUsername] = useState("");
  let [email, setEmail] = useState("");
  let [password, setPassword] = useState("");
  let [role, setRole] = useState("");
  let [message, setMessage] = useState("");

  const handleUsername = (e) => {
    setUsername(e.target.value);
  };
  const handleEmail = (e) => {
    setEmail(e.target.value);
  };
  const handlePassword = (e) => {
    setPassword(e.target.value);
  };
  const handleRole = (e) => {
    setRole(e.target.value);
  };

  const handleRegister = () => {
    // 身分沒選就先擋下來。送出去後端只會回一句 Joi 的英文驗證訊息，
    // 使用者不見得看得懂那是在說哪一個欄位。
    if (!role) {
      setMessage("請先選擇身份。");
      return;
    }

    AuthService.register(username, email, password, role)
      .then((response) => {
        console.log(response.data);
        window.alert("註冊成功，您將被導向登入頁面");
        navigate("/login");
      })
      .catch((e) => {
        setMessage(
          e.response?.data || "無法連線到伺服器，請確認後端是否已啟動。"
        );
      });
  };

  return (
      <div style={{ padding: "3rem" }} className="col-md-12">
        <div>
          {message && <div className="alert alert-danger">{message}</div>}
          <div>
            <label htmlFor="username">用戶名稱:</label>
            <input
              onChange={handleUsername}
              type="text"
              className="form-control"
              name="username"
            />
          </div>
          <br />
          <div className="form-group">
            <label htmlFor="email">電子信箱：</label>
            <input
              onChange={handleEmail}
              type="text"
              className="form-control"
              name="email"
            />
          </div>
          <br />
          <div className="form-group">
            <label htmlFor="password">密碼：</label>
            <input
              onChange={handlePassword}
              type="password"
              className="form-control"
              name="password"
              placeholder="長度至少超過6個英文或數字"
            />
          </div>
          <br />
          {/*
            身分改用選擇按鈕。原本是自由輸入，使用者得照著提示一字不差
            打出 student 或 instructor，打錯大小寫或多一個空白就被後端擋下來，
            而回來的還是一句英文的驗證訊息。

            兩個選項用按鈕而不是下拉選單：少一次點擊、兩個選項同時看得見，
            手機上也不會跳出系統選擇器。底層仍是原生 radio，
            方向鍵切換與螢幕報讀器的「第幾項，共幾項」都能正常運作。
          */}
          <div className="form-group">
            <label className="d-block mb-2">身份：</label>
            <div className="btn-group w-100" role="group" aria-label="選擇身份">
              <input
                type="radio"
                className="btn-check"
                name="role"
                id="role-student"
                value="student"
                checked={role === "student"}
                onChange={handleRole}
              />
              <label className="btn btn-outline-primary" htmlFor="role-student">
                我是學生
              </label>

              <input
                type="radio"
                className="btn-check"
                name="role"
                id="role-instructor"
                value="instructor"
                checked={role === "instructor"}
                onChange={handleRole}
              />
              <label
                className="btn btn-outline-primary"
                htmlFor="role-instructor"
              >
                我是講師
              </label>
            </div>
            <small className="form-text text-muted">
              學生可以搜尋並註冊課程；講師可以發布課程。兩者的畫面完全不同，
              註冊後無法自行更換。
            </small>
          </div>
          <br />
          <button onClick={handleRegister} className="btn btn-primary">
            <span>註冊會員</span>
          </button>
        </div>
      </div>
  );
};

export default RegisterComponent;
