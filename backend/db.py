"""MySQL connection helper (PyMySQL — works on Windows)."""

import pymysql
from flask import g
from pymysql.cursors import DictCursor

from config import MYSQL_DB, MYSQL_HOST, MYSQL_PASSWORD, MYSQL_PORT, MYSQL_USER


def get_connection(*, db=None):
    return pymysql.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=db or MYSQL_DB,
        port=MYSQL_PORT,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=True,
    )


class MySQL:
    """Flask-friendly connection holder (similar to flask_mysqldb)."""

    def __init__(self, app=None):
        if app is not None:
            self.init_app(app)

    def init_app(self, app):
        app.teardown_appcontext(self._teardown)

    def connect(self):
        conn = g.get("_mysql_conn")
        if conn is not None:
            try:
                conn.ping(reconnect=True)
                return conn
            except pymysql.Error:
                try:
                    conn.close()
                except pymysql.Error:
                    pass

        conn = get_connection()
        g._mysql_conn = conn
        return conn

    def _teardown(self, _exc):
        conn = g.pop("_mysql_conn", None)
        if conn is not None:
            try:
                conn.close()
            except pymysql.Error:
                pass
