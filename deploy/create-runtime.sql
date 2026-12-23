\set ON_ERROR_STOP on
-- Interactive psql only: password is entered without appearing in shell history.
CREATE ROLE lms_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
\password lms_runtime
