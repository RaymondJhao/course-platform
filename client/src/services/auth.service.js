import api, { clearStoredUser, readStoredUser, USER_STORAGE_KEY } from "./api";

const AUTH_PATH = "/api/user";

class AuthService {
  login(email, password) {
    return api.post(AUTH_PATH + "/login", {
      email,
      password,
    });
  }

  logout() {
    clearStoredUser();
  }

  register(username, email, password, role) {
    return api.post(AUTH_PATH + "/register", {
      username,
      email,
      password,
      role,
    });
  }

  /**
   * 向後端確認目前的 token 還有效。
   *
   * 只讀 localStorage 判斷登入狀態是不夠的：token 過期、或伺服器重啟換過密鑰
   * 之後，那份資料還在，畫面卻已經名不符實。
   */
  me() {
    return api.get(AUTH_PATH + "/me");
  }

  getCurrentUser() {
    return readStoredUser();
  }

  saveCurrentUser(data) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data));
  }
}

export default new AuthService();
