insert into organisations (id, name) values
('11111111-1111-1111-1111-111111111111', 'Apex AutoCare Group');

insert into branches (id, organisation_id, name, city) values
('22222222-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Northside Branch','Northville'),
('22222222-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Riverside Branch','Rivertown'),
('22222222-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','Harbour Branch','Port Haven');

insert into customers (id, organisation_id, full_name, email, whatsapp_phone) values
('33333333-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Daniel Okoro','daniel.okoro@example.com','+15550100001'),
('33333333-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','Maria Santos','maria.santos@example.com','+15550100002'),
('33333333-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','James Whitfield','james.whitfield@example.com','+15550100003'),
('33333333-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111','Aisha Rahman','aisha.rahman@example.com','+15550100004'),
('33333333-0000-0000-0000-000000000005','11111111-1111-1111-1111-111111111111','Tom Becker','tom.becker@example.com','+15550100005');

insert into service_jobs (id, organisation_id, branch_id, customer_id, job_reference, vehicle, service_type, status, completed_at) values
('66666666-0000-0000-0000-000000000000','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001','JOB-1001','2019 Toyota Corolla','Brake pad replacement','completed', now() - interval '30 days');

insert into service_jobs (id, organisation_id, branch_id, customer_id, job_reference, vehicle, service_type, status) values
('66666666-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000002','JOB-2001','2021 Honda Civic','Full service','in_progress'),
('66666666-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000003','JOB-2002','2018 Ford Focus','Clutch repair','in_progress'),
('66666666-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001','JOB-2003','2019 Toyota Corolla','Oil change','in_progress'),
('66666666-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000004','JOB-2004','2020 Nissan Qashqai','Tyre replacement','in_progress'),
('66666666-0000-0000-0000-000000000005','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000005','JOB-2005','2017 VW Golf','Air conditioning repair','in_progress');

insert into feedback_requests (id, organisation_id, branch_id, customer_id, job_id, token_hash, status, idempotency_key, expires_at, sent_at, submitted_at) values
('44444444-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001','66666666-0000-0000-0000-000000000000',
 encode(digest('seed-token-1001','sha256'),'hex'),'submitted','seed-job-JOB-1001', now() - interval '23 days', now() - interval '29 days', now() - interval '28 days');

insert into feedback (id, organisation_id, branch_id, customer_id, job_id, request_id, comment, rating, processing_status, queue, resolution_status, submitted_at) values
('55555555-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','22222222-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001','66666666-0000-0000-0000-000000000000','44444444-0000-0000-0000-000000000001',
 'The car was ready three hours later than quoted and nobody called to tell me. The brakes work fine but the communication was poor.',
 2,'routed','private','open', now() - interval '28 days');

insert into sentiment_analyses (organisation_id, feedback_id, provider, polarity, sentiment_score, severity_score, severity_band, confidence, intent, main_point, themes) values
('11111111-1111-1111-1111-111111111111','55555555-0000-0000-0000-000000000001','seed','negative',30,45,'moderate',0.88,'complaint','Service delayed three hours with no communication', array['delay','communication']);

insert into scoring_config (organisation_id) values ('11111111-1111-1111-1111-111111111111');
