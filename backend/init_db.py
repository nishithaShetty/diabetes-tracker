"""
Create the glucose_tracker database and users table.
Run from project root: npm run db:init
"""
from pathlib import Path

import pymysql

from config import MYSQL_DB, MYSQL_HOST, MYSQL_PASSWORD, MYSQL_PORT, MYSQL_USER

SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"

FOOD_CATEGORIES = [
    ("Carbs", "Carbohydrates"),
    ("Sugar", "Sugar"),
    ("Protein", "Protein"),
    ("Fiber", "Fiber"),
]

EXERCISE_TYPES = [
    ("Cardio", "Cardiovascular exercise"),
    ("Strength training", "Strength and resistance"),
    ("Flexibility", "Stretching and mobility"),
    ("Other", "Other exercise"),
]

MEAL_TYPES = [
    ("Breakfast", "Morning meal"),
    ("Lunch", "Midday meal"),
    ("Snack", "Between-meal snack"),
    ("Dinner", "Evening meal"),
]


def _statements(sql: str):
    for part in sql.split(";"):
        stmt = part.strip()
        if stmt:
            yield stmt


def _column_exists(cur, table, column):
    cur.execute(
        """
        SELECT COUNT(*) AS cnt
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND COLUMN_NAME = %s
        """,
        (MYSQL_DB, table, column),
    )
    return cur.fetchone()["cnt"] > 0


def _ensure_reference_object(cur, parent_name, description):
    cur.execute(
        """
        SELECT reference_object_id
        FROM reference_object
        WHERE reference_parent_name = %s
        LIMIT 1
        """,
        (parent_name,),
    )
    row = cur.fetchone()
    if row:
        return row["reference_object_id"]

    cur.execute(
        """
        INSERT INTO reference_object (reference_parent_name, description)
        VALUES (%s, %s)
        """,
        (parent_name, description),
    )
    print(f"Created reference_object {parent_name}")
    return cur.lastrowid


def _seed_reference_entries(cur, parent_name, entries, *, object_description=None):
    if object_description:
        _ensure_reference_object(cur, parent_name, object_description)

    cur.execute(
        """
        SELECT reference_object_id
        FROM reference_object
        WHERE reference_parent_name = %s
        LIMIT 1
        """,
        (parent_name,),
    )
    row = cur.fetchone()
    if not row:
        print(f"{parent_name} reference_object not found — skipping seed")
        return

    object_id = row["reference_object_id"]
    for name, description in entries:
        cur.execute(
            """
            SELECT reference_id FROM reference_table
            WHERE reference_object_id = %s AND reference_name = %s
            """,
            (object_id, name),
        )
        if cur.fetchone():
            continue
        cur.execute(
            """
            INSERT INTO reference_table (reference_object_id, reference_name, description)
            VALUES (%s, %s, %s)
            """,
            (object_id, name, description),
        )
    print(f"Seeded {parent_name} references")


def _table_exists(cur, table):
    cur.execute(
        """
        SELECT COUNT(*) AS cnt
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s
        """,
        (MYSQL_DB, table),
    )
    return cur.fetchone()["cnt"] > 0


def _migrate_food_category_from_mapping(cur):
    if not _table_exists(cur, "food_category_mapping"):
        return

    cur.execute(
        """
        SELECT fd.food_id
        FROM food_data fd
        WHERE fd.food_category IS NULL OR fd.meal_type IS NULL
        """
    )
    food_ids = [row["food_id"] for row in cur.fetchall()]
    if not food_ids:
        return

    for food_id in food_ids:
        cur.execute(
            """
            SELECT GROUP_CONCAT(r.reference_id ORDER BY r.reference_id) AS ids
            FROM food_category_mapping fcm
            JOIN reference_table r ON r.reference_id = fcm.reference_id
            JOIN reference_object o ON o.reference_object_id = r.reference_object_id
            WHERE fcm.food_id = %s AND o.reference_parent_name = 'FOOD_CATEGORY'
            """,
            (food_id,),
        )
        nutrient_ids = (cur.fetchone() or {}).get("ids")

        cur.execute(
            """
            SELECT r.reference_id
            FROM food_category_mapping fcm
            JOIN reference_table r ON r.reference_id = fcm.reference_id
            JOIN reference_object o ON o.reference_object_id = r.reference_object_id
            WHERE fcm.food_id = %s AND o.reference_parent_name = 'MEAL_TYPE'
            LIMIT 1
            """,
            (food_id,),
        )
        meal_row = cur.fetchone()
        meal_type_id = meal_row["reference_id"] if meal_row else None

        if nutrient_ids or meal_type_id:
            cur.execute(
                """
                UPDATE food_data
                SET food_category = COALESCE(food_category, %s),
                    meal_type = COALESCE(meal_type, %s)
                WHERE food_id = %s
                """,
                (nutrient_ids, meal_type_id, food_id),
            )

    print("Migrated food_category/meal_type from food_category_mapping where needed")


def migrate(conn):
    with conn.cursor(pymysql.cursors.DictCursor) as cur:
        if not _column_exists(cur, "food_data", "food_name"):
            cur.execute(
                """
                ALTER TABLE food_data
                ADD COLUMN food_name VARCHAR(255) NOT NULL DEFAULT '' AFTER food_id
                """
            )
            print("Added food_name column to food_data")

        if not _column_exists(cur, "exercise_data", "notes"):
            cur.execute(
                """
                ALTER TABLE exercise_data
                ADD COLUMN notes VARCHAR(500) NULL AFTER calories_burned
                """
            )
            print("Added notes column to exercise_data")

        if not _column_exists(cur, "food_data", "food_category"):
            cur.execute(
                """
                ALTER TABLE food_data
                ADD COLUMN food_category VARCHAR(255) NULL AFTER notes
                """
            )
            print("Added food_category column to food_data")

        if not _column_exists(cur, "food_data", "meal_type"):
            cur.execute(
                """
                ALTER TABLE food_data
                ADD COLUMN meal_type INT NULL AFTER food_category
                """
            )
            print("Added meal_type column to food_data")

        _migrate_food_category_from_mapping(cur)

        _seed_reference_entries(cur, "FOOD_CATEGORY", FOOD_CATEGORIES)
        _seed_reference_entries(cur, "EXERCISE_TYPE", EXERCISE_TYPES)
        _seed_reference_entries(
            cur,
            "MEAL_TYPE",
            MEAL_TYPES,
            object_description="Meal times (breakfast, lunch, etc.)",
        )


def main():
    sql = SCHEMA_PATH.read_text(encoding="utf-8")
    conn = pymysql.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        port=MYSQL_PORT,
        charset="utf8mb4",
        autocommit=True,
        cursorclass=pymysql.cursors.DictCursor,
    )
    try:
        with conn.cursor() as cur:
            for stmt in _statements(sql):
                try:
                    cur.execute(stmt)
                except pymysql.err.OperationalError as exc:
                    if exc.args[0] not in (1050, 1824):
                        raise
        migrate(conn)
        print(f"Initialized database from {SCHEMA_PATH.name}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
