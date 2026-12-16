"""
Flask API — connects to MySQL and serves user data.
Run: python backend/app.py   (port 5000; CRA proxy forwards /api)
"""
import pymysql
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

from config import FLASK_DEBUG, FLASK_PORT
from db import MySQL

app = Flask(__name__)
CORS(app)
mysql = MySQL(app)


def _is_valid_email(email: str) -> bool:
    return "@" in email and "." in email.split("@")[-1]


def _user_to_json(row):
    created = row["created_at"]
    return {
        "userId": row["user_id"],
        "firstName": row["first_name"],
        "lastName": row["last_name"],
        "email": row["email"],
        "signupMethod": row["signup_method"],
        "isEmailVerified": bool(row["is_email_verified"]),
        "createdAt": created.isoformat() if hasattr(created, "isoformat") else str(created),
    }


@app.route("/")
def index():
    return "Flask MySQL connection working!"


@app.route("/api/health")
def health():
    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()
        return jsonify({"ok": True, "database": "connected"})
    except Exception as exc:
        return jsonify({"ok": False, "error": str(exc)}), 503


@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True) or {}
    first_name = (data.get("firstName") or "").strip()
    last_name = (data.get("lastName") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not first_name or not last_name:
        return jsonify({"error": "First and last name are required"}), 400
    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400
    if not _is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    password_hash = generate_password_hash(password)

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO users (first_name, last_name, email, password_hash, signup_method)
                VALUES (%s, %s, %s, %s, 'EMAIL')
                """,
                (first_name, last_name, email, password_hash),
            )
            user_id = cur.lastrowid
            cur.execute(
                """
                SELECT user_id, first_name, last_name, email,
                       signup_method, is_email_verified, created_at
                FROM users
                WHERE user_id = %s
                """,
                (user_id,),
            )
            row = cur.fetchone()
        return jsonify({"user": _user_to_json(row)}), 201
    except pymysql.IntegrityError:
        return jsonify({"error": "An account with this email already exists"}), 409
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400
    if not _is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, first_name, last_name, email, password_hash,
                       signup_method, is_email_verified, created_at
                FROM users
                WHERE email = %s
                """,
                (email,),
            )
            row = cur.fetchone()

        if not row or not check_password_hash(row["password_hash"], password):
            return jsonify({"error": "Invalid email or password"}), 401

        return jsonify({"user": _user_to_json(row)})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/users")
