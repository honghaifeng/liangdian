import os
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.getenv("DB_PATH", str(BASE_DIR / "var" / "app.db")))

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
  openid TEXT PRIMARY KEY,
  nickname TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  openid TEXT NOT NULL,
  route_id INTEGER NOT NULL,
  route_name TEXT NOT NULL,
  route_image TEXT NOT NULL,
  level TEXT NOT NULL,
  session_index INTEGER NOT NULL,
  session_date TEXT NOT NULL,
  session_week TEXT NOT NULL,
  adults INTEGER NOT NULL,
  children INTEGER NOT NULL,
  adult_price INTEGER NOT NULL,
  child_price INTEGER NOT NULL,
  travelers TEXT NOT NULL,
  coupon_amount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expire_at INTEGER NOT NULL,
  paid_at INTEGER,
  refunded_at INTEGER,
  notice_enabled INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_orders_openid ON orders(openid, created_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  openid TEXT NOT NULL,
  route_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (openid, route_id)
);

CREATE TABLE IF NOT EXISTS travelers (
  id TEXT PRIMARY KEY,
  openid TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  id_card TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_travelers_openid ON travelers(openid, created_at DESC);

CREATE TABLE IF NOT EXISTS contracts (
  openid TEXT NOT NULL,
  order_id TEXT NOT NULL,
  signed_at INTEGER NOT NULL,
  PRIMARY KEY (openid, order_id)
);

CREATE TABLE IF NOT EXISTS invoices (
  order_id TEXT PRIMARY KEY,
  openid TEXT NOT NULL,
  title_type TEXT NOT NULL,
  title TEXT NOT NULL,
  tax_no TEXT,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS catalog_routes (
  id INTEGER PRIMARY KEY,
  payload TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS catalog_categories (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  bg TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
"""


def get_conn() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(SCHEMA)
        columns = {row[1] for row in conn.execute("PRAGMA table_info(users)")}
        if "avatar" not in columns:
            conn.execute("ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT ''")
        # 清理历史版本写入的假资料，改由用户主动设置
        conn.execute(
            "UPDATE users SET nickname='微信用户', phone='' "
            "WHERE nickname='张亮点' AND phone='13800000000'"
        )
