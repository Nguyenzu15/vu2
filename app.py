from flask import Flask, request, jsonify, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import bcrypt
import os
from datetime import datetime, timedelta
from database import Database
from dotenv import load_dotenv
import pathlib
import requests

load_dotenv("config.env")

# Serve static đúng cách (cho phép /main.js, /main.css, ...)
app = Flask(__name__, static_folder=".", static_url_path="")

app.secret_key = os.getenv("SECRET_KEY", "your-secret-key-here")
app.config["SESSION_COOKIE_SECURE"] = False
app.config["SESSION_COOKIE_HTTPONLY"] = False
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(hours=24)
app.config["SESSION_REFRESH_EACH_REQUEST"] = True

CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://localhost:5000",
        "http://127.0.0.1:5000",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
    ],
    allow_headers=["Content-Type", "Authorization"],
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
)

db = Database()


# -------------------- Auth helpers --------------------
PUBLIC_ENDPOINTS = {
    # trang tĩnh / health / debug
    "index",
    "static",
    "favicon",
    "test_connection",
    "debug_session",
    "test_session",
    # auth
    "register",
    "login",
    # cần mở trước khi đăng nhập (form đăng ký gọi)
    "get_classes",
}


def check_auth():
    """Middleware kiểm tra đăng nhập."""
    # Bỏ qua preflight
    if request.method == "OPTIONS":
        return "", 204

    endpoint = (request.endpoint or "").split(".")[-1]
    if endpoint in PUBLIC_ENDPOINTS:
        return None

    # Debug nhẹ
    # print(f"Checking auth for {endpoint} | session: {dict(session)}")

    if "user_id" not in session:
        return jsonify({"error": "Chưa đăng nhập"}), 401
    return None


def check_teacher_role():
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403
    return None


@app.before_request
def before_request():
    auth_result = check_auth()
    if auth_result:
        return auth_result


# -------------------- Static & health --------------------
@app.route("/")
def index():
    return app.send_static_file("index.html")


@app.route("/favicon.ico")
def favicon():
    # Trả rỗng để tránh 404 (nếu có file favicon.ico thì có thể send_static_file)
    return "", 204


@app.route("/api/test", methods=["GET"])
def test_connection():
    return jsonify({"message": "Backend is working!", "status": "success"})


@app.route("/api/debug/session", methods=["GET"])
def debug_session():
    return jsonify(
        {
            "session_data": dict(session),
            "cookies": dict(request.cookies),
            "headers": dict(request.headers),
            "user_agent": request.headers.get("User-Agent"),
            "origin": request.headers.get("Origin"),
            "referer": request.headers.get("Referer"),
            "session_permanent": session.permanent,
        }
    )


@app.route("/api/test-session", methods=["GET"])
def test_session():
    if "user_id" in session:
        return jsonify(
            {
                "status": "authenticated",
                "user_id": session["user_id"],
                "username": session["username"],
                "role": session["role"],
                "session_data": dict(session),
            }
        )
    return jsonify({"status": "not_authenticated", "session_data": dict(session)})


# -------------------- Auth --------------------
@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")
    role = data.get("role", "student")
    className = data.get("className")
    avatar = data.get("avatar", "")

    if not username or not password:
        return jsonify({"error": "Thiếu thông tin đăng ký"}), 400

    existing_user = db.get_user_by_username(username, role)
    if existing_user:
        return jsonify({"error": "Tên người dùng đã tồn tại"}), 400

    hashed_password = generate_password_hash(password)
    user_id = db.create_user(username, hashed_password, role, className, avatar)
    return jsonify({"message": "Đăng ký thành công", "user_id": user_id}), 201


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")
    role = data.get("role", "student")

    if not username or not password:
        return jsonify({"error": "Thiếu thông tin đăng nhập"}), 400

    user = db.get_user_by_username(username, role)
    if not user:
        return jsonify({"error": "Sai tên đăng nhập hoặc mật khẩu"}), 401

    stored_hash = user["password"] or ""
    try:
        if stored_hash.startswith("$2b$"):
            valid_password = bcrypt.checkpw(
                password.encode("utf-8"), stored_hash.encode("utf-8")
            )
        else:
            valid_password = check_password_hash(stored_hash, password)
    except Exception:
        valid_password = False

    if not valid_password:
        return jsonify({"error": "Sai tên đăng nhập hoặc mật khẩu"}), 401

    session.permanent = True
    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session["role"] = user["role"]

    # print(f"Session created: {dict(session)}")

    return jsonify(
        {
            "message": "Đăng nhập thành công",
            "user": {
                "id": user["id"],
                "username": user["username"],
                "role": user["role"],
                "className": user["class_name"],
                "avatar": user["avatar"],
                "points": user["points"],
            },
        }
    )


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Đăng xuất thành công"})


