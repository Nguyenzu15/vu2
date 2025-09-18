import pymysql
import os
from datetime import datetime
import uuid
import json
import argparse
from dotenv import load_dotenv

load_dotenv('config.env')

class Database:
    def __init__(self):
        self.host = os.getenv('DB_HOST', 'localhost')
        self.user = os.getenv('DB_USER', 'root')
        self.password = os.getenv('DB_PASSWORD', '123456 ')
        self.database = os.getenv('DB_NAME', 'programming_learning')
        self.port = int(os.getenv('DB_PORT', 3306))
        self.charset = 'utf8mb4'
    
    def get_connection(self):
        return pymysql.connect(
            host=self.host,
            user=self.user,
            password=self.password,
            database=self.database,
            port=self.port,
            charset=self.charset,
            cursorclass=pymysql.cursors.DictCursor
        )
    
    def init_database(self):
        """Khởi tạo cơ sở dữ liệu từ file SQL"""
        try:
            # Kết nối không chỉ định database để tạo database
            conn = pymysql.connect(
                host=self.host,
                user=self.user,
                password=self.password,
                port=self.port,
                charset=self.charset
            )
            
            with conn.cursor() as cursor:
                # Tạo database nếu chưa tồn tại
                cursor.execute(f"CREATE DATABASE IF NOT EXISTS {self.database}")
                cursor.execute(f"USE {self.database}")
            
            conn.close()
            
            # Đọc và thực thi file SQL
            with open('database.sql', 'r', encoding='utf-8') as f:
                sql_script = f.read()
            
            # Tách các câu lệnh SQL
            statements = sql_script.split(';')
            
            conn = self.get_connection()
            with conn.cursor() as cursor:
                for statement in statements:
                    statement = statement.strip()
                    if statement and not statement.startswith('--'):
                        try:
                            cursor.execute(statement)
                        except Exception as e:
                            print(f"Error executing: {statement[:50]}... - {e}")
            
            conn.commit()
            conn.close()
            print("Database initialized successfully!")
            
        except Exception as e:
            print(f"Error initializing database: {e}")
    
    def test_connection(self):
        """Kiểm tra kết nối tới MySQL và tới database đích"""
        print("== Thông tin cấu hình ==")
        print(f"HOST: {self.host}")
        print(f"USER: {self.user}")
        print(f"DB: {self.database}")
        print(f"PORT: {self.port}")
        
        # 1) Kết nối tới MySQL Server (không chọn DB)
        try:
            server_conn = pymysql.connect(
                host=self.host,
                user=self.user,
                password=self.password,
                port=self.port,
                charset=self.charset
            )
            with server_conn.cursor() as cur:
                cur.execute("SELECT VERSION()")
                version_row = cur.fetchone()
                mysql_version = version_row[0] if isinstance(version_row, (list, tuple)) else list(version_row.values())[0]
                print(f"Kết nối MySQL Server thành công. Version: {mysql_version}")
        except pymysql.err.OperationalError as oe:
            err_code = oe.args[0] if oe.args else None
            print(f"Lỗi kết nối MySQL Server (không chọn DB). Mã lỗi: {err_code} - {oe}")
            print("Gợi ý: Kiểm tra DB_HOST/DB_USER/DB_PASSWORD/DB_PORT trong file config.env và đảm bảo MySQL đang chạy.")
            return 1
        except Exception as e:
            print(f"Lỗi không xác định khi kết nối MySQL Server: {e}")
            return 1
        finally:
            try:
                server_conn.close()
            except Exception:
                pass
        
        # 2) Kết nối trực tiếp tới database mục tiêu
        try:
            db_conn = self.get_connection()
            with db_conn.cursor() as cur:
                cur.execute("SELECT DATABASE()")
                row = cur.fetchone()
                current_db = row.get('DATABASE()') if isinstance(row, dict) else (row[0] if row else None)
                print(f"Kết nối database '{current_db}' thành công.")
                
                # Kiểm tra bảng tồn tại (tuỳ chọn)
                cur.execute("SHOW TABLES")
                tables = cur.fetchall()
                num_tables = len(tables) if isinstance(tables, list) else 0
                print(f"Số bảng hiện có: {num_tables}")
                if num_tables == 0:
                    print("Chưa có bảng nào. Bạn có thể khởi tạo schema bằng: python database.py init")
        except pymysql.err.OperationalError as oe:
            err_code = oe.args[0] if oe.args else None
            if err_code == 1049:
                print(f"Không tồn tại database '{self.database}'. Hãy chạy: python database.py init để tạo và nạp schema.")
                return 2
            if err_code == 1045:
                print("Sai tài khoản/mật khẩu. Kiểm tra DB_USER/DB_PASSWORD trong file config.env.")
                return 3
            print(f"Lỗi kết nối tới database '{self.database}'. Mã lỗi: {err_code} - {oe}")
            return 4
        except Exception as e:
            print(f"Lỗi không xác định khi kết nối tới database '{self.database}': {e}")
            return 5
        finally:
            try:
                db_conn.close()
            except Exception:
                pass
        
        print("✅ Kết nối cơ sở dữ liệu hoạt động bình thường.")
        return 0
    
    def create_user(self, username, password, role='student', class_name=None, avatar=''):
        """Tạo người dùng mới"""
        conn = self.get_connection()
        try:
            user_id = str(uuid.uuid4())
            with conn.cursor() as cursor:
                cursor.execute('''
                    INSERT INTO users (id, username, password, role, class_name, avatar, points)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                ''', (user_id, username, password, role, class_name, avatar, 0))
            conn.commit()
            return user_id
        finally:
            conn.close()
    
    def get_user_by_username(self, username, role='student'):
        """Lấy thông tin người dùng theo username"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT * FROM users WHERE username = %s AND role = %s
                ''', (username, role))
                return cursor.fetchone()
        finally:
            conn.close()

    def set_user_password(self, username, role, hashed_password):
        """Cập nhật mật khẩu (đã băm) cho user theo username+role"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    UPDATE users SET password = %s WHERE username = %s AND role = %s
                ''', (hashed_password, username, role))
            conn.commit()
            return True
        finally:
            conn.close()

    def upsert_user(self, username, hashed_password, role='student', class_name=None, avatar=''):
        """Tạo mới nếu chưa có, nếu có thì cập nhật mật khẩu và thông tin cơ bản"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                # Kiểm tra tồn tại
                cursor.execute('SELECT id FROM users WHERE username = %s AND role = %s', (username, role))
                row = cursor.fetchone()
                if row:
                    cursor.execute('''
                        UPDATE users
                        SET password = %s, class_name = %s, avatar = %s, updated_at = CURRENT_TIMESTAMP
                        WHERE id = %s
                    ''', (hashed_password, class_name, avatar, row['id']))
                    user_id = row['id']
                else:
                    user_id = str(uuid.uuid4())
                    cursor.execute('''
                        INSERT INTO users (id, username, password, role, class_name, avatar, points)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                    ''', (user_id, username, hashed_password, role, class_name, avatar, 0))
            conn.commit()
            return user_id
        finally:
            conn.close()
    
    def get_user_by_id(self, user_id):
        """Lấy thông tin người dùng theo ID"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('SELECT * FROM users WHERE id = %s', (user_id,))
                return cursor.fetchone()
        finally:
            conn.close()
    
    def update_user_points(self, user_id, points):
        """Cập nhật điểm cho người dùng"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('UPDATE users SET points = points + %s WHERE id = %s', (points, user_id))
            conn.commit()
            
            # Kiểm tra và thêm badge với tổng điểm hiện tại
            user = self.get_user_by_id(user_id)
            if user:
                self.check_and_add_badges(user_id, user['points'])
        finally:
            conn.close()
    
    def check_and_add_badges(self, user_id, total_points):
        """Gán badges dựa theo mốc điểm trong bảng badges.points_required"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                # Lấy các badge có yêu cầu điểm <= tổng điểm
                cursor.execute('''
                    SELECT id FROM badges WHERE points_required <= %s
                ''', (total_points,))
                eligible_badges = [row['id'] for row in cursor.fetchall()]

                if not eligible_badges:
                    return

                # Lấy các badge user đã có
                cursor.execute('''
                    SELECT badge_id FROM user_badges WHERE user_id = %s
                ''', (user_id,))
                owned = {row['badge_id'] for row in cursor.fetchall()}

                # Thêm các badge còn thiếu
                for badge_id in eligible_badges:
                    if badge_id not in owned:
                        cursor.execute('''
                            INSERT INTO user_badges (user_id, badge_id)
                            VALUES (%s, %s)
                        ''', (user_id, badge_id))
            conn.commit()
        finally:
            conn.close()
    
    def get_user_badges(self, user_id):
        """Lấy danh sách badge của người dùng"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT b.* FROM badges b
                    JOIN user_badges ub ON b.id = ub.badge_id
                    WHERE ub.user_id = %s
                ''', (user_id,))
                return cursor.fetchall()
        finally:
            conn.close()
    
    def save_project(self, user_id, name, data, project_type='blockly'):
        """Lưu dự án mới"""
        conn = self.get_connection()
        try:
            project_id = str(uuid.uuid4())
            with conn.cursor() as cursor:
                cursor.execute('''
                    INSERT INTO projects (id, user_id, name, data, project_type)
                    VALUES (%s, %s, %s, %s, %s)
                ''', (project_id, user_id, name, data, project_type))
            conn.commit()
            return project_id
        finally:
            conn.close()
    
    def get_user_projects(self, user_id):
        """Lấy danh sách dự án của người dùng"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT * FROM projects WHERE user_id = %s ORDER BY updated_at DESC
                ''', (user_id,))
                return cursor.fetchall()
        finally:
            conn.close()
    
    def update_project(self, project_id, user_id, name, data):
        """Cập nhật dự án"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    UPDATE projects SET name = %s, data = %s, updated_at = CURRENT_TIMESTAMP
                    WHERE id = %s AND user_id = %s
                ''', (name, data, project_id, user_id))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()
    
    def delete_project(self, project_id, user_id):
        """Xóa dự án"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('DELETE FROM projects WHERE id = %s AND user_id = %s', (project_id, user_id))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()
    
    def get_lessons_by_class(self, class_name):
        """Lấy danh sách bài học theo lớp"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT * FROM lessons WHERE class_name = %s ORDER BY created_at, id
                ''', (class_name,))
                return cursor.fetchall()
        finally:
            conn.close()

    # ====== Bổ sung cho chức năng giáo viên ======
    def get_all_lessons(self):
        """Lấy tất cả bài học (dành cho giáo viên)"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('SELECT * FROM lessons ORDER BY class_name, created_at, id')
                return cursor.fetchall()
        finally:
            conn.close()

    def get_questions_by_lesson(self, lesson_id):
        """Lấy câu hỏi của một bài học"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT * FROM questions WHERE lesson_id = %s ORDER BY created_at
                ''', (lesson_id,))
                return cursor.fetchall()
        finally:
            conn.close()

    def get_all_questions(self):
        """Lấy tất cả câu hỏi (dành cho giáo viên)"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('SELECT * FROM questions ORDER BY created_at DESC')
                return cursor.fetchall()
        finally:
            conn.close()

    def create_question(self, lesson_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, points):
        """Tạo câu hỏi mới"""
        conn = self.get_connection()
        try:
            question_id = str(uuid.uuid4())
            with conn.cursor() as cursor:
                cursor.execute('''
                    INSERT INTO questions (id, lesson_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, points)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ''', (question_id, lesson_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, points))
            conn.commit()
            return question_id
        finally:
            conn.close()

    def update_question(self, question_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, points):
        """Cập nhật câu hỏi"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    UPDATE questions
                    SET question_text = %s,
                        option_a = %s,
                        option_b = %s,
                        option_c = %s,
                        option_d = %s,
                        correct_answer = %s,
                        explanation = %s,
                        points = %s
                    WHERE id = %s
                ''', (question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, points, question_id))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def delete_question(self, question_id):
        """Xóa câu hỏi"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('DELETE FROM questions WHERE id = %s', (question_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def get_all_students(self):
        """Lấy tất cả học sinh"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("SELECT id, username, class_name, points, created_at FROM users WHERE role = 'student' ORDER BY created_at DESC")
                return cursor.fetchall()
        finally:
            conn.close()

    def get_students_by_class(self, class_name):
        """Lấy danh sách học sinh theo lớp"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute("""
                    SELECT id, username, class_name, points, created_at
                    FROM users
                    WHERE role = 'student' AND class_name = %s
                    ORDER BY created_at DESC
                """, (class_name,))
                return cursor.fetchall()
        finally:
            conn.close()

    def get_all_progress(self):
        """Tiến độ học tập của tất cả học sinh (dành cho giáo viên)"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT lp.*, u.username, u.class_name, l.title AS lesson_title, l.points AS lesson_points
                    FROM learning_progress lp
                    JOIN users u ON lp.user_id = u.id
                    JOIN lessons l ON lp.lesson_id = l.id
                    ORDER BY lp.updated_at DESC
                ''')
                return cursor.fetchall()
        finally:
            conn.close()

    def get_all_code_executions(self):
        """Lấy tất cả log chạy code (giáo viên)"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT ce.*, u.username, u.class_name
                    FROM code_executions ce
                    JOIN users u ON ce.user_id = u.id
                    ORDER BY ce.executed_at DESC
                ''')
                return cursor.fetchall()
        finally:
            conn.close()

    def get_code_executions_by_user(self, user_id):
        """Lấy log chạy code theo user"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT * FROM code_executions WHERE user_id = %s ORDER BY executed_at DESC
                ''', (user_id,))
                return cursor.fetchall()
        finally:
            conn.close()
    
    def save_quiz_result(self, user_id, lesson_id, question_id, selected_answer, is_correct, points_earned):
        """Lưu kết quả bài quiz"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    INSERT INTO quiz_results (user_id, lesson_id, question_id, selected_answer, is_correct, points_earned)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """
                    cursor.execute(sql, (user_id, lesson_id, question_id, selected_answer, is_correct, points_earned))
                    conn.commit()
                    return True
        except Exception as e:
            print(f"Error saving quiz result: {e}")
            return False

    def get_all_quiz_results(self):
        """Lấy tất cả kết quả quiz cho giáo viên"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    SELECT 
                        qr.id,
                        u.username as student_name,
                        u.class_name,
                        l.title as lesson_title,
                        q.question_text,
                        qr.selected_answer,
                        qr.is_correct,
                        qr.points_earned,
                        qr.answered_at,
                        q.correct_answer,
                        q.explanation
                    FROM quiz_results qr
                    JOIN users u ON qr.user_id = u.id
                    JOIN lessons l ON qr.lesson_id = l.id
                    JOIN questions q ON qr.question_id = q.id
                    ORDER BY qr.answered_at DESC
                    """
                    cursor.execute(sql)
                    return cursor.fetchall()
        except Exception as e:
            print(f"Error getting all quiz results: {e}")
            return []

    def get_all_quiz_results_aggregated(self):
        """Lấy kết quả quiz đã tổng hợp theo (user, lesson) cho giáo viên"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    SELECT 
                        u.username AS student_name,
                        u.class_name,
                        l.title AS lesson_title,
                        qr.user_id,
                        qr.lesson_id,
                        COUNT(*) AS total_questions,
                        SUM(qr.is_correct) AS correct_answers,
                        SUM(q.points) AS total_points,
                        SUM(qr.points_earned) AS points_earned,
                        MAX(qr.answered_at) AS answered_at
                    FROM quiz_results qr
                    JOIN users u ON qr.user_id = u.id
                    JOIN lessons l ON qr.lesson_id = l.id
                    JOIN questions q ON qr.question_id = q.id
                    GROUP BY qr.user_id, qr.lesson_id
                    ORDER BY answered_at DESC
                    """
                    cursor.execute(sql)
                    return cursor.fetchall()
        except Exception as e:
            print(f"Error getting aggregated quiz results: {e}")
            return []

    def get_user_quiz_results(self, user_id):
        """Lấy kết quả quiz của một học sinh"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    SELECT 
                        qr.id,
                        l.title as lesson_title,
                        q.question_text,
                        qr.selected_answer,
                        qr.is_correct,
                        qr.points_earned,
                        qr.answered_at,
                        q.correct_answer,
                        q.explanation
                    FROM quiz_results qr
                    JOIN lessons l ON qr.lesson_id = l.id
                    JOIN questions q ON qr.question_id = q.id
                    WHERE qr.user_id = %s
                    ORDER BY qr.answered_at DESC
                    """
                    cursor.execute(sql, (user_id,))
                    return cursor.fetchall()
        except Exception as e:
            print(f"Error getting user quiz results: {e}")
            return []

    def get_user_quiz_results_aggregated(self, user_id):
        """Lấy kết quả quiz đã tổng hợp theo (lesson) cho một học sinh"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    SELECT 
                        l.title AS lesson_title,
                        qr.user_id,
                        qr.lesson_id,
                        COUNT(*) AS total_questions,
                        SUM(qr.is_correct) AS correct_answers,
                        SUM(q.points) AS total_points,
                        SUM(qr.points_earned) AS points_earned,
                        MAX(qr.answered_at) AS answered_at
                    FROM quiz_results qr
                    JOIN lessons l ON qr.lesson_id = l.id
                    JOIN questions q ON qr.question_id = q.id
                    WHERE qr.user_id = %s
                    GROUP BY qr.lesson_id
                    ORDER BY answered_at DESC
                    """
                    cursor.execute(sql, (user_id,))
                    return cursor.fetchall()
        except Exception as e:
            print(f"Error getting aggregated results for user: {e}")
            return []

    def get_quiz_results_by_lesson(self, lesson_id):
        """Lấy kết quả quiz theo bài học"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    SELECT 
                        qr.id,
                        u.username as student_name,
                        u.class_name,
                        q.question_text,
                        qr.selected_answer,
                        qr.is_correct,
                        qr.points_earned,
                        qr.answered_at,
                        q.correct_answer
                    FROM quiz_results qr
                    JOIN users u ON qr.user_id = u.id
                    JOIN questions q ON qr.question_id = q.id
                    WHERE qr.lesson_id = %s
                    ORDER BY qr.answered_at DESC
                    """
                    cursor.execute(sql, (lesson_id,))
                    return cursor.fetchall()
        except Exception as e:
            print(f"Error getting lesson quiz results: {e}")
            return []

    def get_statistics(self):
        """Lấy thống kê tổng quan"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    # Đếm tổng số học sinh
                    cursor.execute("SELECT COUNT(*) FROM users WHERE role = 'student'")
                    total_students = cursor.fetchone()['COUNT(*)']
                    
                    # Đếm tổng số bài học
                    cursor.execute("SELECT COUNT(*) FROM lessons")
                    total_lessons = cursor.fetchone()['COUNT(*)']
                    
                    # Đếm tổng số câu hỏi
                    cursor.execute("SELECT COUNT(*) FROM questions")
                    total_questions = cursor.fetchone()['COUNT(*)']
                    
                    # Đếm tổng số bài quiz đã nộp
                    cursor.execute("SELECT COUNT(DISTINCT CONCAT(user_id, lesson_id)) FROM quiz_results")
                    total_quiz_results = cursor.fetchone()['COUNT(DISTINCT CONCAT(user_id, lesson_id))']
                    
                    # Đếm tổng số lần chạy code
                    cursor.execute("SELECT COUNT(*) FROM code_executions")
                    total_code_executions = cursor.fetchone()['COUNT(*)']
                    
                    return {
                        'total_students': total_students,
                        'total_lessons': total_lessons,
                        'total_questions': total_questions,
                        'total_quiz_results': total_quiz_results,
                        'total_code_executions': total_code_executions
                    }
        except Exception as e:
            print(f"Error getting statistics: {e}")
            return {
                'total_students': 0,
                'total_lessons': 0,
                'total_questions': 0,
                'total_quiz_results': 0,
                'total_code_executions': 0
            }

    def add_user_points(self, user_id, points):
        """Cộng điểm cho user"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = "UPDATE users SET points = points + %s WHERE id = %s"
                    cursor.execute(sql, (points, user_id))
                    conn.commit()
                    return True
        except Exception as e:
            print(f"Error adding user points: {e}")
            return False

    def save_learning_progress(self, user_id, lesson_id, completed, score, completed_at=None):
        """Lưu tiến độ học tập"""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cursor:
                    sql = """
                    INSERT INTO learning_progress (user_id, lesson_id, completed, score, completed_at)
                    VALUES (%s, %s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE
                    completed = VALUES(completed),
                    score = VALUES(score),
                    completed_at = VALUES(completed_at),
                    updated_at = CURRENT_TIMESTAMP
                    """
                    cursor.execute(sql, (user_id, lesson_id, completed, score, completed_at))
                    conn.commit()
                    return True
        except Exception as e:
            print(f"Error saving learning progress: {e}")
            return False
    
    def get_user_progress(self, user_id):
        """Lấy tiến độ học tập của người dùng"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT lp.*, l.title, l.points as lesson_points
                    FROM learning_progress lp
                    JOIN lessons l ON lp.lesson_id = l.id
                    WHERE lp.user_id = %s
                ''', (user_id,))
                return cursor.fetchall()
        finally:
            conn.close()
    
    def log_code_execution(self, user_id, code, language='javascript', output='', error='', project_id=None):
        """Ghi log việc chạy code"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    INSERT INTO code_executions (user_id, project_id, code, language, output, error)
                    VALUES (%s, %s, %s, %s, %s, %s)
                ''', (user_id, project_id, code, language, output, error))
            conn.commit()
        finally:
            conn.close()

    def save_game_progress(self, user_id, challenge_id, code, language, completed, points):
        """Lưu tiến độ hoàn thành thử thách game"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    INSERT INTO game_progress (user_id, challenge_id, code, language, completed, points, completed_at)
                    VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
                    ON DUPLICATE KEY UPDATE
                    code = VALUES(code),
                    language = VALUES(language),
                    completed = VALUES(completed),
                    points = VALUES(points),
                    completed_at = VALUES(completed_at),
                    updated_at = CURRENT_TIMESTAMP
                ''', (user_id, challenge_id, code, language, completed, points))
            conn.commit()
            return True
        except Exception as e:
            print(f"Error saving game progress: {e}")
            return False
        finally:
            conn.close()

    def get_user_game_progress(self, user_id):
        """Lấy tiến độ game của user"""
        conn = self.get_connection()
        try:
            with conn.cursor() as cursor:
                cursor.execute('''
                    SELECT challenge_id, completed, points, completed_at, updated_at
                    FROM game_progress
                    WHERE user_id = %s
                    ORDER BY completed_at DESC
                ''', (user_id,))
                return cursor.fetchall()
        except Exception as e:
            print(f"Error getting game progress: {e}")
            return []
        finally:
            conn.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Tiện ích kiểm tra và khởi tạo MySQL cho ứng dụng.')
    parser.add_argument('action', nargs='?', default='test', choices=['test', 'init'], help='Hành động: test (mặc định) hoặc init')
    args = parser.parse_args()

    db = Database()

    if args.action == 'test':
        exit_code = db.test_connection()
        raise SystemExit(exit_code)
    elif args.action == 'init':
        db.init_database()
        raise SystemExit(0)