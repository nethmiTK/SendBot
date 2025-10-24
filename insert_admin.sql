-- Admin account insert කිරීමට SQL
-- දැනට ඉන්න admin delete කර නැවුන් එකක් insert කරන්න

-- පළමුව ඉන්න admin සියල්ල delete කරන්න (Optional)
-- DELETE FROM admin WHERE username = 'admin';

-- Admin account insert කරන්න
INSERT INTO admin (
  username,
  email,
  password,
  first_name,
  last_name,
  contact_number,
  created_at,
  updated_at
) VALUES (
  'admin',
  'admin@smsplatform.com',
  '$2b$12$2UEaQQ/AHyLvoF7FqriH1uZBQE5tD8iR0EqWdbvKTg2ABctAnB/qW',
  'System',
  'Administrator',
  '+94700000000',
  NOW(),
  NOW()
);

-- Check කරන්න inserted ඉතිරු:
SELECT * FROM admin WHERE username = 'admin';
