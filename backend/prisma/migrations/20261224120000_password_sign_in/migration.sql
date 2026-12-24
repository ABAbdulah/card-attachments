-- Hash of the password. Empty for accounts made earlier with an emailed code, until they set one.
ALTER TABLE "users" ADD COLUMN "password_hash" TEXT;
