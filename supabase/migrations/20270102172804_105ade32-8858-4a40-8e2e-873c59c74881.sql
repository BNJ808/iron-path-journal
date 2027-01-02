ALTER TABLE public.workout_plans ADD COLUMN template_id uuid REFERENCES public.workout_templates(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX workout_plans_template_id_key ON public.workout_plans(template_id);
CREATE INDEX IF NOT EXISTS workout_plans_user_id_idx ON public.workout_plans(user_id);
CREATE INDEX IF NOT EXISTS workout_templates_user_id_idx ON public.workout_templates(user_id);
CREATE INDEX IF NOT EXISTS workout_schedule_workout_plan_id_idx ON public.workout_schedule(workout_plan_id);

-- Only unambiguous same-owner, exact-name matches are adopted. IDs and scheduled dates stay unchanged.
UPDATE public.workout_plans p SET template_id=t.id
FROM public.workout_templates t
WHERE p.user_id=t.user_id AND p.name=t.name
AND (SELECT count(*) FROM public.workout_templates t2 WHERE t2.user_id=t.user_id AND t2.name=t.name)=1
AND (SELECT count(*) FROM public.workout_plans p2 WHERE p2.user_id=p.user_id AND p2.name=p.name)=1;

UPDATE public.workout_plans p SET name=t.name, color=coalesce(t.color,'bg-blue-500'),
exercises=coalesce((SELECT jsonb_agg(e.value->>'name' ORDER BY e.ordinality) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(t.exercises)='array' THEN t.exercises ELSE '[]'::jsonb END) WITH ORDINALITY e(value,ordinality) WHERE e.value->>'name' IS NOT NULL),'[]'::jsonb), updated_at=now()
FROM public.workout_templates t WHERE p.template_id=t.id;
INSERT INTO public.workout_plans(user_id,name,color,exercises,template_id)
SELECT t.user_id,t.name,coalesce(t.color,'bg-blue-500'),
coalesce((SELECT jsonb_agg(e.value->>'name' ORDER BY e.ordinality) FROM jsonb_array_elements(CASE WHEN jsonb_typeof(t.exercises)='array' THEN t.exercises ELSE '[]'::jsonb END) WITH ORDINALITY e(value,ordinality) WHERE e.value->>'name' IS NOT NULL),'[]'::jsonb),t.id
FROM public.workout_templates t WHERE NOT EXISTS (SELECT 1 FROM public.workout_plans p WHERE p.template_id=t.id);

CREATE FUNCTION public.sync_template_calendar_plan() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.workout_plans(user_id,name,color,exercises,template_id)
  VALUES(NEW.user_id,NEW.name,coalesce(NEW.color,'bg-blue-500'),
    coalesce((SELECT jsonb_agg(e.value->>'name' ORDER BY e.ordinality)
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(NEW.exercises)='array' THEN NEW.exercises ELSE '[]'::jsonb END) WITH ORDINALITY e(value,ordinality)
      WHERE e.value->>'name' IS NOT NULL),'[]'::jsonb),NEW.id)
  ON CONFLICT(template_id) DO UPDATE SET user_id=EXCLUDED.user_id,name=EXCLUDED.name,color=EXCLUDED.color,exercises=EXCLUDED.exercises,updated_at=now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_template_calendar_plan() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER sync_template_calendar_plan AFTER INSERT OR UPDATE ON public.workout_templates FOR EACH ROW EXECUTE FUNCTION public.sync_template_calendar_plan();

ALTER POLICY "Users can insert their own workout plans" ON public.workout_plans WITH CHECK (auth.uid()=user_id AND template_id IS NULL);
ALTER POLICY "Users can update their own workout plans" ON public.workout_plans USING (auth.uid()=user_id AND template_id IS NULL) WITH CHECK (auth.uid()=user_id AND template_id IS NULL);
ALTER POLICY "Users can delete their own workout plans" ON public.workout_plans USING (auth.uid()=user_id AND template_id IS NULL);