# -------------------- Projects --------------------
@app.route("/api/projects", methods=["GET"])
def get_projects():
    projects = db.get_user_projects(session["user_id"])
    return jsonify(projects)


@app.route("/api/projects", methods=["POST"])
def save_project():
    data = request.get_json()
    project_name = data.get("name")
    project_data = data.get("data")
    project_type = data.get("type", "blockly")

    if not project_name or not project_data:
        return jsonify({"error": "Thiếu thông tin dự án"}), 400

    project_id = db.save_project(
        session["user_id"], project_name, project_data, project_type
    )
    return jsonify({"message": "Lưu dự án thành công", "project_id": project_id}), 201


@app.route("/api/projects/<project_id>", methods=["PUT"])
def update_project(project_id):
    data = request.get_json()
    success = db.update_project(
        project_id, session["user_id"], data.get("name"), data.get("data")
    )
    if not success:
        return jsonify({"error": "Không tìm thấy dự án"}), 404
    return jsonify({"message": "Cập nhật dự án thành công"})


@app.route("/api/projects/<project_id>", methods=["DELETE"])
def delete_project(project_id):
    success = db.delete_project(project_id, session["user_id"])
    if not success:
        return jsonify({"error": "Không tìm thấy dự án"}), 404
    return jsonify({"message": "Xóa dự án thành công"})


# -------------------- Rewards --------------------
@app.route("/api/rewards/add-points", methods=["POST"])
def add_points():
    data = request.get_json()
    points = data.get("points", 0)
    db.update_user_points(session["user_id"], points)

    user = db.get_user_by_id(session["user_id"])
    badges = db.get_user_badges(session["user_id"])
    return jsonify(
        {
            "message": f"Thêm {points} điểm thành công",
            "new_points": user["points"],
            "badges": [b["id"] for b in badges],
        }
    )


# -------------------- Lessons / Classes --------------------
@app.route("/api/lessons", methods=["GET"])
def get_lessons():
    className = request.args.get("class", "1")
    lessons = db.get_lessons_by_class(className)
    return jsonify(lessons)


@app.route("/api/classes", methods=["GET"])
def get_classes():
    lessons = db.get_all_lessons()
    class_set = sorted({lesson["class_name"] for lesson in lessons})
    return jsonify(class_set)


@app.route("/api/lessons/all", methods=["GET"])
def get_all_lessons():
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403
    return jsonify(db.get_all_lessons())


# -------------------- Questions --------------------
@app.route("/api/questions/<lesson_id>", methods=["GET"])
def get_questions(lesson_id):
    return jsonify(db.get_questions_by_lesson(lesson_id))


@app.route("/api/questions", methods=["GET"])
def get_all_questions():
    role_check = check_teacher_role()
    if role_check:
        return role_check
    return jsonify(db.get_all_questions())


