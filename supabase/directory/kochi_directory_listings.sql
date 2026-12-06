-- SpaceGo: real Kochi venues as "Not on SpaceGo yet" directory listings.
-- For PRODUCTION and the test site. Run on the test site (SpaceGo-Staging) first.
--
-- 64 real places: 39 coworking spaces, 8 auditoriums, 8 event venues and 9 car parks.
-- Each one is a directory entry (is_demo = true): the site shows its name, type, area,
-- map area and where the details come from, says it hasn't joined SpaceGo, and offers
-- "Ask SpaceGo for this space" instead of booking. Nothing here is invented:
--   * no prices, opening hours, amenities, ratings or reviews;
--   * capacity only where the public source gives one;
--   * photos are generic and captioned "Illustrative photo";
--   * the database refuses bookings for these listings (20261211).
-- Sources: the space's public listing pages, Wikipedia or OpenStreetMap (one per row).
-- When a venue joins SpaceGo, an admin can hand the listing to the venue's own account
-- or archive it and the venue lists itself.
--
-- Needs supabase/migrations/20261211_spacego_directory_listings.sql applied first.
-- Run in the SQL editor. It is one transaction: it either all applies or nothing changes.
-- Re-running it skips listings that already exist.
-- On the test site it also archives the older "demo-real-*" demo listings, which these replace.
-- To remove every directory listing later, see the commented block at the end.

BEGIN;

DO $$
BEGIN
  IF to_regprocedure('public.spacego_is_directory_listing(jsonb)') IS NULL THEN
    RAISE EXCEPTION 'Apply 20261211_spacego_directory_listings.sql first';
  END IF;
END
$$;

-- 1. The directory account that holds these listings. No password and a reserved .invalid
--    address, so nobody can sign in as it. (Same id the test site's demo host already uses.)
INSERT INTO auth.users (
  instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
)
SELECT
  '00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-00000000de01', 'authenticated', 'authenticated',
  'demo-host@spacego.invalid', '{"provider":"email","providers":["email"]}'::jsonb,
  '{"role":"owner","full_name":"SpaceGo directory"}'::jsonb, now(), now(), '', '', '', ''
WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-4000-8000-00000000de01');

-- 2. Make the directory account an admin for this transaction only, and act as it. Admin inserts
--    are published and approved in one step, and every step is logged under this account.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = '00000000-0000-4000-8000-00000000de01') THEN
    RAISE EXCEPTION 'Directory account profile was not created';
  END IF;
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  UPDATE public.profiles SET role = 'admin', full_name = 'SpaceGo directory'
  WHERE id = '00000000-0000-4000-8000-00000000de01';
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000de01', true);
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000de01","role":"authenticated"}', true);
END
$$;

-- 3. Test site only: archive the older demo listings (sample prices) that these replace.
UPDATE public.spacego_spaces
SET data = data || '{"status": "archived"}'::jsonb
WHERE id LIKE 'demo-real-%'
  AND data ->> 'owner_id' = '00000000-0000-4000-8000-00000000de01'
  AND data ->> 'status' IS DISTINCT FROM 'archived';

