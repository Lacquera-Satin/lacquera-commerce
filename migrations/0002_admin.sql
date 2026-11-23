CREATE TABLE admin_credentials (
  id INTEGER PRIMARY KEY CHECK(id=1),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  iterations INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  admin_id INTEGER NOT NULL REFERENCES admin_credentials(id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX admin_session_expiry ON admin_sessions(expires_at);
