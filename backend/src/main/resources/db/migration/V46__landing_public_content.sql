-- Public landing content: hero photographs, copy slides, FAQs, chatbot prompts
-- and community activities. Additive and idempotent: each block seeds only when
-- that table has no live rows, so an administrator's own content is never
-- overwritten and a re-run is a no-op.

-- ---------------------------------------------------------------- hero images
INSERT INTO hero_images (image_path, alt_text, caption, sort_order, is_active)
SELECT * FROM (VALUES
    ('/assets/images/1529156069898-49953e39b3ac.jpg',
     'A diverse group of friends laughing together outdoors in warm light',
     'Real people, real moments', 0, TRUE),
    ('/assets/images/1543269865-cbf427effbad.jpg',
     'Friends sharing a warm embrace outdoors',
     'Connect beyond your usual circles', 1, TRUE),
    ('/assets/images/1531545514256-b1400bc00f31.jpg',
     'People meeting and talking together in a bright city',
     'Find your people wherever you are', 2, TRUE)
) AS v(image_path, alt_text, caption, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM hero_images WHERE deleted_at IS NULL);

-- ------------------------------------------------------------- landing slides
INSERT INTO landing_slides (title, subtitle, sort_order, is_active)
SELECT * FROM (VALUES
    ($slide$Real experiences, open to everyone$slide$,
     $slide$The people, places and days you will still be talking about next year — travel, wellness, culture and music, from providers you can trust.$slide$,
     0, TRUE),
    ($slide$Find your people, wherever you are$slide$,
     $slide$City hubs, communities and shared moments that turn a first hello into something you will remember.$slide$,
     1, TRUE),
    ($slide$Trusted providers, genuine connections$slide$,
     $slide$Book from verified providers and meet people who are looking for the same kind of connection you are.$slide$,
     2, TRUE)
) AS v(title, subtitle, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM landing_slides WHERE deleted_at IS NULL);

-- ---------------------------------------------------------------------- FAQs
INSERT INTO faqs (question, answer, category, sort_order, is_published)
SELECT * FROM (VALUES
    ('What is ROAD.rw?',
     'ROAD.rw is a trust-first platform for real connection: friendship, companionship and serious relationships, plus bookable experiences from verified providers. Every profile states what it is looking for, and identity checks keep the community genuine.',
     'Getting started', 0, TRUE),
    ('Who can join ROAD.rw?',
     'Anyone aged 18 or over who wants an honest, respectful connection. Members include individuals looking for friendship or love, the diaspora staying close to home, and verified providers and organisations offering experiences.',
     'Getting started', 1, TRUE),
    ('How do I create an account?',
     'Choose Join Now, enter your email and a password, then verify your email address. You can complete your profile and preferences in a few minutes; the experience catalogue is visible before you sign up.',
     'Getting started', 2, TRUE),
    ('How do I become a provider or organisation?',
     'Apply through the partner application form with your business details. Our team reviews every application before approval. You can track the status in your partner portal: Pending, Approved or Rejected with a reason.',
     'Providers', 3, TRUE),
    ('What does provider approval involve?',
     'We check your identity or business documents, the categories you offer and your contact details. Until an administrator approves the application, your portal shows the review status and listings cannot be published.',
     'Providers', 4, TRUE),
    ('How do I book an experience?',
     'Browse the Experiences catalogue, open an experience and choose an available date. Sign in or create an account to complete the booking. You will see the total in FRW before confirming and receive a receipt afterwards.',
     'Experiences', 5, TRUE),
    ('What payment methods do you accept?',
     'Payments are made in Rwandan Francs (FRW) through the supported mobile-money and card providers shown at checkout. The amount and exchange rate are locked when you confirm, so the price you see is the price you pay.',
     'Payments', 6, TRUE),
    ('Are prices shown in FRW?',
     'Yes. Every price on ROAD.rw is displayed in FRW, the platform base currency, with no hidden conversion step. If a provider prices in another currency, the server converts it and locks the rate onto your booking.',
     'Payments', 7, TRUE),
    ('Can I get a refund?',
     'Refund eligibility depends on the provider cancellation policy shown on the experience and on how close the booking is to its start time. Contact support from your booking or the chatbot and our team will review it.',
     'Payments', 8, TRUE),
    ('How do I join a community circle?',
     'Open the Community section and choose a circle that fits you. Joining requires an account so we can keep circles moderated and safe. After signing in you are returned to the circle you chose.',
     'Community', 9, TRUE),
    ('What are City Hubs?',
     'City Hubs bring members, local events and experiences together by city. You can see who is nearby, what is happening soon and which experiences other members are booking.',
     'Community', 10, TRUE),
    ('How does matching work?',
     'Matching considers your stated intentions, values, interests, lifestyle and location. Compatibility is explained in your Discover view rather than reduced to a single score, and you stay in control of who can contact you.',
     'Safety and privacy', 11, TRUE),
    ('How do I stay safe when meeting someone?',
     'Meet in a public place for a first meeting, tell someone you trust where you are going, and keep conversations on the platform until you feel comfortable. You can block or report any member at any time.',
     'Safety and privacy', 12, TRUE),
    ('Who can see my profile and photos?',
     'Only verified, signed-in members can see member profiles. You control your photo visibility and location precision, and Road Manager access is opt-in per profile and revocable at any time.',
     'Safety and privacy', 13, TRUE),
    ('How do I report a problem?',
     'Use the report action on a profile, message, moment or booking, or use the chatbot to leave a message for the support team. Reports are reviewed by our trust and safety team and treated confidentially.',
     'Safety and privacy', 14, TRUE),
    ('What is the photo-hide fee?',
     'Members who prefer not to show photos publicly can enable photo privacy. A small fee in FRW keeps the feature fair and prevents misuse; the current amount is shown before you confirm.',
     'Safety and privacy', 15, TRUE),
    ('How do I reset my password?',
     'Choose Forgot password on the sign-in screen and enter the email address on your account. We send a time-limited reset link. If it does not arrive, check spam or contact support.',
     'Account', 16, TRUE),
    ('How do I delete my account?',
     'Open Settings and choose Delete account, or contact support if you cannot sign in. We remove or anonymise your personal data in line with our privacy policy, while retaining records we are legally required to keep.',
     'Account', 17, TRUE),
    ('Is ROAD.rw available outside Rwanda?',
     'Yes. ROAD.rw is built for cross-border connection and the diaspora. You can browse across cities and countries, join City Hubs abroad and book experiences wherever verified providers operate.',
     'Getting started', 18, TRUE),
    ('How do I contact support?',
     'Use the chatbot on this page to leave a message, or email the support address shown in the contact section. Include the email on your account and as much detail as possible so we can help quickly.',
     'Account', 19, TRUE)
) AS v(question, answer, category, sort_order, is_published)
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE deleted_at IS NULL);

