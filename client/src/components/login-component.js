import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthService from "../services/auth.service";

/**
 * 示範帳號。
 *
 * 要求看作品的人自己註冊一個帳號才能點進去，多數人會直接關掉。
 * 帳號本體由 server 的 npm run seed 建立，這裡只負責一鍵填入。
 */
const DEMO_ACCOUNTS = {
  student: { email: "student@demo.com", password: "demo1234" },
  instructor: { email: "instructor@demo.com", password: "demo1234" },
};

const LoginComponent = ({ currentUser, setCurrentUser }) => {
  const navigate = useNavigate();
  // 使用 useState hook 來管理狀態
  let [email, setEmail] = useState("");
  let [password, setPassword] = useState("");
  let [message, setMessage] = useState("");

  const handleEmail = (e) => {
    setEmail(e.target.value);
  };
  const handlePassword = (e) => {
    setPassword(e.target.value);
  };

  const fillDemoAccount = (role) => {
    setEmail(DEMO_ACCOUNTS[role].email);
    setPassword(DEMO_ACCOUNTS[role].password);
    setMessage("");
  };

  const handleLogin = async () => {
    try {
      let response = await AuthService.login(email, password);
      AuthService.saveCurrentUser(response.data);
      window.alert("登入成功，您將被導向個人資料頁面");
      setCurrentUser(AuthService.getCurrentUser());
      navigate("/profile");
    } catch (e) {
      // 後端沒開或網路斷線時沒有 e.response，直接取 .data 會再拋一次錯，
      // 使用者只會看到什麼都沒發生。
      setMessage(
        e.response?.data || "無法連線到伺服器，請確認後端是否已啟動。"
      );
    }
  };

  return (
    <div style={{ padding: "3rem" }} className="col-md-12">
      <div>
        {message && <div className="alert alert-danger">{message}</div>}
        <div className="form-group">
          <label htmlFor="username">電子信箱：</label>
          {/* value 必須綁上去。原本是非受控元件，
              一鍵填入只會改到 state，輸入框畫面不會跟著變。 */}
          <input
            onChange={handleEmail}
            value={email}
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
            value={password}
            type="password"
            className="form-control"
            name="password"
          />
        </div>
        <br />
        <div className="form-group">
          <button onClick={handleLogin} className="btn btn-primary btn-block">
            <span>登入系統</span>
          </button>
        </div>

        <hr />

        <div className="card bg-light">
          <div className="card-body">
            <p className="card-text mb-2">
              想直接看看？兩種身分的介面完全不同，可以分別登入試試。
            </p>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm me-2"
              onClick={() => fillDemoAccount("student")}
            >
              填入示範學生
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => fillDemoAccount("instructor")}
            >
              填入示範講師
            </button>
            <p className="card-text mt-2 mb-0">
              <small className="text-muted">
                若按下登入顯示找不到使用者，請先在 server 目錄執行 npm run seed
                建立示範資料。
              </small>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginComponent;