def get_users():
    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT user_id, first_name, last_name, email,
                       signup_method, is_email_verified, created_at
                FROM users
                ORDER BY created_at DESC
                """
            )
            rows = cur.fetchall()

        return jsonify({"users": [_user_to_json(row) for row in rows]})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


def _parse_reference_id(value):
    try:
        ref_id = int(value)
    except (TypeError, ValueError):
        return None
    return ref_id if ref_id > 0 else None


def _reference_belongs_to_parent(cur, reference_id, parent_name):
    cur.execute(
        """
        SELECT 1
        FROM reference_table r
        JOIN reference_object o ON o.reference_object_id = r.reference_object_id
        WHERE r.reference_id = %s AND o.reference_parent_name = %s
        LIMIT 1
        """,
        (reference_id, parent_name),
    )
    return cur.fetchone() is not None


@app.route("/api/references")
@app.route("/api/references/<parent_name>")
def list_references(parent_name=None):
    parent = (parent_name or request.args.get("parent") or "").strip().upper()

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if parent:
                cur.execute(
                    """
                    SELECT r.reference_id, r.reference_name, r.reference_number, r.description,
                           o.reference_parent_name
                    FROM reference_table r
                    JOIN reference_object o ON o.reference_object_id = r.reference_object_id
                    WHERE o.reference_parent_name = %s
                    ORDER BY r.reference_number, r.reference_name
                    """,
                    (parent,),
                )
                rows = cur.fetchall()
                items = [
                    {
                        "referenceId": row["reference_id"],
                        "name": row["reference_name"],
                        "referenceNumber": row["reference_number"],
                        "description": row["description"] or "",
                    }
                    for row in rows
                ]
                return jsonify({"parentName": parent, "items": items})

            cur.execute(
                """
                SELECT r.reference_id, r.reference_name, r.reference_number, r.description,
                       o.reference_parent_name
                FROM reference_table r
                JOIN reference_object o ON o.reference_object_id = r.reference_object_id
                ORDER BY o.reference_parent_name, r.reference_number, r.reference_name
                """
            )
            rows = cur.fetchall()

        references = {}
        for row in rows:
            parent_key = row["reference_parent_name"]
            references.setdefault(parent_key, []).append(
                {
                    "referenceId": row["reference_id"],
                    "name": row["reference_name"],
                    "referenceNumber": row["reference_number"],
                    "description": row["description"] or "",
                }
            )
        return jsonify({"references": references})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500



def _parse_user_id(data=None):
    raw = None
    if data is not None:
        raw = data.get("userId")
    if raw is None:
        raw = request.args.get("userId")
    try:
        user_id = int(raw)
    except (TypeError, ValueError):
        return None
    return user_id if user_id > 0 else None


def _normalize_time(value):
    if not value:
        return None
    text = str(value).strip()
    if len(text) == 5:
        return f"{text}:00"
    return text


def _format_time(value):
    if value is None:
        return ""
    if hasattr(value, "total_seconds"):
        secs = int(value.total_seconds())
        hours, rem = divmod(secs, 3600)
        minutes, _ = divmod(rem, 60)
        return f"{hours:02d}:{minutes:02d}"
    if hasattr(value, "strftime"):
        return value.strftime("%H:%M")
    text = str(value)
    parts = text.split(":")
    if len(parts) >= 2:
        try:
            return f"{int(parts[0]):02d}:{int(parts[1]):02d}"
        except ValueError:
            return text
    return text


def _format_date(value):
    if value is None:
        return ""
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value)


def _encode_category_ids(category_ids):
    if not category_ids:
        return None
    unique_ids = sorted({int(ref_id) for ref_id in category_ids})
    return ",".join(str(ref_id) for ref_id in unique_ids)


def _decode_category_ids(value):
    if value is None or value == "":
        return []
    return [part.strip() for part in str(value).split(",") if part.strip()]


def _meal_from_row(row):
    categories = _decode_category_ids(row.get("food_category"))
    meal_type_val = row.get("meal_type")
    meal_type = str(meal_type_val) if meal_type_val is not None else ""
    return _meal_to_json(row, categories, meal_type)


def _meal_to_json(row, categories, meal_type=""):
    created = row.get("created_at")
    return {
        "foodId": row["food_id"],
        "name": row.get("food_name") or "",
        "calories": row["calories"],
        "categories": categories,
        "mealType": meal_type,
        "date": _format_date(row["food_date"]),
        "time": _format_time(row["food_time"]),
        "notes": row["notes"] or "",
        "createdAt": created.isoformat() if hasattr(created, "isoformat") else str(created),
    }


def _validate_meal_payload(data):
    name = (data.get("name") or "").strip()
    date = (data.get("date") or "").strip()
    time = (data.get("time") or "").strip()
    notes = (data.get("notes") or "").strip()
    categories = data.get("categories") or []
    meal_type_id = _parse_reference_id(data.get("mealType"))

    if not name:
        return None, "Name is required"
    if not date:
        return None, "Date is required"
    if not time:
        return None, "Time is required"
    if not meal_type_id:
        return None, "Food category is required"

    try:
        calories = int(data.get("calories"))
    except (TypeError, ValueError):
        return None, "Calories must be a valid number"
    if calories < 0:
        return None, "Calories must be zero or greater"

    if not isinstance(categories, list):
        categories = []

    category_ids = []
    for cat in categories:
        ref_id = _parse_reference_id(cat)
        if ref_id:
            category_ids.append(ref_id)

    return {
        "name": name,
        "date": date,
        "time": _normalize_time(time),
        "calories": calories,
        "notes": notes,
        "category_ids": category_ids,
        "food_category": _encode_category_ids(category_ids),
        "meal_type_id": meal_type_id,
    }, None


def _validate_meal_references(cur, payload):
    if not _reference_belongs_to_parent(cur, payload["meal_type_id"], "MEAL_TYPE"):
        return "Invalid food category"
    for ref_id in payload["category_ids"]:
        if not _reference_belongs_to_parent(cur, ref_id, "FOOD_CATEGORY"):
            return "Invalid nutrient category"
    return None


def _verify_meal_owner(cur, user_id, food_id):
    cur.execute(
        """
        SELECT 1 FROM food_user_mapping
        WHERE user_id = %s AND food_id = %s
        """,
        (user_id, food_id),
    )
    return cur.fetchone() is not None


@app.route("/api/meals")
def list_meals():
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT fd.food_id, fd.food_name, fd.food_date, fd.food_time,
                       fd.calories, fd.notes, fd.food_category, fd.meal_type, fd.created_at
                FROM food_data fd
                JOIN food_user_mapping fum ON fum.food_id = fd.food_id
                WHERE fum.user_id = %s
                ORDER BY fd.food_date DESC, fd.food_time DESC, fd.food_id DESC
                """,
                (user_id,),
            )
            rows = cur.fetchall()
            meals = [_meal_from_row(row) for row in rows]

        return jsonify({"meals": meals})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/meals/names")
