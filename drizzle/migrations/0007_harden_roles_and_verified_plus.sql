CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT (_user_id = auth.uid() OR auth.role() = 'service_role') AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
ALTER TABLE public.plus_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plus_subscriptions, public.payment_intents FROM anon, authenticated;
GRANT ALL ON public.plus_subscriptions, public.payment_intents TO service_role;
CREATE OR REPLACE FUNCTION public.activate_verified_plus() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE expected integer; renewal integer; period_days integer; p text; c text;
BEGIN
 IF NEW.status = 'paid' AND OLD.status = 'pending' AND NEW.purpose = 'plus_subscription' THEN
  p := NEW.metadata->>'plan'; c := NEW.metadata->>'cycle';
  expected := CASE WHEN p='single' AND c='monthly' THEN 6900 WHEN p='single' AND c='yearly' THEN 59000 WHEN p='family' AND c='monthly' THEN 11000 WHEN p='family' AND c='yearly' THEN 99000 ELSE NULL END;
  renewal := CASE WHEN p='single' AND c='monthly' THEN 9900 WHEN p='single' AND c='yearly' THEN 89000 WHEN p='family' AND c='monthly' THEN 15900 WHEN p='family' AND c='yearly' THEN 149000 ELSE NULL END;
  IF expected IS NULL OR NEW.amount_piasters <> expected OR NEW.currency <> 'EGP' OR NEW.provider_reference IS NULL OR NEW.paid_at IS NULL THEN RAISE EXCEPTION 'Invalid subscription payment'; END IF;
  period_days := CASE WHEN c='yearly' THEN 365 ELSE 30 END;
  INSERT INTO public.plus_subscriptions(external_user_id,plan,cycle,status,auto_renew,price_piasters,renewal_price_piasters,trial_ends_at,current_period_end,provider_reference,last_event)
  VALUES(NEW.external_user_id,p,c,'active',false,expected,renewal,NULL,now()+make_interval(days=>period_days+7),NEW.reference,'verified.payment')
  ON CONFLICT(external_user_id) DO UPDATE SET plan=excluded.plan,cycle=excluded.cycle,status='active',auto_renew=false,price_piasters=excluded.price_piasters,renewal_price_piasters=excluded.renewal_price_piasters,trial_ends_at=NULL,current_period_end=excluded.current_period_end,cancelled_at=NULL,provider_reference=excluded.provider_reference,last_event=excluded.last_event,updated_at=now();
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.activate_verified_plus() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER activate_verified_plus AFTER UPDATE OF status ON public.payment_intents FOR EACH ROW EXECUTE FUNCTION public.activate_verified_plus();