@app.route("/api/questions", methods=["POST"])
def create_question():
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403

    data = request.get_json()
    req_fields = [
        "lesson_id",
        "question_text",
        "option_a",
        "option_b",
        "option_c",
        "option_d",
        "correct_answer",
    ]
    if not all(data.get(k) for k in req_fields):
        return jsonify({"error": "Thiếu thông tin câu hỏi"}), 400

    qid = db.create_question(
        data["lesson_id"],
        data["question_text"],
        data["option_a"],
        data["option_b"],
        data["option_c"],
        data["option_d"],
        data["correct_answer"],
        data.get("explanation", ""),
        int(data.get("points", 5)),
    )
    return jsonify({"message": "Tạo câu hỏi thành công", "question_id": qid}), 201


@app.route("/api/questions/<question_id>", methods=["PUT"])
def update_question(question_id):
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403

    d = request.get_json()
    ok = db.update_question(
        question_id,
        d.get("question_text"),
        d.get("option_a"),
        d.get("option_b"),
        d.get("option_c"),
        d.get("option_d"),
        d.get("correct_answer"),
        d.get("explanation", ""),
        int(d.get("points", 5)),
    )
    if not ok:
        return jsonify({"error": "Lỗi cập nhật câu hỏi"}), 500
    return jsonify({"message": "Cập nhật câu hỏi thành công"})


@app.route("/api/questions/<question_id>", methods=["DELETE"])
def delete_question(question_id):
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403
    ok = db.delete_question(question_id)
    if not ok:
        return jsonify({"error": "Lỗi xóa câu hỏi"}), 500
    return jsonify({"message": "Xóa câu hỏi thành công"})


# -------------------- Quiz --------------------
@app.route("/api/quiz/submit", methods=["POST"])
def submit_quiz():
    try:
        data = request.get_json()
        lesson_id = data.get("lesson_id")
        answers = data.get("answers", [])
        time_taken = data.get("time_taken", 0)
        if not lesson_id:
            return jsonify({"error": "Thiếu lesson_id"}), 400

        questions = db.get_questions_by_lesson(lesson_id)
        if not questions:
            return jsonify({"error": "Không có câu hỏi"}), 404

        total_points = 0
        correct_answers = 0
        points_earned = 0

        for i, q in enumerate(questions):
            user_answer = answers[i] if i < len(answers) else None
            is_correct = bool(user_answer and user_answer == q["correct_answer"])
            if is_correct:
                correct_answers += 1
                points_earned += q["points"]
            total_points += q["points"]

            db.save_quiz_result(
                user_id=session["user_id"],
                lesson_id=lesson_id,
                question_id=q["id"],
                selected_answer=user_answer or "N/A",
                is_correct=is_correct,
                points_earned=q["points"] if is_correct else 0,
            )

        db.add_user_points(session["user_id"], points_earned)
        db.save_learning_progress(
            user_id=session["user_id"],
            lesson_id=lesson_id,
            completed=True,
            score=points_earned,
            completed_at=datetime.now(),
        )

        return jsonify(
            {
                "success": True,
                "score": points_earned,
                "total_points": total_points,
                "correct_answers": correct_answers,
                "total_questions": len(questions),
                "time_taken": time_taken,
                "points_earned": points_earned,
                "accuracy": round(
                    (correct_answers / len(questions)) * 100, 1
                )
                if questions
                else 0,
            }
        )
    except Exception as e:
        print(f"Error submitting quiz: {e}")
        return jsonify({"error": "Lỗi khi nộp bài"}), 500


@app.route("/api/quiz/results", methods=["GET"])
def get_quiz_results():
    try:
        if session.get("role") == "teacher":
            results = db.get_all_quiz_results_aggregated()
            class_filter = request.args.get("class")
            if class_filter:
                results = [
                    r for r in results if str(r.get("class_name")) == str(class_filter)
                ]
        else:
            results = db.get_user_quiz_results_aggregated(session["user_id"])
        return jsonify(results)
    except Exception as e:
        print(f"Error getting quiz results: {e}")
        return jsonify({"error": "Lỗi khi lấy kết quả"}), 500