def meal_name_suggestions():
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT DISTINCT fd.food_name
                FROM food_data fd
                JOIN food_user_mapping fum ON fum.food_id = fd.food_id
                WHERE fum.user_id = %s AND fd.food_name <> ''
                ORDER BY fd.food_name
                """,
                (user_id,),
            )
            names = [row["food_name"] for row in cur.fetchall()]

        return jsonify({"names": names})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/meals", methods=["POST"])
def create_meal():
    data = request.get_json(silent=True) or {}
    user_id = _parse_user_id(data)
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    payload, err = _validate_meal_payload(data)
    if err:
        return jsonify({"error": err}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            ref_err = _validate_meal_references(cur, payload)
            if ref_err:
                return jsonify({"error": ref_err}), 400

            cur.execute(
                """
                INSERT INTO food_data (
                    food_name, food_date, food_time, calories, notes,
                    food_category, meal_type
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    payload["name"],
                    payload["date"],
                    payload["time"],
                    payload["calories"],
                    payload["notes"],
                    payload["food_category"],
                    payload["meal_type_id"],
                ),
            )
            food_id = cur.lastrowid
            cur.execute(
                """
                INSERT INTO food_user_mapping (user_id, food_id)
                VALUES (%s, %s)
                """,
                (user_id, food_id),
            )
            cur.execute(
                """
                SELECT food_id, food_name, food_date, food_time, calories, notes,
                       food_category, meal_type, created_at
                FROM food_data
                WHERE food_id = %s
                """,
                (food_id,),
            )
            row = cur.fetchone()

        return jsonify({
            "meal": _meal_from_row(row)
        }), 201
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/meals/<int:food_id>", methods=["PUT"])
def update_meal(food_id):
    data = request.get_json(silent=True) or {}
    user_id = _parse_user_id(data)
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    payload, err = _validate_meal_payload(data)
    if err:
        return jsonify({"error": err}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _verify_meal_owner(cur, user_id, food_id):
                return jsonify({"error": "Meal not found"}), 404

            ref_err = _validate_meal_references(cur, payload)
            if ref_err:
                return jsonify({"error": ref_err}), 400

            cur.execute(
                """
                UPDATE food_data
                SET food_name = %s, food_date = %s, food_time = %s, calories = %s,
                    notes = %s, food_category = %s, meal_type = %s
                WHERE food_id = %s
                """,
                (
                    payload["name"],
                    payload["date"],
                    payload["time"],
                    payload["calories"],
                    payload["notes"],
                    payload["food_category"],
                    payload["meal_type_id"],
                    food_id,
                ),
            )
            cur.execute(
                """
                SELECT food_id, food_name, food_date, food_time, calories, notes,
                       food_category, meal_type, created_at
                FROM food_data
                WHERE food_id = %s
                """,
                (food_id,),
            )
            row = cur.fetchone()

        return jsonify({
            "meal": _meal_from_row(row)
        })
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


def _validate_exercise_payload(data):
    type_id = _parse_reference_id(data.get("type"))
    date = (data.get("date") or "").strip()
    time = (data.get("time") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not type_id:
        return None, "Type is required"
    if not date:
        return None, "Date is required"
    if not time:
        return None, "Time is required"

    try:
        duration_minutes = int(data.get("durationMinutes"))
    except (TypeError, ValueError):
        return None, "Duration must be a valid number"
    if duration_minutes <= 0:
        return None, "Duration must be greater than zero"

    return {
        "type_id": type_id,
        "date": date,
        "time": _normalize_time(time),
        "duration_minutes": duration_minutes,
        "notes": notes,
    }, None


def _exercise_to_json(row):
    created = row.get("created_at")
    type_id = row.get("exercise_type_id")
    return {
        "exerciseId": row["exercise_id"],
        "type": str(type_id) if type_id else "",
        "durationMinutes": row["duration_minutes"],
        "date": _format_date(row["exercise_date"]),
        "time": _format_time(row["exercise_time"]),
        "notes": row.get("notes") or "",
        "caloriesBurned": row.get("calories_burned"),
        "createdAt": created.isoformat() if hasattr(created, "isoformat") else str(created),
    }


def _verify_exercise_owner(cur, user_id, exercise_id):
    cur.execute(
        """
        SELECT 1 FROM exercise_user_mapping
        WHERE user_id = %s AND exercise_id = %s
        """,
        (user_id, exercise_id),
    )
    return cur.fetchone() is not None


@app.route("/api/exercises")
def list_exercises():
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT ed.exercise_id, ed.exercise_date, ed.exercise_time,
                       ed.exercise_type_id, ed.duration_minutes, ed.calories_burned,
                       ed.notes, ed.created_at
                FROM exercise_data ed
                JOIN exercise_user_mapping eum ON eum.exercise_id = ed.exercise_id
                WHERE eum.user_id = %s
                ORDER BY ed.exercise_date DESC, ed.exercise_time DESC, ed.exercise_id DESC
                """,
                (user_id,),
            )
            rows = cur.fetchall()

        return jsonify({"exercises": [_exercise_to_json(row) for row in rows]})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/exercises", methods=["POST"])
def create_exercise():
    data = request.get_json(silent=True) or {}
    user_id = _parse_user_id(data)
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    payload, err = _validate_exercise_payload(data)
    if err:
        return jsonify({"error": err}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _reference_belongs_to_parent(cur, payload["type_id"], "EXERCISE_TYPE"):
                return jsonify({"error": "Invalid exercise type"}), 400

            cur.execute(
                """
                INSERT INTO exercise_data (
                    exercise_date, exercise_time, exercise_type_id,
                    duration_minutes, notes
                )
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    payload["date"],
                    payload["time"],
                    payload["type_id"],
                    payload["duration_minutes"],
                    payload["notes"],
                ),
            )
            exercise_id = cur.lastrowid
            cur.execute(
                """
                INSERT INTO exercise_user_mapping (exercise_id, user_id)
                VALUES (%s, %s)
                """,
                (exercise_id, user_id),
            )
            cur.execute(
                """
                SELECT ed.exercise_id, ed.exercise_date, ed.exercise_time,
                       ed.exercise_type_id, ed.duration_minutes, ed.calories_burned,
                       ed.notes, ed.created_at
                FROM exercise_data ed
                WHERE ed.exercise_id = %s
                """,
                (exercise_id,),
            )
            row = cur.fetchone()

        return jsonify({"exercise": _exercise_to_json(row)}), 201
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/exercises/<int:exercise_id>", methods=["PUT"])
def update_exercise(exercise_id):
    data = request.get_json(silent=True) or {}
    user_id = _parse_user_id(data)
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    payload, err = _validate_exercise_payload(data)
    if err:
        return jsonify({"error": err}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _verify_exercise_owner(cur, user_id, exercise_id):
                return jsonify({"error": "Exercise not found"}), 404

            if not _reference_belongs_to_parent(cur, payload["type_id"], "EXERCISE_TYPE"):
                return jsonify({"error": "Invalid exercise type"}), 400

            cur.execute(
                """
                UPDATE exercise_data
                SET exercise_date = %s, exercise_time = %s, exercise_type_id = %s,
                    duration_minutes = %s, notes = %s
                WHERE exercise_id = %s
                """,
                (
                    payload["date"],
                    payload["time"],
                    payload["type_id"],
                    payload["duration_minutes"],
                    payload["notes"],
                    exercise_id,
                ),
            )
            cur.execute(
                """
                SELECT ed.exercise_id, ed.exercise_date, ed.exercise_time,
                       ed.exercise_type_id, ed.duration_minutes, ed.calories_burned,
                       ed.notes, ed.created_at
                FROM exercise_data ed
                WHERE ed.exercise_id = %s
                """,
                (exercise_id,),
            )
            row = cur.fetchone()

        return jsonify({"exercise": _exercise_to_json(row)})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/exercises/<int:exercise_id>", methods=["DELETE"])
def delete_exercise(exercise_id):
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _verify_exercise_owner(cur, user_id, exercise_id):
                return jsonify({"error": "Exercise not found"}), 404

            cur.execute(
                "DELETE FROM exercise_user_mapping WHERE exercise_id = %s AND user_id = %s",
                (exercise_id, user_id),
            )
            cur.execute("DELETE FROM exercise_data WHERE exercise_id = %s", (exercise_id,))

        return jsonify({"ok": True})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


def _weight_unit_to_db(unit):
    return "kg" if str(unit).strip().lower() == "kg" else "lb"


def _weight_unit_from_db(unit):
    return "kg" if unit == "kg" else "lbs"


def _weight_to_json(row):
    created = row.get("created_at")
    value = row["weight_value"]
    return {
        "weightId": row["weight_id"],
        "value": float(value),
        "unit": _weight_unit_from_db(row["weight_unit"]),
        "date": _format_date(row["weight_date"]),
        "createdAt": created.isoformat() if hasattr(created, "isoformat") else str(created),
    }


def _verify_weight_owner(cur, user_id, weight_id):
    cur.execute(
        """
        SELECT 1 FROM weight_user_mapping
        WHERE user_id = %s AND weight_id = %s
        """,
        (user_id, weight_id),
    )
    return cur.fetchone() is not None


def _validate_weight_payload(data):
    date = (data.get("date") or "").strip()
    unit = _weight_unit_to_db(data.get("unit"))

    if not date:
        return None, "Date is required"

    try:
        value = float(data.get("value"))
    except (TypeError, ValueError):
        return None, "Weight must be a valid number"
    if value <= 0:
        return None, "Weight must be greater than zero"

    return {"date": date, "value": value, "unit": unit}, None


@app.route("/api/weights")
def list_weights():
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT wd.weight_id, wd.weight_date, wd.weight_value,
                       wd.weight_unit, wd.created_at
                FROM weight_data wd
                JOIN weight_user_mapping wum ON wum.weight_id = wd.weight_id
                WHERE wum.user_id = %s
                ORDER BY wd.weight_date DESC, wd.weight_id DESC
                """,
                (user_id,),
            )
            rows = cur.fetchall()

        return jsonify({"weights": [_weight_to_json(row) for row in rows]})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/weights", methods=["POST"])
def create_weight():
    data = request.get_json(silent=True) or {}
    user_id = _parse_user_id(data)
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    payload, err = _validate_weight_payload(data)
    if err:
        return jsonify({"error": err}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO weight_data (weight_date, weight_value, weight_unit)
                VALUES (%s, %s, %s)
                """,
                (payload["date"], payload["value"], payload["unit"]),
            )
            weight_id = cur.lastrowid
            cur.execute(
                """
                INSERT INTO weight_user_mapping (weight_id, user_id)
                VALUES (%s, %s)
                """,
                (weight_id, user_id),
            )
            cur.execute(
                """
                SELECT weight_id, weight_date, weight_value, weight_unit, created_at
                FROM weight_data
                WHERE weight_id = %s
                """,
                (weight_id,),
            )
            row = cur.fetchone()

        return jsonify({"weight": _weight_to_json(row)}), 201
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/weights/<int:weight_id>", methods=["PUT"])
def update_weight(weight_id):
    data = request.get_json(silent=True) or {}
    user_id = _parse_user_id(data)
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    payload, err = _validate_weight_payload(data)
    if err:
        return jsonify({"error": err}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _verify_weight_owner(cur, user_id, weight_id):
                return jsonify({"error": "Weight entry not found"}), 404

            cur.execute(
                """
                UPDATE weight_data
                SET weight_date = %s, weight_value = %s, weight_unit = %s
                WHERE weight_id = %s
                """,
                (
                    payload["date"],
                    payload["value"],
                    payload["unit"],
                    weight_id,
                ),
            )
            cur.execute(
                """
                SELECT weight_id, weight_date, weight_value, weight_unit, created_at
                FROM weight_data
                WHERE weight_id = %s
                """,
                (weight_id,),
            )
            row = cur.fetchone()

        return jsonify({"weight": _weight_to_json(row)})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/weights/<int:weight_id>", methods=["DELETE"])
def delete_weight(weight_id):
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _verify_weight_owner(cur, user_id, weight_id):
                return jsonify({"error": "Weight entry not found"}), 404

            cur.execute(
                "DELETE FROM weight_user_mapping WHERE weight_id = %s AND user_id = %s",
                (weight_id, user_id),
            )
            cur.execute("DELETE FROM weight_data WHERE weight_id = %s", (weight_id,))

        return jsonify({"ok": True})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/meals/<int:food_id>", methods=["DELETE"])
def delete_meal(food_id):
    user_id = _parse_user_id()
    if not user_id:
        return jsonify({"error": "userId is required"}), 400

    try:
        conn = mysql.connect()
        with conn.cursor() as cur:
            if not _verify_meal_owner(cur, user_id, food_id):
                return jsonify({"error": "Meal not found"}), 404

            cur.execute(
                "DELETE FROM food_category_mapping WHERE food_id = %s", (food_id,)
            )
            cur.execute(
                "DELETE FROM food_user_mapping WHERE food_id = %s AND user_id = %s",
                (food_id, user_id),
            )
            cur.execute("DELETE FROM food_data WHERE food_id = %s", (food_id,))

        return jsonify({"ok": True})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.before_request
def _ensure_db_connection():
    mysql.connect()


if __name__ == "__main__":
    print(f"API listening on http://localhost:{FLASK_PORT}")
    app.run(debug=FLASK_DEBUG, port=FLASK_PORT)
