import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class CustomerSchemaTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.execute('PRAGMA foreign_keys = ON')
        for name in ('0001_chat.sql', '0042_shop_orders.sql', '0045_customer_accounts.sql', '0046_customer_password_algorithm.sql'):
            self.db.executescript((ROOT / 'migrations' / name).read_text())
        self.db.execute(
            "INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
            ('a', 'person@example.com', 'hash', 'salt', 310000, 1, 1),
        )

    def tearDown(self):
        self.db.close()

    def test_email_uniqueness_ignores_case(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                "INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,created_at,updated_at) VALUES(?,?,?,?,?,?,?)",
                ('b', 'PERSON@example.com', 'hash', 'salt', 310000, 1, 1),
            )

    def test_algorithm_metadata_preserves_legacy_work_factor(self):
        self.assertEqual(self.db.execute("SELECT password_algorithm,password_iterations FROM customer_accounts WHERE id='a'").fetchone(), ('pbkdf2-sha256', 310000))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("UPDATE customer_accounts SET password_algorithm='unknown' WHERE id='a'")

    def test_session_requires_account_and_is_removed_with_owner(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO customer_sessions VALUES('bad','missing',1,2)")
        self.db.execute("INSERT INTO customer_sessions VALUES('hash','a',1,2)")
        self.db.execute("DELETE FROM customer_accounts WHERE id='a'")
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM customer_sessions").fetchone()[0], 0)

    def test_email_token_purpose_is_restricted(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO customer_email_tokens VALUES('hash','a','other',1,2,NULL)")

    def test_order_links_require_existing_order(self):
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO customer_order_links VALUES('missing','a',1)")

    def test_reference_limit_is_enforced_without_blocking_existing_items(self):
        self.db.executemany("INSERT INTO customer_saved_photos VALUES('a',?,1)", [(str(i),) for i in range(50)])
        self.db.execute("INSERT OR IGNORE INTO customer_saved_photos VALUES('a','1',1)")
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO customer_saved_photos VALUES('a','new',1)")


if __name__ == '__main__':
    unittest.main()