@app.route("/api/quiz/results/lesson/<lesson_id>", methods=["GET"])
def get_quiz_results_by_lesson(lesson_id):
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403
    try:
        return jsonify(db.get_quiz_results_by_lesson(lesson_id))
    except Exception as e:
        print(f"Error getting lesson results: {e}")
        return jsonify({"error": "Lỗi khi lấy kết quả bài học"}), 500


# -------------------- Teacher dashboard / statistics --------------------
@app.route("/api/teacher/dashboard", methods=["GET"])
def teacher_dashboard():
    if session.get("role") != "teacher":
        return jsonify({"error": "Không có quyền truy cập"}), 403
    try:
        stats = db.get_statistics()
        students = db.get_all_students() or []
        recent_results = db.get_all_quiz_results() or []
        lessons = db.get_all_lessons() or []

        lessons_by_class = {}
        for lesson in lessons:
            lessons_by_class.setdefault(lesson["class_name"], []).append(
                {
                    "id": lesson["id"],
                    "title": lesson["title"],
                    "points": lesson["points"],
                }
            )

        return jsonify(
            {
                "statistics": stats,
                "recent_students": students[:20],
                "recent_results": recent_results[:20],
                "lessons_by_class": lessons_by_class,
            }
        )
    except Exception as e:
        print(f"Error building teacher dashboard: {e}")
        return jsonify({"error": "Lỗi khi lấy dashboard"}), 500


@app.route("/api/statistics", methods=["GET"], endpoint="statistics_api")
def statistics_api():
    role_check = check_teacher_role()
    if role_check:
        return role_check
    try:
        return jsonify(db.get_statistics())
    except Exception as e:
        print(f"Error getting statistics: {e}")
        return jsonify({"error": "Lỗi khi lấy thống kê"}), 500


# -------------------- Students / Progress / Code executions --------------------
@app.route("/api/students", methods=["GET"])
def get_students():
    role_check = check_teacher_role()
    if role_check:
        return role_check

    class_name = request.args.get("class")
    students = (
        db.get_students_by_class(class_name) if class_name else db.get_all_students()
    )
    return jsonify(students)


@app.route("/api/progress", methods=["GET"])
def get_progress():
    if session.get("role") == "teacher":
        progress = db.get_all_progress()
    else:
        progress = db.get_user_progress(session["user_id"])
    return jsonify(progress)


@app.route("/api/progress/save", methods=["POST"])
def save_progress():
    data = request.get_json()
    lesson_id = data.get("lesson_id")
    if not lesson_id:
        return jsonify({"error": "Thiếu lesson_id"}), 400
    db.save_learning_progress(
        session["user_id"], lesson_id, data.get("completed", True), data.get("score", 0)
    )
    return jsonify({"message": "Lưu tiến độ thành công"})


@app.route("/api/code-executions", methods=["GET"])
def get_code_executions():
    if session.get("role") == "teacher":
        executions = db.get_all_code_executions()
    else:
        executions = db.get_code_executions_by_user(session["user_id"])
    return jsonify(executions)


# -------------------- Code runner demo --------------------
def execute_javascript_game(code):
    try:
        safe_globals = {
            "console": {"log": lambda *args: " ".join(map(str, args))},
            "Math": {"random": lambda: 0.5, "floor": lambda x: int(x), "abs": abs},
            "String": str,
            "Number": float,
            "Boolean": bool,
            "Array": list,
            "Object": dict,
            "setTimeout": lambda f, t: None,
            "setInterval": lambda f, t: None,
            "clearTimeout": lambda x: None,
            "clearInterval": lambda x: None,
            "moveForward": lambda steps=1: f"Di chuyển tiến {steps} bước",
            "turnLeft": lambda: "Rẽ trái 90 độ",
            "turnRight": lambda: "Rẽ phải 90 độ",
        }
        exec(code, safe_globals)
        out = safe_globals.get("gameOutput") or "Code thực thi thành công!"
        return {"output": out, "error": None}
    except Exception as e:
        return {"output": "", "error": str(e)}


