ALTER TABLE images
  ADD COLUMN IF NOT EXISTS focal_point_x NUMERIC(5, 2),
  ADD COLUMN IF NOT EXISTS focal_point_y NUMERIC(5, 2);

ALTER TABLE images
  DROP CONSTRAINT IF EXISTS images_focal_point_x_range,
  DROP CONSTRAINT IF EXISTS images_focal_point_y_range,
  DROP CONSTRAINT IF EXISTS images_focal_point_pair;

ALTER TABLE images
  ADD CONSTRAINT images_focal_point_x_range CHECK (focal_point_x IS NULL OR (focal_point_x >= 0 AND focal_point_x <= 100)),
  ADD CONSTRAINT images_focal_point_y_range CHECK (focal_point_y IS NULL OR (focal_point_y >= 0 AND focal_point_y <= 100)),
  ADD CONSTRAINT images_focal_point_pair CHECK ((focal_point_x IS NULL) = (focal_point_y IS NULL));

ALTER TABLE image_versions
  ADD COLUMN IF NOT EXISTS focal_point_x NUMERIC(5, 2),
  ADD COLUMN IF NOT EXISTS focal_point_y NUMERIC(5, 2);

UPDATE image_versions version
SET focal_point_x = image.focal_point_x,
    focal_point_y = image.focal_point_y
FROM images image
WHERE version.image_id = image.image_id
  AND version.is_current = TRUE;

ALTER TABLE image_versions
  ADD CONSTRAINT image_versions_focal_point_x_range CHECK (focal_point_x IS NULL OR (focal_point_x >= 0 AND focal_point_x <= 100)),
  ADD CONSTRAINT image_versions_focal_point_y_range CHECK (focal_point_y IS NULL OR (focal_point_y >= 0 AND focal_point_y <= 100)),
  ADD CONSTRAINT image_versions_focal_point_pair CHECK ((focal_point_x IS NULL) = (focal_point_y IS NULL));
