import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import CourseService from "../services/course.service";

const EditCourseComponent = ({ currentUser }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  // 表單能不能顯示，用明確的布林值控制，不要用訊息文字內容去猜——
  // 訊息文案改一個字，畫面邏輯就悄悄壞掉，是很容易忽略的耦合。
  const [canEdit, setCanEdit] = useState(false);

  const isInstructor = currentUser && currentUser.user.role === "instructor";

  /**
   * 進頁面就先把課程資料抓回來、填進表單。
   *
   * 講師本人的檢查前端只做一次提早攔截，真正說了算的還是後端——
   * 就算有人繞過畫面直接呼叫 API，PATCH /:_id 一樣會擋下非本人的請求。
   */
  useEffect(() => {
    if (!isInstructor) {
      setIsLoading(false);
      return;
    }

    CourseService.getOne(id)
      .then((response) => {
        const course = response.data;
        if (!course) {
          setMessage("找不到這門課程。");
          return;
        }
        if (course.instructor?._id !== currentUser.user._id) {
          setMessage("只有此課程的講師本人才能編輯課程。");
          return;
        }
        setTitle(course.title);
        setDescription(course.description);
        setPrice(course.price);
        setCanEdit(true);
      })
      .catch((err) => {
        console.log(err);
        setMessage(
          err.response?.data || "無法取得課程資料，請確認後端是否已啟動。"
        );
      })
      .finally(() => setIsLoading(false));
  }, [id, isInstructor, currentUser]);

  const handleUpdate = () => {
    setMessage("");
    CourseService.update(id, { title, description, price })
      .then(() => {
        window.alert("課程已更新成功");
        navigate("/course");
      })
      .catch((err) => {
        console.log(err);
        setMessage(err.response?.data || "更新課程失敗，請稍後再試。");
      });
  };

  const handleDelete = () => {
    // 刪除是不可逆的操作，一定要先確認，避免手滑點錯。
    if (!window.confirm("確定要刪除這門課程嗎？此操作無法復原。")) return;

    CourseService.remove(id)
      .then(() => {
        window.alert("課程已刪除");
        navigate("/course");
      })
      .catch((err) => {
        console.log(err);
        setMessage(err.response?.data || "刪除課程失敗，請稍後再試。");
      });
  };

  if (!currentUser) {
    return (
      <div style={{ padding: "3rem" }}>
        <p>您必須先登入才能編輯課程。</p>
        <Link className="btn btn-primary" to="/login">
          回到登入頁面
        </Link>
      </div>
    );
  }

  if (!isInstructor) {
    return (
      <div style={{ padding: "3rem" }}>
        <p>只有講師可以編輯課程。</p>
      </div>
    );
  }

  return (
    <div style={{ padding: "3rem" }}>
      <h2 className="mb-3">編輯課程</h2>

      {isLoading && <p>課程載入中...</p>}

      {message && (
        <div className="alert alert-warning" role="alert">
          {message}
        </div>
      )}

      {!isLoading && canEdit && (
        <div className="form-group" style={{ maxWidth: "480px" }}>
          <label htmlFor="editTitle">課程標題：</label>
          <input
            id="editTitle"
            name="title"
            type="text"
            className="form-control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <br />

          <label htmlFor="editDescription">內容：</label>
          <textarea
            id="editDescription"
            name="description"
            className="form-control"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <br />

          <label htmlFor="editPrice">價格：</label>
          <input
            id="editPrice"
            name="price"
            type="number"
            className="form-control"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <br />

          <button className="btn btn-primary me-2" onClick={handleUpdate}>
            儲存變更
          </button>
          <button className="btn btn-outline-danger" onClick={handleDelete}>
            刪除課程
          </button>
        </div>
      )}
    </div>
  );
};

export default EditCourseComponent;