-- ---------------------------------------------------------- chatbot questions
INSERT INTO chatbot_questions (question, answer, sort_order, is_active)
SELECT * FROM (VALUES
    ('How do I register?',
     'Choose Join Now, enter your email and a password, then verify your email address. You can finish your profile and preferences in a few minutes; you can browse experiences before signing up.',
     0, TRUE),
    ('How do I become a provider?',
     'Apply through the partner application form with your business details and the categories you offer. Our team reviews every application; until it is approved your portal shows Pending and listings cannot be published.',
     1, TRUE),
    ('How do I book an experience?',
     'Browse Experiences, open one you like and choose an available date. Sign in or create an account to confirm. The total is shown in FRW before you pay, and your booking appears in your portal.',
     2, TRUE),
    ('What payment methods do you accept?',
     'Payments are made in FRW through the mobile-money and card providers shown at checkout. The amount and exchange rate are locked when you confirm, and a receipt is issued for every booking.',
     3, TRUE),
    ('How do I join a community circle?',
     'Open Community, choose the circle that fits you and select Join the circle. You will be asked to sign in or create an account so circles stay moderated and safe, then returned to the circle you chose.',
     4, TRUE),
    ('Contact support',
     'You can leave a message in this chat with your name, email and question. Our team reads every message and replies using the contact details you provide.',
     5, TRUE)
) AS v(question, answer, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM chatbot_questions WHERE deleted_at IS NULL);

-- ------------------------------------------------------ community activities
INSERT INTO community_activities (title, event_date, location, description, is_active)
SELECT * FROM (VALUES
    ('Newcomers Coffee Morning',
     (CURRENT_DATE + INTERVAL '7 days')::timestamp,
     'Kigali, Rwanda',
     'A relaxed morning for members who are new to the city. No agenda, just coffee and conversation.',
     TRUE),
    ('Diaspora Culture Night',
     (CURRENT_DATE + INTERVAL '14 days')::timestamp,
     'Online',
     'Share a dish, a song or a story from home with members across the diaspora.',
     TRUE),
    ('Sunrise Walk & Talk',
     (CURRENT_DATE + INTERVAL '21 days')::timestamp,
     'Huye, Rwanda',
     'An easy morning walk for members who prefer to meet outdoors and take things slowly.',
     TRUE)
) AS v(title, event_date, location, description, is_active)
WHERE NOT EXISTS (SELECT 1 FROM community_activities WHERE deleted_at IS NULL);
