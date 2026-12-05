INSERT INTO roles (name) VALUES
  ('user'),
  ('moderator'),
  ('admin')
ON CONFLICT DO NOTHING;

INSERT INTO permissions (name) VALUES
  ('read_messages'),
  ('send_message'),
  ('delete_any_message'),
  ('manage_users')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM   roles r
JOIN   permissions p
  ON   (r.name = 'user'      AND p.name IN ('read_messages', 'send_message'))
  OR   (r.name = 'moderator' AND p.name IN ('read_messages', 'send_message', 'delete_any_message'))
  OR   (r.name = 'admin')
ON CONFLICT DO NOTHING;
