ALTER TABLE customer_accounts
  ADD COLUMN password_algorithm TEXT NOT NULL DEFAULT 'pbkdf2-sha256'
  CHECK(password_algorithm = 'pbkdf2-sha256');
