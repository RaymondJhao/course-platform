import api from "./api";

const COURSE_PATH = "/api/courses";

/**
 * 課程相關的 API。
 *
 * token 的掛載交給 services/api.js 的攔截器統一處理，
 * 這裡不再各自從 localStorage 撈一次——原本那段程式碼在五個方法裡
 * 一字不差地重複，漏掉一次也不會有任何跡象。
 */
class CourseService {
  // 講師發布新課程
  post(title, description, price) {
    return api.post(COURSE_PATH, { title, description, price });
  }

  // 使用學生id來尋找學生所註冊的課程
  getEnrolledCourses(_id) {
    return api.get(COURSE_PATH + "/student/" + _id);
  }

  // 用講師id來尋找講師擁有的課程
  get(_id) {
    return api.get(COURSE_PATH + "/instructor/" + _id);
  }

  // 取得系統中所有已發布的課程
  getAll() {
    return api.get(COURSE_PATH);
  }

  // 用課程名稱搜尋課程（後端為不分大小寫的部分比對）
  getCourseByName(name) {
    return api.get(COURSE_PATH + "/findByName/" + encodeURIComponent(name));
  }

  // 用課程id取得單一課程（編輯頁載入表單初始值用）
  getOne(_id) {
    return api.get(COURSE_PATH + "/" + _id);
  }

  // 學生註冊課程
  enroll(_id) {
    return api.post(COURSE_PATH + "/enroll/" + _id, {});
  }

  // 講師編輯自己的課程。後端會再次確認登入者是否為該課程講師本人，
  // 這裡的檢查只是讓畫面提早給出提示，不能取代後端驗證。
  update(_id, { title, description, price }) {
    return api.patch(COURSE_PATH + "/" + _id, { title, description, price });
  }

  // 講師刪除自己的課程
  remove(_id) {
    return api.delete(COURSE_PATH + "/" + _id);
  }
}

export default new CourseService();