-- 4. The directory listings: one row per place, turned into the app's listing format below.
INSERT INTO public.spacego_spaces (id, data)
SELECT v.id, jsonb_strip_nulls(jsonb_build_object(
  'id', v.id,
  'slug', v.id,
  'title', v.title,
  'category', v.category,
  'headline', CASE v.category
      WHEN 'coworking' THEN 'Coworking space'
      WHEN 'auditorium' THEN 'Auditorium'
      WHEN 'event_space' THEN 'Event venue'
      ELSE 'Car park' END || ' in ' || v.landmark || ', Kochi',
  'description', concat_ws(E'\n\n',
      format('%s is %s in Kochi (%s).', v.title,
             CASE v.category WHEN 'coworking' THEN 'a coworking space' WHEN 'auditorium' THEN 'an auditorium'
                             WHEN 'event_space' THEN 'an event venue' ELSE 'a car park' END,
             v.address),
      v.note,
      'It isn''t on SpaceGo yet, so you can''t book it here. Ask SpaceGo for this space and we''ll invite the venue to list it with its real prices and availability.',
      'The photos are illustrative, not of this venue.',
      'Details from: ' || v.source),
  'location', jsonb_build_object(
      'city', 'Kochi', 'address', v.address, 'state', 'Kerala', 'country', 'India',
      'coordinates', jsonb_build_object('lat', v.lat, 'lng', v.lng),
      'landmark', v.landmark, 'address_visibility', 'exact'),
  'capacity', v.capacity,
  'pricing', jsonb_build_object('currency', 'INR'),
  'amenities', '[]'::jsonb,
  'operating_hours', '{"open": "", "close": "", "days": []}'::jsonb,
  'house_rules', '[]'::jsonb,
  'verification_level', 'listed',
  'passport', '{"identity_verified": false, "property_authority_verified": false, "permitted_use_confirmed": false, "connectivity_tested_mbps": 0, "power_backup_tested": false, "fire_safety_inspected": false, "inspected_by": "", "inspected_at": "", "renewal_date": "", "notes": ""}'::jsonb,
  'images', jsonb_build_array(
      jsonb_build_object('url', 'https://images.unsplash.com/' || v.photo_1 || '?auto=format&fit=crop&w=1200&q=80',
                         'caption', 'Illustrative photo, not of ' || v.title, 'is_cover', true),
      jsonb_build_object('url', 'https://images.unsplash.com/' || v.photo_2 || '?auto=format&fit=crop&w=1200&q=80',
                         'caption', 'Illustrative photo, not of ' || v.title, 'is_cover', false)),
  'owner_id', '00000000-0000-4000-8000-00000000de01',
  'owner_name', 'SpaceGo directory',
  'owner_avatar', '',
  'status', 'published',
  'rating', 0,
  'review_count', 0,
  'instant_book', false,
  'is_demo', true,
  'demo_source', v.source,
  'created_at', v.created_at
))
FROM (VALUES
  -- id, name, type, area (shown), short area, lat, lng, capacity (only when the source gives one),
  -- one-line fact from the source, photo 1, photo 2 (generic, illustrative), source, listed on
  ('kochi-anaarworx', 'Anaarworx', 'coworking', 'Kakkanad', 'Kakkanad', 10.0159, 76.3419, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://cofynd.com/coworking/kochi', '2026-11-26T09:00:00Z'),
  ('kochi-worksphere', 'Worksphere', 'coworking', 'Infopark, Kakkanad', 'Kakkanad', 10.0103, 76.3632, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://cofynd.com/coworking/kochi', '2026-11-25T09:00:00Z'),
  ('kochi-collective-coworks-coco', 'Collective Coworks (CoCo)', 'coworking', 'Infopark Road, Kakkanad', 'Kakkanad', 10.01548, 76.36446, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://cofynd.com/coworking/kochi', '2026-11-24T09:00:00Z'),
  ('kochi-cove-workspaces', 'Cove Workspaces', 'coworking', 'Kakkanad', 'Kakkanad', 10.0159, 76.3419, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://cofynd.com/coworking/kochi', '2026-11-23T09:00:00Z'),
  ('kochi-incuspaze-infra-futura', 'Incuspaze Infra Futura', 'coworking', 'Infra Futura, Seaport-Airport Road, Kakkanad', 'Kakkanad', 10.03086, 76.33387, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://www.incuspaze.com/kochi/space-details/incuspaze-infra-futura', '2026-11-22T09:00:00Z'),
  ('kochi-indiqube-cyber-green', 'IndiQube Cyber Green', 'coworking', 'Kakkanad', 'Kakkanad', 10.01031, 76.36706, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://indiqube.com/kochi/', '2026-11-21T09:00:00Z'),
  ('kochi-indiqube-caspian', 'IndiQube Caspian', 'coworking', 'Kakkanad', 'Kakkanad', 10.00636, 76.3752, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://indiqube.com/kochi/', '2026-11-20T09:00:00Z'),
  ('kochi-bodhi-infotech', 'Bodhi Infotech', 'coworking', 'Kinfra Park, Kalamassery', 'Kalamassery', 10.0512, 76.3157, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://cofynd.com/coworking/kochi', '2026-11-19T09:00:00Z'),
  ('kochi-arya-bhangy', 'Arya Bhangy', 'coworking', 'Kalamassery', 'Kalamassery', 10.06814, 76.32883, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://cofynd.com/coworking/kochi', '2026-11-18T09:00:00Z'),
  ('kochi-corrazone', 'CORRAZONE', 'coworking', 'Kalamassery', 'Kalamassery', 10.04696, 76.31819, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://cofynd.com/coworking/kochi', '2026-11-17T09:00:00Z'),
  ('kochi-kssia-technocity', 'Kssia Technocity', 'coworking', 'HMT Road, Kalamassery', 'Kalamassery', 10.0531, 76.33254, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://cofynd.com/coworking/kochi', '2026-11-16T09:00:00Z'),
  ('kochi-wagmi-workspace', 'Wagmi Workspace', 'coworking', 'Edappally', 'Edappally', 10.02967, 76.31989, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://cofynd.com/coworking/kochi', '2026-11-15T09:00:00Z'),
  ('kochi-marq', 'MARQ', 'coworking', 'Edappally', 'Edappally', 10.0261, 76.3086, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://cofynd.com/coworking/kochi', '2026-11-14T09:00:00Z'),
  ('kochi-dotspace', 'Dotspace', 'coworking', 'Edappally', 'Edappally', 10.01759, 76.30256, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://cofynd.com/coworking/kochi', '2026-11-13T09:00:00Z'),
  ('kochi-incuspaze-oberon-mall', 'Incuspaze Oberon Mall', 'coworking', 'Oberon Mall, Edappally', 'Edappally', 10.01444, 76.31222, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://www.incuspaze.com/kochi/space-details/incuspaze-oberon-mall', '2026-11-12T09:00:00Z'),
  ('kochi-indiqube-square', 'IndiQube Square', 'coworking', 'Edappally', 'Edappally', 10.01439, 76.31114, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://indiqube.com/kochi/', '2026-11-11T09:00:00Z'),
  ('kochi-calm-workspaces', 'Calm Workspaces', 'coworking', 'Palarivattom', 'Palarivattom', 10.0023, 76.3084, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://cofynd.com/coworking/kochi', '2026-11-10T09:00:00Z'),
  ('kochi-cowired', 'Cowired', 'coworking', 'Palarivattom', 'Palarivattom', 10.00039, 76.31188, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://cofynd.com/coworking/kochi', '2026-11-09T09:00:00Z'),
  ('kochi-indiqube-paradise', 'IndiQube Paradise', 'coworking', 'Carnival Infopark, Infopark Phase 1, Kakkanad', 'Kakkanad', 10.01419, 76.36349, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://indiqube.com/kochi/', '2026-11-08T09:00:00Z'),
  ('kochi-centre-a', 'Centre A', 'coworking', 'MG Road', 'MG Road', 9.98449, 76.28172, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://cofynd.com/coworking/kochi', '2026-11-07T09:00:00Z'),
  ('kochi-fortune-cowork', 'Fortune Cowork', 'coworking', 'Near MG Road metro station', 'MG Road', 9.9706, 76.2853, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://cofynd.com/coworking/kochi', '2026-11-26T09:00:00Z'),
  ('kochi-awfis', 'Awfis', 'coworking', 'Mezhukkattil Matrix, Chittoor Road', 'Chittoor Road', 9.97578, 76.28517, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://www.awfis.com/inspiration/?p=10638', '2026-11-25T09:00:00Z'),
  ('kochi-innerspace-coworking', 'Innerspace Coworking', 'coworking', 'SRM Road', 'SRM Road', 9.99729, 76.28585, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://cofynd.com/coworking/kochi', '2026-11-24T09:00:00Z'),
  ('kochi-incuspaze-deshabhimani-road', 'Incuspaze Deshabhimani Road', 'coworking', 'Deshabhimani Road, Kaloor', 'Kaloor', 9.9978, 76.2923, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://cofynd.com/coworking/kochi', '2026-11-23T09:00:00Z'),
  ('kochi-factorm', 'Factorm', 'coworking', 'October Road, Vyttila', 'Vyttila', 9.9676, 76.3206, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://cofynd.com/coworking/kochi', '2026-11-22T09:00:00Z'),
  ('kochi-workzo', 'Workzo', 'coworking', 'Tripunithura', 'Tripunithura', 9.9451, 76.3486, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://cofynd.com/coworking/kochi', '2026-11-21T09:00:00Z'),
  ('kochi-bee-worker', 'Bee Worker', 'coworking', 'Grande Tower, Pulinchode Junction, Aluva', 'Aluva', 10.1076, 76.3516, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://cofynd.com/coworking/kochi', '2026-11-20T09:00:00Z'),
  ('kochi-spacelance', 'Spacelance', 'coworking', 'Valamkottil Towers, Judgemukku, Kakkanad', 'Kakkanad', 10.0159, 76.3419, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://cofynd.com/coworking/kochi', '2026-11-19T09:00:00Z'),
  ('kochi-greennest-business-centre', 'GreenNest Business Centre', 'coworking', 'Giri Nagar, Kadavanthra', 'Kadavanthra', 9.96446, 76.29914, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://cofynd.com/coworking/greennest-business-centre-ernakulam-kochi', '2026-11-18T09:00:00Z'),
  ('kochi-dewspace', 'dewSpace', 'coworking', 'Paramara Road, Ernakulam North', 'Ernakulam North', 9.98971, 76.28511, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://myhq.in/dedicated/coworking-space/dewspace-ernakulam', '2026-11-17T09:00:00Z'),
  ('kochi-ciasl-business-centre', 'CIASL Business Centre', 'coworking', 'CIAL Aeropark, Nedumbassery', 'Nedumbassery', 10.155, 76.39, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://myhq.in/dedicated/coworking-space/ciasl-business-centre-nedumbassery', '2026-11-16T09:00:00Z'),
  ('kochi-next57', 'Next57', 'coworking', 'Sahodaran Ayyappan Road', 'Sahodaran Ayyappan Road', 9.9663, 76.2989, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://www.coworker.com/india/kochi/next57/review', '2026-11-15T09:00:00Z'),
  ('kochi-inq-cowork', 'InQ Cowork', 'coworking', 'InQ Tower, NH Bypass, Palarivattom', 'Palarivattom', 10.0008, 76.3133, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://www.coworkingcafe.com/coworking-property/in/kl/kochi/inq-kochi/', '2026-11-14T09:00:00Z'),
  ('kochi-wolfpack-workspaces', 'Wolfpack Workspaces', 'coworking', 'Iyyattil Junction, off MG Road', 'MG Road', 9.9731, 76.285, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://www.coworkingcafe.com/coworking-property/in/kl/kochi/wolfpack-iyyattil-junction', '2026-11-13T09:00:00Z'),
  ('kochi-clover-business-center', 'Clover Business Center', 'coworking', 'Asset Corridor, Ponekkara, Edappally', 'Edappally', 10.02825, 76.30536, NULL, NULL, 'photo-1504384308090-c894fdcc538d', 'photo-1517502884422-41eaead166d4', 'https://myhq.in/dedicated/coworking-space/cloverbusiness-center-edappally', '2026-11-12T09:00:00Z'),
  ('kochi-spaces-66-mg-road', 'Spaces, 66 MG Road', 'coworking', 'Emgee Square, Padma Junction, MG Road', 'MG Road', 9.979, 76.282, NULL, NULL, 'photo-1497366216548-37526070297c', 'photo-1524758631624-e2822e304c36', 'https://www.spacesworks.com/en/in/7994', '2026-11-11T09:00:00Z'),
  ('kochi-regus-sl-plaza', 'Regus, SL Plaza', 'coworking', 'SL Plaza, Palarivattom', 'Palarivattom', 10.0035, 76.30596, NULL, NULL, 'photo-1522071820081-009f0129c71c', 'photo-1497215728101-856f4ea42174', 'https://www.regus.com/en/in/11389', '2026-11-10T09:00:00Z'),
  ('kochi-regus-nippon-q1-mall', 'Regus, Nippon Q1 Mall', 'coworking', 'Nippon Q1 Mall, NH 66, Vennala', 'Vennala', 9.995, 76.314, NULL, NULL, 'photo-1527192491265-7e15c55b1ed2', 'photo-1497366754035-f200968a6e72', 'https://www.regus.com/en/in/7695', '2026-11-09T09:00:00Z'),
  ('kochi-regus-upper-crest', 'Regus, Upper Crest', 'coworking', 'Upper Crest, Infopark Road, Kakkanad', 'Kakkanad', 10.0106, 76.3601, NULL, NULL, 'photo-1497366811353-6870744d04b2', 'photo-1497215842964-222b430dc094', 'https://www.regus.com/en/in/8537', '2026-11-08T09:00:00Z'),
  ('kochi-fine-arts-hall', 'Fine Arts Hall', 'auditorium', 'Foreshore Road, Ernakulam', 'Ernakulam', 9.96356, 76.28319, NULL, NULL, 'photo-1505373877841-8d25f7d46678', 'photo-1540575467063-178a50c2df87', 'https://www.openstreetmap.org/?mlat=9.96356&mlon=76.28319#map=17/9.96356/76.28319', '2026-11-25T10:00:00Z'),
  ('kochi-tdm-hall', 'TDM Hall', 'auditorium', 'Durbar Hall Road, Ernakulam', 'Ernakulam', 9.96781, 76.28395, NULL, NULL, 'photo-1540575467063-178a50c2df87', 'photo-1511578314322-379afb476865', 'https://www.openstreetmap.org/?mlat=9.96781&mlon=76.28395#map=17/9.96781/76.28395', '2026-11-24T10:00:00Z'),
  ('kochi-ernakulam-town-hall', 'Ernakulam Town Hall', 'auditorium', 'Banerji Road, Ernakulam', 'Ernakulam', 9.99121, 76.28844, NULL, NULL, 'photo-1511578314322-379afb476865', 'photo-1505373877841-8d25f7d46678', 'https://www.openstreetmap.org/?mlat=9.99121&mlon=76.28844#map=17/9.99121/76.28844', '2026-11-23T10:00:00Z'),
  ('kochi-lulu-bolgatty-international-convention-centre', 'Lulu Bolgatty International Convention Centre', 'auditorium', 'Bolgatty, Mulavukad', 'Bolgatty', 9.98712, 76.26503, NULL, 'Large convention centre on Bolgatty island, beside Grand Hyatt Kochi.', 'photo-1505373877841-8d25f7d46678', 'photo-1540575467063-178a50c2df87', 'https://www.openstreetmap.org/?mlat=9.98712&mlon=76.26503#map=17/9.98712/76.26503', '2026-11-22T10:00:00Z'),
  ('kochi-adlux-international-convention-and-exhibition-centre', 'Adlux International Convention and Exhibition Centre', 'event_space', 'Karukutty, Angamaly', 'Angamaly', 10.23508, 76.37226, NULL, 'Convention and exhibition centre near Angamaly, north of Kochi.', 'photo-1540575467063-178a50c2df87', 'photo-1511578314322-379afb476865', 'https://www.openstreetmap.org/?mlat=10.23508&mlon=76.37226#map=17/10.23508/76.37226', '2026-11-21T10:00:00Z'),
  ('kochi-crowne-plaza-kochi-event-halls', 'Crowne Plaza Kochi event halls', 'event_space', 'Kundannoor, Maradu', 'Maradu', 9.93377, 76.31891, NULL, NULL, 'photo-1511578314322-379afb476865', 'photo-1505373877841-8d25f7d46678', 'https://www.openstreetmap.org/?mlat=9.93377&mlon=76.31891#map=17/9.93377/76.31891', '2026-11-20T10:00:00Z'),
  ('kochi-vadakkekotta-metro-multi-level-parking', 'Vadakkekotta Metro multi-level parking', 'parking', 'Vadakkekotta, Tripunithura', 'Tripunithura', 9.95265, 76.33933, NULL, NULL, 'photo-1506521781263-d8422e82f27a', 'photo-1573348722427-f1d6819fdf98', 'https://www.openstreetmap.org/?mlat=9.95265&mlon=76.33933#map=17/9.95265/76.33933', '2026-11-24T11:00:00Z'),
  ('kochi-aluva-metro-station-parking', 'Aluva Metro station parking', 'parking', 'Aluva', 'Aluva', 10.1099, 76.34947, NULL, NULL, 'photo-1573348722427-f1d6819fdf98', 'photo-1506521781263-d8422e82f27a', 'https://www.openstreetmap.org/?mlat=10.1099&mlon=76.34947#map=17/10.1099/76.34947', '2026-11-23T11:00:00Z'),
  ('kochi-vyttila-mobility-hub-parking', 'Vyttila Mobility Hub parking', 'parking', 'Vyttila', 'Vyttila', 9.96847, 76.32194, NULL, NULL, 'photo-1506521781263-d8422e82f27a', 'photo-1573348722427-f1d6819fdf98', 'https://www.openstreetmap.org/?mlat=9.96847&mlon=76.32194#map=17/9.96847/76.32194', '2026-11-22T11:00:00Z'),
  ('kochi-cochin-international-airport-car-park', 'Cochin International Airport car park', 'parking', 'Nedumbassery', 'Nedumbassery', 10.15449, 76.39249, NULL, 'Paid car park at Cochin International Airport.', 'photo-1573348722427-f1d6819fdf98', 'photo-1506521781263-d8422e82f27a', 'https://www.openstreetmap.org/?mlat=10.15449&mlon=76.39249#map=17/10.15449/76.39249', '2026-11-21T11:00:00Z'),
  ('kochi-lulu-mall-kochi-parking', 'LuLu Mall Kochi parking', 'parking', 'Edappally', 'Edappally', 10.02722, 76.30789, NULL, NULL, 'photo-1506521781263-d8422e82f27a', 'photo-1573348722427-f1d6819fdf98', 'https://www.openstreetmap.org/?mlat=10.02722&mlon=76.30789#map=17/10.02722/76.30789', '2026-11-20T11:00:00Z'),
  ('kochi-ernakulam-junction-station-parking', 'Ernakulam Junction station parking', 'parking', 'Ernakulam South', 'Ernakulam South', 9.97061, 76.29097, NULL, NULL, 'photo-1573348722427-f1d6819fdf98', 'photo-1506521781263-d8422e82f27a', 'https://www.openstreetmap.org/?mlat=9.97061&mlon=76.29097#map=17/9.97061/76.29097', '2026-11-19T11:00:00Z'),
  ('kochi-jt-pac', 'JT Pac (Jose Thomas Performing Arts Centre)', 'auditorium', 'Choice School campus, Tripunithura', 'Tripunithura', 9.9451, 76.3486, 700, 'Performing arts centre with about 700 seats, used for theatre, music and dance.', 'photo-1505373877841-8d25f7d46678', 'photo-1540575467063-178a50c2df87', 'https://en.wikipedia.org/wiki/JT_Pac', '2026-12-06T10:00:00Z'),
  ('kochi-chavara-cultural-centre', 'Chavara Cultural Centre', 'auditorium', 'Karikkamuri Cross Road, Ernakulam South', 'Ernakulam South', 9.97186, 76.28559, NULL, 'Cultural centre with an auditorium for public events.', 'photo-1540575467063-178a50c2df87', 'photo-1511578314322-379afb476865', 'https://en.wikipedia.org/wiki/Chavara_Cultural_Centre', '2026-12-06T09:00:00Z'),
  ('kochi-aj-hall', 'AJ Hall', 'auditorium', 'Kaloor-Kadavanthra Road, Kaloor', 'Kaloor', 9.99371, 76.2929, NULL, 'Hall for weddings, meetings and events.', 'photo-1511578314322-379afb476865', 'photo-1505373877841-8d25f7d46678', 'https://www.openstreetmap.org/?mlat=9.99371&mlon=76.29290#map=17/9.99371/76.29290', '2026-12-06T08:00:00Z'),
  ('kochi-sreepoorna-auditorium', 'Sreepoorna Auditorium', 'auditorium', 'Mini Bypass Junction, Maradu', 'Maradu', 9.94774, 76.33373, 700, 'Auditorium listed for 100 to 700 guests.', 'photo-1505373877841-8d25f7d46678', 'photo-1511578314322-379afb476865', 'https://www.venuelook.com/kochi/locality/ernakulam/venuetype/auditoriums', '2026-12-06T07:00:00Z'),
  ('kochi-gokulam-park-convention-centre', 'Gokulam Park Hotel and Convention Centre', 'event_space', 'Kaloor', 'Kaloor', 9.99391, 76.29046, NULL, 'Hotel with banquet and convention halls.', 'photo-1540575467063-178a50c2df87', 'photo-1505373877841-8d25f7d46678', 'https://gokulamhotels.com/gokulam-park-convention-centre-kochi-banquets', '2026-12-06T06:00:00Z'),
  ('kochi-cial-convention-centre', 'CIAL Convention Centre', 'event_space', 'Pocket Road, Nedumbassery', 'Nedumbassery', 10.15855, 76.37619, NULL, 'Convention centre beside Cochin International Airport.', 'photo-1511578314322-379afb476865', 'photo-1540575467063-178a50c2df87', 'https://www.openstreetmap.org/?mlat=10.15855&mlon=76.37619#map=17/10.15855/76.37619', '2026-12-06T05:00:00Z'),
  ('kochi-cial-trade-fair-and-exhibition-centre', 'CIAL Trade Fair and Exhibition Centre', 'event_space', 'Airport Road, Nedumbassery', 'Nedumbassery', 10.15815, 76.376, NULL, 'Exhibition halls for trade fairs and expos, near the airport.', 'photo-1505373877841-8d25f7d46678', 'photo-1540575467063-178a50c2df87', 'https://www.openstreetmap.org/?mlat=10.15815&mlon=76.37600#map=17/10.15815/76.37600', '2026-12-06T04:00:00Z'),
  ('kochi-le-meridien-kochi-event-halls', 'Le Méridien Kochi event halls', 'event_space', 'NH Bypass, Kundanoor, Maradu', 'Maradu', 9.9341, 76.31654, NULL, 'Hotel with a convention centre and meeting rooms.', 'photo-1540575467063-178a50c2df87', 'photo-1511578314322-379afb476865', 'https://www.marriott.com/en-us/hotels/cokmd-le-meridien-kochi/events/', '2026-12-06T03:00:00Z'),
  ('kochi-marriott-event-halls', 'Kochi Marriott Hotel event halls', 'event_space', 'Lulu Mall, Edappally', 'Edappally', 10.02945, 76.30747, NULL, 'Hotel ballroom and meeting rooms next to Lulu Mall.', 'photo-1511578314322-379afb476865', 'photo-1505373877841-8d25f7d46678', 'https://www.marriott.com/en-us/hotels/cokmc-kochi-marriott-hotel/events/', '2026-12-06T02:00:00Z'),
  ('kochi-rajiv-gandhi-indoor-stadium', 'Rajiv Gandhi Indoor Stadium', 'event_space', 'Gandhi Nagar, Kadavanthra', 'Kadavanthra', 9.96864, 76.29811, NULL, 'Indoor stadium used for sports and large events.', 'photo-1505373877841-8d25f7d46678', 'photo-1540575467063-178a50c2df87', 'https://www.openstreetmap.org/?mlat=9.96864&mlon=76.29811#map=17/9.96864/76.29811', '2026-12-06T01:00:00Z'),
  ('kochi-forum-kochi-parking', 'Forum Kochi mall parking', 'parking', 'Kundanoor, Maradu', 'Maradu', 9.94406, 76.31679, NULL, 'Car and bike parking at Forum Kochi mall.', 'photo-1506521781263-d8422e82f27a', 'photo-1573348722427-f1d6819fdf98', 'https://www.openstreetmap.org/?mlat=9.94406&mlon=76.31679#map=17/9.94406/76.31679', '2026-12-06T10:00:00Z'),
  ('kochi-oberon-mall-parking', 'Oberon Mall parking', 'parking', 'NH 66, Edappally', 'Edappally', 10.01446, 76.31231, NULL, 'Car and bike parking at Oberon Mall.', 'photo-1573348722427-f1d6819fdf98', 'photo-1506521781263-d8422e82f27a', 'https://www.openstreetmap.org/?mlat=10.01446&mlon=76.31231#map=17/10.01446/76.31231', '2026-12-06T09:00:00Z'),
  ('kochi-ernakulam-north-station-parking', 'Ernakulam North (Town) station parking', 'parking', 'Ernakulam North', 'Ernakulam North', 9.99314, 76.28637, NULL, 'Parking at Ernakulam Town railway station.', 'photo-1506521781263-d8422e82f27a', 'photo-1573348722427-f1d6819fdf98', 'https://www.openstreetmap.org/?mlat=9.99314&mlon=76.28637#map=17/9.99314/76.28637', '2026-12-06T08:00:00Z')

) AS v(id, title, category, address, landmark, lat, lng, capacity, note, photo_1, photo_2, source, created_at)
WHERE NOT EXISTS (SELECT 1 FROM public.spacego_spaces s WHERE s.id = v.id);

-- 5. Set the directory account back to owner, stop acting as it, and check the result.
DO $$
DECLARE v_public integer; v_role text;
BEGIN
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  UPDATE public.profiles SET role = 'owner' WHERE id = '00000000-0000-4000-8000-00000000de01';
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);

  SELECT count(*) INTO v_public FROM public.spacego_public_spaces WHERE id LIKE 'kochi-%' AND data ->> 'is_demo' = 'true';
  SELECT role::text INTO v_role FROM public.profiles WHERE id = '00000000-0000-4000-8000-00000000de01';
  IF v_public < 64 THEN
    RAISE EXCEPTION 'Expected 64 public directory listings, found %', v_public;
  END IF;
  IF v_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'Directory account should be back to owner, is %', v_role;
  END IF;
END
$$;

COMMIT;

-- Result: public listings by type, and how many are directory listings.
SELECT data ->> 'category' AS type,
       count(*) FILTER (WHERE data ->> 'is_demo' = 'true') AS directory_listings,
       count(*) AS all_public_listings
FROM public.spacego_public_spaces
GROUP BY 1 ORDER BY 1;

-- To take every directory listing offline later, run this on its own (reversible: set status back to published):
-- BEGIN;
-- DO $$ BEGIN
--   PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
--   UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-4000-8000-00000000de01';
--   PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000de01', true);
--   PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000de01","role":"authenticated"}', true);
-- END $$;
-- UPDATE public.spacego_spaces SET data = data || '{"status": "archived"}'::jsonb
-- WHERE id LIKE 'kochi-%' AND data ->> 'owner_id' = '00000000-0000-4000-8000-00000000de01';
-- DO $$ BEGIN
--   PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
--   UPDATE public.profiles SET role = 'owner' WHERE id = '00000000-0000-4000-8000-00000000de01';
-- END $$;
-- COMMIT;
