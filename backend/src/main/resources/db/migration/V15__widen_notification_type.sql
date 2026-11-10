-- Widen notifications.type to fit Road Manager appointment values (> 30 chars)
ALTER TABLE notifications ALTER COLUMN type TYPE varchar(60);