def execute_python_game(code):
    try:
        code_str = str(code)
        if len(code_str) > 3000:
            raise ValueError("Code quá dài (giới hạn 3000 ký tự)")
        forbidden = ["import os", "import sys", "open(", "subprocess", "shutil", "socket", "eval(", "exec("]
        if any(x in code_str for x in forbidden):
            raise ValueError("Code chứa lệnh không được phép")

        safe_globals = {"__builtins__": {"print": lambda *args: None, "len": len, "range": range, "str": str, "int": int, "float": float, "list": list, "dict": dict}}
        exec(code_str, safe_globals)
        out = safe_globals.get("game_output") or "Code Python thực thi thành công!"
        return {"output": out, "error": None}
    except Exception as e:
        return {"output": "", "error": str(e)}


@app.route("/api/run-code", methods=["POST"])
def run_code():
    data = request.get_json()
    code = data.get("code", "")
    language = data.get("language", "javascript")
    project_id = data.get("project_id")

    if language == "javascript":
        result = execute_javascript_game(code)
    elif language == "python":
        result = execute_python_game(code)
    else:
        result = {"output": "", "error": "Unsupported language"}

    db.log_code_execution(
        session["user_id"], code, language, result.get("output", ""), result.get("error", ""), project_id
    )
    return jsonify(result)


# -------------------- Badges & current user --------------------
@app.route("/api/user/badges", methods=["GET"])
def get_user_badges():
    return jsonify(db.get_user_badges(session["user_id"]))


@app.route("/api/user/current", methods=["GET"])
def get_current_user():
    user = db.get_user_by_id(session["user_id"])
    if not user:
        session.clear()
        return jsonify({"error": "Không tìm thấy thông tin người dùng"}), 404
    return jsonify(
        {
            "id": user["id"],
            "username": user["username"],
            "role": user["role"],
            "className": user["class_name"],
            "avatar": user["avatar"],
            "points": user["points"],
        }
    )


# -------------------- Run --------------------
if __name__ == "__main__":
    # Tải/có sẵn Blockly local để chạy offline
    def ensure_blockly_assets():
        base_dir = pathlib.Path(__file__).parent.resolve()
        vendor_dir = base_dir / "vendor" / "blockly"
        (vendor_dir / "msg" / "js").mkdir(parents=True, exist_ok=True)

        files = [
            ("blockly_compressed.js", [
                "https://cdn.jsdelivr.net/npm/blockly@9.4.4/blockly_compressed.js",
                "https://unpkg.com/blockly@9.4.4/blockly_compressed.js",
            ]),
            ("blocks_compressed.js", [
                "https://cdn.jsdelivr.net/npm/blockly@9.4.4/blocks_compressed.js",
                "https://unpkg.com/blockly@9.4.4/blocks_compressed.js",
            ]),
            ("javascript_compressed.js", [
                "https://cdn.jsdelivr.net/npm/blockly@9.4.4/javascript_compressed.js",
                "https://unpkg.com/blockly@9.4.4/javascript_compressed.js",
            ]),
            ("msg/js/vi.js", [
                "https://cdn.jsdelivr.net/npm/blockly@9.4.4/msg/js/vi.js",
                "https://unpkg.com/blockly@9.4.4/msg/js/vi.js",
            ]),
        ]

        def download(url: str, dest: pathlib.Path) -> bool:
            try:
                r = requests.get(url, timeout=10)
                if r.status_code == 200 and r.text:
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_text(r.text, encoding="utf-8")
                    return True
            except Exception:
                pass
            return False

        for rel_path, urls in files:
            dest = vendor_dir / rel_path
            if dest.exists() and dest.stat().st_size > 0:
                continue
            for u in urls:
                if download(u, dest):
                    break
            # nếu vẫn không tải được thì bỏ qua, fallback CDN sẽ xử lý trong front-end

    try:
        ensure_blockly_assets()
        db.init_database()
        print("Database initialized successfully!")
    except Exception as e:
        print(f"Error initializing database: {e}")

    app.run(debug=True, port=5000)
