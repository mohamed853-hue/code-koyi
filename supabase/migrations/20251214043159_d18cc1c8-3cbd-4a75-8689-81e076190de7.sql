-- Add friend_code column to user_profiles for easy friend sharing
ALTER TABLE public.user_profiles
ADD COLUMN friend_code text UNIQUE;

-- Create function to generate unique friend codes
CREATE OR REPLACE FUNCTION generate_friend_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_code text;
  code_exists boolean;
BEGIN
  LOOP
    -- Generate 8 character alphanumeric code
    new_code := upper(substring(md5(random()::text) from 1 for 8));
    
    SELECT EXISTS(SELECT 1 FROM user_profiles WHERE friend_code = new_code) INTO code_exists;
    
    EXIT WHEN NOT code_exists;
  END LOOP;
  
  RETURN new_code;
END;
$$;

-- Create trigger to auto-generate friend code on insert
CREATE OR REPLACE FUNCTION set_friend_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.friend_code IS NULL THEN
    NEW.friend_code := generate_friend_code();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_set_friend_code
BEFORE INSERT ON user_profiles
FOR EACH ROW
EXECUTE FUNCTION set_friend_code();

-- Update existing profiles with friend codes
UPDATE user_profiles SET friend_code = generate_friend_code() WHERE friend_code IS NULL;