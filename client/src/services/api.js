import axios from "axios";

/**
 * 共用的 axios 實例。
 *
 * 原本每個 service 方法都自己寫一次「從 localStorage 撈 token、塞進
 * Authorization 標頭」，同一段程式碼重複了五次。重複本身還算小事，
 * 真正的問題是漏掉一次不會有任何跡象——那個請求就是安靜地以未登入身分送出，
 * 回 401 之後前端也沒有統一處理，畫面只會空白。
 *
 * 集中之後，掛 token 與處理 401 都只寫一次。
 */

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8080";

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const USER_STORAGE_KEY = "user";

/**
 * 讀取儲存的登入資訊。
 *
 * 一定要包 try/catch：localStorage 的內容可能被改壞、或是舊版格式殘留，
 * JSON.parse 直接拋錯的話，App 會在啟動當下就白畫面，
 * 而且使用者在清掉 localStorage 之前怎麼重整都救不回來。
 */
export function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

export function clearStoredUser() {
  localStorage.removeItem(USER_STORAGE_KEY);
}

api.interceptors.request.use((config) => {
  const stored = readStoredUser();
  // 後端的 passport 設定是 fromAuthHeaderWithScheme("jwt")，
  // 而登入時存下來的 token 本身已經帶了 "JWT " 前綴，這裡直接沿用。
  if (stored?.token) {
    config.headers.Authorization = stored.token;
  }
  return config;
});

/**
 * 這幾個端點自己會處理 401，不可以觸發全域登出導向。
 *
 * 登入最關鍵：密碼打錯時後端回的就是 401，若讓它走全域處理，
 * 使用者會在「密碼錯誤」出現之前就被導走，永遠看不到失敗原因。
 *
 * /me 則是啟動時的背景驗證，token 過期本來就是預期結果，
 * 清掉登入狀態即可，不該把正在瀏覽首頁的人硬拉到登入頁。
 */
const SILENT_401_PATHS = ["/api/user/login", "/api/user/register", "/api/user/me"];

let onUnauthorized = null;

/** 由 App 註冊「登入失效時該做什麼」，路由的事交給路由處理。 */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url ?? "";
    const isSilent = SILENT_401_PATHS.some((path) => url.includes(path));

    if (status === 401) {
      // 不論哪個端點，401 都代表這組 token 已經不能用了，一律清掉。
      clearStoredUser();
      if (!isSilent) onUnauthorized?.();
    }

    // 錯誤要繼續往外丟，各元件還要靠它顯示自己的訊息。
    return Promise.reject(error);
  }
);

export default api;
