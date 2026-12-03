-- Read-only: inspect the actual database column types before any migration.
select column_name, data_type, numeric_precision, numeric_scale
from information_schema.columns
where table_schema = 'public' and table_name = 'private_marks_v22'
  and column_name in ('marks', 'max_marks');
