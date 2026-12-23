-- Add grade level, classroom, and departure reason to students
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS grade_level VARCHAR(10),
  ADD COLUMN IF NOT EXISTS classroom VARCHAR(20),
  ADD COLUMN IF NOT EXISTS departure_reason VARCHAR(30);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'students_grade_level_check'
  ) THEN
    ALTER TABLE students
      ADD CONSTRAINT students_grade_level_check
      CHECK (grade_level IS NULL OR grade_level IN ('M1', 'M2', 'M3', 'M4', 'M5', 'M6'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'students_departure_reason_check'
  ) THEN
    ALTER TABLE students
      ADD CONSTRAINT students_departure_reason_check
      CHECK (departure_reason IS NULL OR departure_reason IN ('TRANSFER', 'GRADUATED_M3', 'GRADUATED_M6'));
  END IF;
END $$;

-- Seed sample grade levels & classrooms for existing test students (idempotent)
UPDATE students SET grade_level = 'M3', classroom = 'ม.3/1' WHERE id IN (1, 2) AND grade_level IS NULL;
UPDATE students SET grade_level = 'M6', classroom = 'ม.6/1' WHERE id IN (3, 4) AND grade_level IS NULL;
UPDATE students SET grade_level = 'M6', classroom = 'ม.6/2' WHERE id = 5 AND grade_level IS NULL;

UPDATE students SET grade_level = 'M1', classroom = 'ม.1/1' WHERE id IN (101, 102) AND grade_level IS NULL;
UPDATE students SET grade_level = 'M2', classroom = 'ม.2/1' WHERE id IN (106, 107) AND grade_level IS NULL;

UPDATE students SET grade_level = 'M3', classroom = 'ม.3/2' WHERE id IN (201, 202, 203) AND grade_level IS NULL;
UPDATE students SET grade_level = 'M6', classroom = 'ม.6/2' WHERE id IN (204, 206, 207) AND grade_level IS NULL;

UPDATE students SET grade_level = 'M4', classroom = 'ม.4/1' WHERE id BETWEEN 301 AND 499 AND grade_level IS NULL;
UPDATE students SET grade_level = 'M5', classroom = 'ม.5/1' WHERE id BETWEEN 500 AND 599 AND grade_level IS NULL;
UPDATE students SET grade_level = 'M6', classroom = 'ม.6/1' WHERE id BETWEEN 600 AND 699 AND grade_level IS NULL;

UPDATE students
SET departure_reason = 'TRANSFER'
WHERE departed_at IS NOT NULL AND departure_reason IS NULL;
