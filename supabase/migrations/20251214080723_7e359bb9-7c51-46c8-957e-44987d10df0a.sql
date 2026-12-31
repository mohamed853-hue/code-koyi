-- Table for cooperative boss battles
CREATE TABLE public.coop_boss_battles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL,
  partner_id UUID,
  boss_name TEXT NOT NULL DEFAULT 'Le Boss',
  boss_max_health INTEGER NOT NULL DEFAULT 100,
  boss_current_health INTEGER NOT NULL DEFAULT 100,
  course_id UUID REFERENCES public.user_created_courses(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, active, completed
  creator_health INTEGER NOT NULL DEFAULT 5,
  partner_health INTEGER NOT NULL DEFAULT 5,
  max_player_health INTEGER NOT NULL DEFAULT 5,
  winner TEXT, -- 'players', 'boss', null
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.coop_boss_battles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view battles they participate in"
ON public.coop_boss_battles FOR SELECT
USING (auth.uid() = creator_id OR auth.uid() = partner_id);

CREATE POLICY "Users can create battles"
ON public.coop_boss_battles FOR INSERT
WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Participants can update battles"
ON public.coop_boss_battles FOR UPDATE
USING (auth.uid() = creator_id OR auth.uid() = partner_id);

CREATE POLICY "Creator can delete pending battles"
ON public.coop_boss_battles FOR DELETE
USING (auth.uid() = creator_id AND status = 'pending');

-- Trigger for updated_at
CREATE TRIGGER update_coop_boss_battles_updated_at
BEFORE UPDATE ON public.coop_boss_battles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for cooperative battles
ALTER PUBLICATION supabase_realtime ADD TABLE public.coop_boss_battles;