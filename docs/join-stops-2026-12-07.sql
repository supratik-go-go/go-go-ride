-- Joins stops that are one place written two ways (owner's list, 2026-12-07), like Admin > Bus
-- Stops > Same place as... Each old name stays as another name of the kept stop, so search, voice
-- search and the Excel import still find it. Paste the whole text into phpMyAdmin > SQL and press Go.
-- Safe to run twice: a stop already joined is simply skipped.
START TRANSACTION;
SET @now = CONVERT_TZ(UTC_TIMESTAMP(3), '+00:00', '+05:30');

-- Sultan Nagar -> Sultannagar
SET @from = (SELECT id FROM bus_stops WHERE name = 'Sultan Nagar' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Sultannagar' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Sultan Nagar', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Sultan Nagar', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

-- Kharagpur -> Khargapur
SET @from = (SELECT id FROM bus_stops WHERE name = 'Kharagpur' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Khargapur' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Kharagpur', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Kharagpur', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

-- Bisnupur -> Bishnupur
SET @from = (SELECT id FROM bus_stops WHERE name = 'Bisnupur' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Bishnupur' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Bisnupur', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Bisnupur', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

-- Chandrakona -> Chandrakona Town
SET @from = (SELECT id FROM bus_stops WHERE name = 'Chandrakona' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Chandrakona Town' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Chandrakona', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Chandrakona', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

-- Howrah Station -> Howrah
SET @from = (SELECT id FROM bus_stops WHERE name = 'Howrah Station' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Howrah' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Howrah Station', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Howrah Station', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

-- Bankura -> Bankura Bus Stand
SET @from = (SELECT id FROM bus_stops WHERE name = 'Bankura' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Bankura Bus Stand' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Bankura', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Bankura', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

-- Khargapur ST -> Khargapur
SET @from = (SELECT id FROM bus_stops WHERE name = 'Khargapur ST' LIMIT 1);
SET @into = (SELECT id FROM bus_stops WHERE name = 'Khargapur' LIMIT 1);
SET @from_other = (SELECT other_name FROM bus_stops WHERE id = @from);
DELETE t FROM bus_timetable t JOIN bus_timetable x ON x.trip_id = t.trip_id AND x.stop_id = @into WHERE t.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_timetable SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE r FROM bus_route_stops r JOIN bus_route_stops x ON x.route_id = r.route_id AND x.stop_id = @into WHERE r.stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_route_stops SET stop_id = @into WHERE stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_routes SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_trips SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET from_stop_id = @into WHERE from_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE shared_rides SET to_stop_id = @into WHERE to_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_on_stop_id = @into WHERE get_on_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE alarms SET get_off_stop_id = @into WHERE get_off_stop_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
DELETE f FROM favorites f JOIN favorites x ON x.user_id = f.user_id AND x.item_type = 'STOP' AND x.item_id = @into WHERE f.item_type = 'STOP' AND f.item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE favorites SET item_id = @into WHERE item_type = 'STOP' AND item_id = @from AND @from IS NOT NULL AND @into IS NOT NULL;
UPDATE bus_stops SET other_name = LEFT(CONCAT_WS(', ', 'Khargapur ST', NULLIF(other_name, ''), NULLIF(@from_other, '')), 190), updated_at = @now
  WHERE id = @into AND FIND_IN_SET('Khargapur ST', REPLACE(REPLACE(IFNULL(other_name, ''), ', ', ','), ' ,', ',')) = 0;
DELETE FROM bus_stops WHERE id = @from AND @from IS NOT NULL AND @into IS NOT NULL;

COMMIT;
