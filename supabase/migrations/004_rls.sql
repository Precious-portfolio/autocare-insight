create or replace function public.auth_org() returns uuid
language sql stable security definer set search_path = public as
$$ select organisation_id from public.profiles where id = auth.uid() $$;

create or replace function public.auth_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.auth_branch() returns uuid
language sql stable security definer set search_path = public as
$$ select branch_id from public.profiles where id = auth.uid() $$;

create or replace function public.can_access(org uuid, br uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(org = public.auth_org()
   and (public.auth_role() in ('admin','manager') or br = public.auth_branch()), false) $$;

revoke execute on function public.auth_org(), public.auth_role(), public.auth_branch(),
  public.can_access(uuid, uuid) from public, anon;
grant execute on function public.auth_org(), public.auth_role(), public.auth_branch(),
  public.can_access(uuid, uuid) to authenticated;

revoke all on all tables in schema public from anon;
revoke insert, update, delete on all tables in schema public from authenticated;

grant update (full_name, whatsapp_phone, notify_whatsapp) on profiles to authenticated;
grant update (publish_status, publish_note, resolution_status, resolved_at, reviewed_by, reviewed_at) on feedback to authenticated;
grant update (draft_text, status, edited_by, approved_by, sent_manually_at) on response_drafts to authenticated;
grant update (status, acknowledged_by, acknowledged_at, resolved_by, resolved_at, resolution_note) on manager_alerts to authenticated;
grant update (status, reviewer_id, final_polarity, final_severity_band, final_severity_score, note, decided_at) on human_reviews to authenticated;
grant update (min_confidence, positive_min_sentiment, mild_max, moderate_max, serious_max, alert_min_severity, token_ttl_hours, updated_at) on scoring_config to authenticated;

create policy org_read on organisations for select to authenticated
  using (id = public.auth_org());

create policy branch_read on branches for select to authenticated
  using (public.can_access(organisation_id, id));

create policy profile_read on profiles for select to authenticated
  using (id = auth.uid() or (organisation_id = public.auth_org() and public.auth_role() in ('admin','manager')));
create policy profile_update on profiles for update to authenticated
  using (id = auth.uid() or (organisation_id = public.auth_org() and public.auth_role() = 'admin'))
  with check (organisation_id = public.auth_org());

create policy customer_read on customers for select to authenticated
  using (organisation_id = public.auth_org() and (
    public.auth_role() in ('admin','manager')
    or (public.auth_role() = 'branch_manager' and exists (
      select 1 from service_jobs j
      where j.customer_id = customers.id and j.branch_id = public.auth_branch()))));

create policy job_read on service_jobs for select to authenticated
  using (public.can_access(organisation_id, branch_id));

create policy request_read on feedback_requests for select to authenticated
  using (public.can_access(organisation_id, branch_id));

create policy feedback_read on feedback for select to authenticated
  using (public.can_access(organisation_id, branch_id));
create policy feedback_update on feedback for update to authenticated
  using (public.can_access(organisation_id, branch_id))
  with check (public.can_access(organisation_id, branch_id));

create policy analysis_read on sentiment_analyses for select to authenticated
  using (exists (select 1 from feedback f where f.id = sentiment_analyses.feedback_id));

create policy draft_read on response_drafts for select to authenticated
  using (exists (select 1 from feedback f where f.id = response_drafts.feedback_id));
create policy draft_update on response_drafts for update to authenticated
  using (exists (select 1 from feedback f where f.id = response_drafts.feedback_id))
  with check (exists (select 1 from feedback f where f.id = response_drafts.feedback_id));

create policy alert_read on manager_alerts for select to authenticated
  using (public.can_access(organisation_id, branch_id));
create policy alert_update on manager_alerts for update to authenticated
  using (public.can_access(organisation_id, branch_id) and public.auth_role() in ('admin','manager','branch_manager'))
  with check (public.can_access(organisation_id, branch_id));

create policy review_read on human_reviews for select to authenticated
  using (exists (select 1 from feedback f where f.id = human_reviews.feedback_id));
create policy review_update on human_reviews for update to authenticated
  using (exists (select 1 from feedback f where f.id = human_reviews.feedback_id))
  with check (exists (select 1 from feedback f where f.id = human_reviews.feedback_id));

create policy event_read on workflow_events for select to authenticated
  using (organisation_id = public.auth_org() and public.auth_role() in ('admin','manager'));

create policy audit_read on audit_logs for select to authenticated
  using (organisation_id = public.auth_org() and public.auth_role() = 'admin');

create policy config_read on scoring_config for select to authenticated
  using (organisation_id = public.auth_org());
create policy config_update on scoring_config for update to authenticated
  using (organisation_id = public.auth_org() and public.auth_role() = 'admin')
  with check (organisation_id = public.auth_org());
