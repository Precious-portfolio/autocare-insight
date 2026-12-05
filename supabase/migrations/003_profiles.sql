insert into profiles (id, organisation_id, branch_id, full_name, role)
select u.id,
       '11111111-1111-1111-1111-111111111111',
       v.branch_id::uuid,
       v.full_name,
       v.role
from auth.users u
join (values
  ('admin@example.com',        null,                                   'Alex Admin',        'admin'),
  ('manager@example.com',      null,                                   'Morgan Manager',    'manager'),
  ('northside.bm@example.com', '22222222-0000-0000-0000-000000000001', 'Nina Northside',    'branch_manager'),
  ('riverside.bm@example.com', '22222222-0000-0000-0000-000000000002', 'Raj Riverside',     'branch_manager'),
  ('staff@example.com',        '22222222-0000-0000-0000-000000000001', 'Sam Staff',         'staff')
) as v(email, branch_id, full_name, role) on u.email = v.email
on conflict (id) do nothing;
