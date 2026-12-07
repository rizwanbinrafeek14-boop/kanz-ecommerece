-- 0027: security hardening. Safe to run again.
-- The public quotation link (get_rfq_by_token) returned the whole RFQ row except user_id / access_token, which also exposed
-- internal staff fields (who quoted it, its owner, when it was assigned, the converted order id). It now returns only the
-- fields the customer's quotation page and PDF use, so any column added later stays private unless listed here.
create or replace function get_rfq_by_token(p_token uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'rfq', jsonb_build_object(
      'id', r.id, 'rfq_number', r.rfq_number, 'status', r.status, 'created_at', r.created_at,
      'contact_name', r.contact_name, 'contact_email', r.contact_email, 'contact_phone', r.contact_phone, 'company_name', r.company_name,
      'vat_number', r.vat_number, 'delivery_city', r.delivery_city, 'required_by', r.required_by, 'customer_notes', r.customer_notes,
      'quote_valid_until', r.quote_valid_until, 'lead_time', r.lead_time, 'payment_terms', r.payment_terms, 'delivery_terms', r.delivery_terms,
      'quote_notes', r.quote_notes, 'vat_rate', r.vat_rate, 'quoted_subtotal', r.quoted_subtotal, 'quoted_vat', r.quoted_vat,
      'quoted_total', r.quoted_total, 'quoted_at', r.quoted_at),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'id', i.id, 'line_no', i.line_no, 'product_id', i.product_id, 'variant_id', i.variant_id, 'description', i.description,
      'specification', i.specification, 'quantity', i.quantity, 'unit', i.unit, 'quoted_unit_price', i.quoted_unit_price,
      'quoted_lead_time', i.quoted_lead_time, 'line_note', i.line_note) order by i.line_no) from rfq_items i where i.rfq_id = r.id), '[]'))
  from rfqs r where r.access_token = p_token
$$;
revoke all on function get_rfq_by_token(uuid) from public;
grant execute on function get_rfq_by_token(uuid) to anon, authenticated;
