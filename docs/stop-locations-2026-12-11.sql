-- Map locations for 380 bus stops (2026-12-11), looked up on OpenStreetMap and checked
-- against the bus routes, so Track Live can draw the map. Only stops that have no location yet are
-- changed: a location an admin set is never overwritten. Paste the whole text into phpMyAdmin > SQL
-- and press Go. Safe to run twice. Stops left out are listed in docs/stop-locations-to-check.md.
START TRANSACTION;
SET @now = CONVERT_TZ(UTC_TIMESTAMP(3), '+00:00', '+05:30');
UPDATE bus_stops SET latitude = 23.495768, longitude = 86.674648, updated_at = @now WHERE id = 'cmwv7qvoe00850o92vlyblqqv' AND latitude IS NULL; -- Adra
UPDATE bus_stops SET latitude = 23.829173, longitude = 87.691009, updated_at = @now WHERE id = 'cmwv7qvoe009cbabk9exzqyp1' AND latitude IS NULL; -- Ahmadpur
UPDATE bus_stops SET latitude = 22.641575, longitude = 88.431293, updated_at = @now WHERE id = 'cmwv7qvof00avn4d1mmbcgh8n' AND latitude IS NULL; -- Airport 1 no
UPDATE bus_stops SET latitude = 22.644756, longitude = 88.438729, updated_at = @now WHERE id = 'cmwv7qvod003ys7rrvjgeb0vv' AND latitude IS NULL; -- Airport 3 no
UPDATE bus_stops SET latitude = 22.489917, longitude = 88.395088, updated_at = @now WHERE id = 'cmwv7qvof00cue3wujw2dz0de' AND latitude IS NULL; -- Ajaynagar
UPDATE bus_stops SET latitude = 23.218129, longitude = 87.887946, updated_at = @now WHERE id = 'cmwv7qvoh00g81cq2flyvjqvs' AND latitude IS NULL; -- Alisha Bus Stand
UPDATE bus_stops SET latitude = 23.219445, longitude = 87.887386, updated_at = @now WHERE id = 'cmwv7qvoi00i6t6mt235unxdx' AND latitude IS NULL; -- Alisha Busstand
UPDATE bus_stops SET latitude = 24.34045, longitude = 87.887921, updated_at = @now WHERE id = 'cmwv7qvof00c3az2iexkc96qx' AND latitude IS NULL; -- Amanpur
UPDATE bus_stops SET latitude = 23.486133, longitude = 86.558839, updated_at = @now WHERE id = 'cmwv7qvog00dwx1edzbgxejf9' AND latitude IS NULL; -- Anara
UPDATE bus_stops SET latitude = 22.876586, longitude = 87.790863, updated_at = @now WHERE id = 'cmwv7qvoc000ouf8u6s8xgy67' AND latitude IS NULL; -- Arambagh
UPDATE bus_stops SET latitude = 23.686864, longitude = 86.974559, updated_at = @now WHERE id = 'cmwv7qvoc001ed06bll6pdecw' AND latitude IS NULL; -- Asansol
UPDATE bus_stops SET latitude = 22.567904, longitude = 88.341288, updated_at = @now WHERE id = 'cmwv7qvoe00a2ear3scb59bk0' AND latitude IS NULL; -- Babughat
UPDATE bus_stops SET latitude = 22.900062, longitude = 87.543359, updated_at = @now WHERE id = 'cmwv7qvoe00aaw73zkqjdf7c0' AND latitude IS NULL; -- Badanganj
UPDATE bus_stops SET latitude = 22.462563, longitude = 87.970121, updated_at = @now WHERE id = 'cmwv7qvod003g8787x4ildp89' AND latitude IS NULL; -- Bagnan
UPDATE bus_stops SET latitude = 22.610218, longitude = 88.427972, updated_at = @now WHERE id = 'cmwv7qvof00aueq1uctpxv7f4' AND latitude IS NULL; -- Baguihati
UPDATE bus_stops SET latitude = 23.744262, longitude = 87.51709, updated_at = @now WHERE id = 'cmwv7qvod005bz14uit8w83nj' AND latitude IS NULL; -- Baharampur
UPDATE bus_stops SET latitude = 23.760755, longitude = 87.382072, updated_at = @now WHERE id = 'cmwv7qvoe009fqpmm6cbhkoy1' AND latitude IS NULL; -- Bajitpur
UPDATE bus_stops SET latitude = 22.024535, longitude = 87.821415, updated_at = @now WHERE id = 'cmwv7qvoc001h4qpf4ie63zln' AND latitude IS NULL; -- Bajkul
UPDATE bus_stops SET latitude = 23.877252, longitude = 87.379408, updated_at = @now WHERE id = 'cmwv7qvoe008jr86se8djhqil' AND latitude IS NULL; -- Bakreshwar
UPDATE bus_stops SET latitude = 23.096214, longitude = 86.220092, updated_at = @now WHERE id = 'cmwv7qvod0064eksu1pqe2d65' AND latitude IS NULL; -- Balarampur
UPDATE bus_stops SET latitude = 21.500642, longitude = 86.919884, updated_at = @now WHERE id = 'cmwv7qvog00fdipd8nh5zfgp1' AND latitude IS NULL; -- Balasore
UPDATE bus_stops SET latitude = 23.458066, longitude = 87.950407, updated_at = @now WHERE id = 'cmwv7qvof00d46n1de48phy8p' AND latitude IS NULL; -- Balgona
UPDATE bus_stops SET latitude = 22.359311, longitude = 87.558198, updated_at = @now WHERE id = 'cmwv7qvoe00adt0gzh9f9qg8u' AND latitude IS NULL; -- Balichak
UPDATE bus_stops SET latitude = 22.646958, longitude = 88.343612, updated_at = @now WHERE id = 'cmwv7qvoe006zdc7dy9s65dg8' AND latitude IS NULL; -- Bally
UPDATE bus_stops SET latitude = 22.655065, longitude = 88.340303, updated_at = @now WHERE id = 'cmwv7qvof00dg1rkpr4oyq9x4' AND latitude IS NULL; -- Bally Ghat
UPDATE bus_stops SET latitude = 22.652328, longitude = 88.338538, updated_at = @now WHERE id = 'cmwv7qvof00dhnqexdty2xf14' AND latitude IS NULL; -- Bally Halt
UPDATE bus_stops SET latitude = 25.223435, longitude = 88.778065, updated_at = @now WHERE id = 'cmwv7qvof00bkifmkijlvbng9' AND latitude IS NULL; -- Balurghat
UPDATE bus_stops SET latitude = 23.117694, longitude = 86.366237, updated_at = @now WHERE id = 'cmwv7qvoe00aiyal7ef94qaly' AND latitude IS NULL; -- Bamundiha
UPDATE bus_stops SET latitude = 23.658598, longitude = 87.884102, updated_at = @now WHERE id = 'cmwv7qvoe009hb9jg9ci4cgzn' AND latitude IS NULL; -- Bandar
UPDATE bus_stops SET latitude = 22.877794, longitude = 86.50362, updated_at = @now WHERE id = 'cmwv7qvod00264yjhrcudw5mu' AND latitude IS NULL; -- Bandwan
UPDATE bus_stops SET latitude = 22.978325, longitude = 87.35693, updated_at = @now WHERE id = 'cmwv7qvoc001lxel09l0hn6ze' AND latitude IS NULL; -- Bankadah
UPDATE bus_stops SET latitude = 23.24206, longitude = 87.034389, updated_at = @now WHERE id = 'cmwv7qvoc000uz34adiwzkxga' AND latitude IS NULL; -- Bankura Bus Stand
UPDATE bus_stops SET latitude = 23.244632, longitude = 87.069892, updated_at = @now WHERE id = 'cmwv7qvod0052x9d7fu5cbs5p' AND latitude IS NULL; -- Bankura Bypass
UPDATE bus_stops SET latitude = 23.24206, longitude = 87.034389, updated_at = @now WHERE id = 'cmwv7qvof00d7nyv9vmcy78t9' AND latitude IS NULL; -- Bankura station
UPDATE bus_stops SET latitude = 23.028237, longitude = 86.362636, updated_at = @now WHERE id = 'cmwv7qvod0063oopo60fwxadr' AND latitude IS NULL; -- Barabazar
UPDATE bus_stops SET latitude = 23.738118, longitude = 86.817573, updated_at = @now WHERE id = 'cmwv7qvod005wmdp49wcrt8mb' AND latitude IS NULL; -- Barakar
UPDATE bus_stops SET latitude = 22.719107, longitude = 88.482623, updated_at = @now WHERE id = 'cmwv7qvod002tg7migllhxl4y' AND latitude IS NULL; -- Barasat
UPDATE bus_stops SET latitude = 22.719107, longitude = 88.482623, updated_at = @now WHERE id = 'cmwv7qvod003z7oq72962exs6' AND latitude IS NULL; -- Barasat Bus Stand
UPDATE bus_stops SET latitude = 22.671776, longitude = 87.692903, updated_at = @now WHERE id = 'cmwv7qvoe008vio500uiwwi3e' AND latitude IS NULL; -- Barda Chowkan
UPDATE bus_stops SET latitude = 23.249571, longitude = 87.868175, updated_at = @now WHERE id = 'cmwv7qvod001y3b9u4knnv0uq' AND latitude IS NULL; -- Bardhaman
UPDATE bus_stops SET latitude = 23.218129, longitude = 87.887946, updated_at = @now WHERE id = 'cmwv7qvoe006l6kaqabkhixpy' AND latitude IS NULL; -- Bardhaman Alisha Busstand
UPDATE bus_stops SET latitude = 23.265789, longitude = 87.831122, updated_at = @now WHERE id = 'cmwv7qvod0029z6zcqus9agbc' AND latitude IS NULL; -- Bardhaman Nababhat
UPDATE bus_stops SET latitude = 23.265789, longitude = 87.831122, updated_at = @now WHERE id = 'cmwv7qvoe007ur9ew8rghh14z' AND latitude IS NULL; -- Bardhaman Nababhat Bus Stand
UPDATE bus_stops SET latitude = 23.249571, longitude = 87.868175, updated_at = @now WHERE id = 'cmwv7qvof00d0aggj1ya3s7k2' AND latitude IS NULL; -- Bardhaman station
UPDATE bus_stops SET latitude = 23.425893, longitude = 87.289849, updated_at = @now WHERE id = 'cmwv7qvoe009nl5qbriczt13m' AND latitude IS NULL; -- Barjora
UPDATE bus_stops SET latitude = 22.760336, longitude = 88.371099, updated_at = @now WHERE id = 'cmwv7qvod005k49hyqm7arspf' AND latitude IS NULL; -- Barrackpore
UPDATE bus_stops SET latitude = 22.719107, longitude = 88.482623, updated_at = @now WHERE id = 'cmwv7qvod005dxegxu559tdmi' AND latitude IS NULL; -- Barsat
UPDATE bus_stops SET latitude = 22.366329, longitude = 88.431278, updated_at = @now WHERE id = 'cmwv7qvod002vwsuz83tpx6rl' AND latitude IS NULL; -- Baruipur
UPDATE bus_stops SET latitude = 22.071547, longitude = 87.340745, updated_at = @now WHERE id = 'cmwv7qvod0034ewtj2n8jj3tw' AND latitude IS NULL; -- Belda
UPDATE bus_stops SET latitude = 22.071547, longitude = 87.340745, updated_at = @now WHERE id = 'cmwv7qvoi00j3rfd6zvcqmp20' AND latitude IS NULL; -- Belda More
UPDATE bus_stops SET latitude = 23.933331, longitude = 88.243073, updated_at = @now WHERE id = 'cmwv7qvod005cg55c2lwgbks3' AND latitude IS NULL; -- Beldanga
UPDATE bus_stops SET latitude = 23.315257, longitude = 87.222953, updated_at = @now WHERE id = 'cmwv7qvod0053nypuojnl2px3' AND latitude IS NULL; -- Beliatore
UPDATE bus_stops SET latitude = 22.635783, longitude = 86.759916, updated_at = @now WHERE id = 'cmwv7qvod002hepbvqqxg7ack' AND latitude IS NULL; -- Belpahari
UPDATE bus_stops SET latitude = 22.748693, longitude = 88.384504, updated_at = @now WHERE id = 'cmwv7qvod003bspv59izm2837' AND latitude IS NULL; -- Beltala
UPDATE bus_stops SET latitude = 23.589986, longitude = 87.711392, updated_at = @now WHERE id = 'cmwv7qvog00e7fds0z0ryki0r' AND latitude IS NULL; -- Bhedia
UPDATE bus_stops SET latitude = 20.260296, longitude = 85.839452, updated_at = @now WHERE id = 'cmwv7qvoe00a0vaop5msxnrd6' AND latitude IS NULL; -- Bhubaneswar
UPDATE bus_stops SET latitude = 23.05558, longitude = 87.026871, updated_at = @now WHERE id = 'cmwv7qvof00c13iggeac8mgct' AND latitude IS NULL; -- Bibarda
UPDATE bus_stops SET latitude = 22.583336, longitude = 86.913825, updated_at = @now WHERE id = 'cmwv7qvod002lqre6kdan1a72' AND latitude IS NULL; -- Binpur
UPDATE bus_stops SET latitude = 22.67662, longitude = 88.434999, updated_at = @now WHERE id = 'cmwv7qvof00cfvci4bjz6l3g9' AND latitude IS NULL; -- Birati
UPDATE bus_stops SET latitude = 23.075734, longitude = 87.314634, updated_at = @now WHERE id = 'cmwv7qvoc001k09rxefmmclzs' AND latitude IS NULL; -- Bishnupur
UPDATE bus_stops SET latitude = 22.553991, longitude = 88.351705, updated_at = @now WHERE id = 'cmwv7qvog00fi5vk2hb7oqkwi' AND latitude IS NULL; -- Biswa Bangla
UPDATE bus_stops SET latitude = 23.65796, longitude = 86.083916, updated_at = @now WHERE id = 'cmwv7qvof00axleq0hifyabpo' AND latitude IS NULL; -- Bokaro
UPDATE bus_stops SET latitude = 23.661154, longitude = 87.696242, updated_at = @now WHERE id = 'cmwv7qvod00304lx100ihg2v9' AND latitude IS NULL; -- Bolpur
UPDATE bus_stops SET latitude = 23.66581, longitude = 87.704275, updated_at = @now WHERE id = 'cmwv7qvoh00gfmw40hujopwdb' AND latitude IS NULL; -- Bolpur Sriniketan
UPDATE bus_stops SET latitude = 23.056982, longitude = 88.781352, updated_at = @now WHERE id = 'cmwv7qvoe00abbptnyfykt0b2' AND latitude IS NULL; -- Bongaon
UPDATE bus_stops SET latitude = 23.425893, longitude = 87.289849, updated_at = @now WHERE id = 'cmwv7qvod00542oh721v1ked2' AND latitude IS NULL; -- Borjora
UPDATE bus_stops SET latitude = 23.168688, longitude = 86.834018, updated_at = @now WHERE id = 'cmwv7qvoe007qmv92tvgrfg0h' AND latitude IS NULL; -- Boro
UPDATE bus_stops SET latitude = 22.089628, longitude = 88.041296, updated_at = @now WHERE id = 'cmwv7qvod004zdijeuvx02rc9' AND latitude IS NULL; -- Brajalalchak
UPDATE bus_stops SET latitude = 23.401416, longitude = 87.547506, updated_at = @now WHERE id = 'cmwv7qvoe009rdq2anj2z09b2' AND latitude IS NULL; -- Budbud
UPDATE bus_stops SET latitude = 22.136136, longitude = 88.08356, updated_at = @now WHERE id = 'cmwv7qvod001sv6bqa7vqn2fu' AND latitude IS NULL; -- Chaitanyapur
UPDATE bus_stops SET latitude = 26.024162, longitude = 87.960491, updated_at = @now WHERE id = 'cmwv7qvoe006im57lr9v76u3j' AND latitude IS NULL; -- Chakulia
UPDATE bus_stops SET latitude = 22.838992, longitude = 87.971432, updated_at = @now WHERE id = 'cmwv7qvoe006ycgvsc12f9ymq' AND latitude IS NULL; -- Champadanga
UPDATE bus_stops SET latitude = 22.092738, longitude = 87.857301, updated_at = @now WHERE id = 'cmwv7qvod003rrbbovo8hyo8n' AND latitude IS NULL; -- Chandipur
UPDATE bus_stops SET latitude = 22.689023, longitude = 88.262916, updated_at = @now WHERE id = 'cmwv7qvoe006wr5vlnyf1z33p' AND latitude IS NULL; -- Chanditala
UPDATE bus_stops SET latitude = 22.738743, longitude = 87.341018, updated_at = @now WHERE id = 'cmwv7qvod002gf852ymihn10f' AND latitude IS NULL; -- Chandrakona Road
UPDATE bus_stops SET latitude = 22.729481, longitude = 87.51424, updated_at = @now WHERE id = 'cmwv7qvod0062umghjnoxyn53' AND latitude IS NULL; -- Chandrakona Town
UPDATE bus_stops SET latitude = 22.838992, longitude = 87.971432, updated_at = @now WHERE id = 'cmwv7qvoi00huycxtji0tg1jq' AND latitude IS NULL; -- Chapadanga
UPDATE bus_stops SET latitude = 23.632799, longitude = 86.175403, updated_at = @now WHERE id = 'cmwv7qvoh00hn01e23kaefnr7' AND latitude IS NULL; -- Chas Road
UPDATE bus_stops SET latitude = 23.304921, longitude = 86.975021, updated_at = @now WHERE id = 'cmwv7qvoc000vf4css1r5f7iu' AND latitude IS NULL; -- Chhatna
UPDATE bus_stops SET latitude = 22.623593, longitude = 88.441046, updated_at = @now WHERE id = 'cmwv7qvoe007yxrrxiona2wrz' AND latitude IS NULL; -- Chinar Park
UPDATE bus_stops SET latitude = 22.623665, longitude = 88.441049, updated_at = @now WHERE id = 'cmwv7qvod005awfjppvhegl3o' AND latitude IS NULL; -- Chinark park
UPDATE bus_stops SET latitude = 22.618724, longitude = 88.3793, updated_at = @now WHERE id = 'cmwv7qvod003lkmd0c791zebt' AND latitude IS NULL; -- Chiria More
UPDATE bus_stops SET latitude = 22.618724, longitude = 88.3793, updated_at = @now WHERE id = 'cmwv7qvod0057ss5arffrpnlo' AND latitude IS NULL; -- Chiriamore
UPDATE bus_stops SET latitude = 23.849157, longitude = 86.901887, updated_at = @now WHERE id = 'cmwv7qvod002xiikkgv763m7i' AND latitude IS NULL; -- Chittaranjan
UPDATE bus_stops SET latitude = 22.575055, longitude = 88.391878, updated_at = @now WHERE id = 'cmwv7qvof00c8gugazivqrbn7' AND latitude IS NULL; -- CIT Road
UPDATE bus_stops SET latitude = 22.738743, longitude = 87.341018, updated_at = @now WHERE id = 'cmwv7qvod0041fi8lnpxotx6z' AND latitude IS NULL; -- Ck road
UPDATE bus_stops SET latitude = 22.729481, longitude = 87.51424, updated_at = @now WHERE id = 'cmwv7qvod001p92f7d99wcvm2' AND latitude IS NULL; -- CK Town
UPDATE bus_stops SET latitude = 21.780592, longitude = 87.744829, updated_at = @now WHERE id = 'cmwv7qvof00as0tpvn80ntzj4' AND latitude IS NULL; -- Contai
UPDATE bus_stops SET latitude = 26.318634, longitude = 89.456181, updated_at = @now WHERE id = 'cmwv7qvoh00gxcrco738nyuoj' AND latitude IS NULL; -- Coochbehar
UPDATE bus_stops SET latitude = 20.4686, longitude = 85.8792, updated_at = @now WHERE id = 'cmwv7qvoe009z3vipvxyj5kt5' AND latitude IS NULL; -- Cuttack
UPDATE bus_stops SET latitude = 22.50218, longitude = 86.991087, updated_at = @now WHERE id = 'cmwv7qvoe006hzmcwb6k6mv6p' AND latitude IS NULL; -- Dahijuri
UPDATE bus_stops SET latitude = 22.65575, longitude = 88.360642, updated_at = @now WHERE id = 'cmwv7qvod003jkywapyz1d4tq' AND latitude IS NULL; -- Dakshineswar
UPDATE bus_stops SET latitude = 25.873962, longitude = 87.839125, updated_at = @now WHERE id = 'cmwv7qvoh00gj35dejk3gb9xz' AND latitude IS NULL; -- Dalkhola
UPDATE bus_stops SET latitude = 22.011178, longitude = 87.41994, updated_at = @now WHERE id = 'cmwv7qvoe006uz0d5xmnjp1c2' AND latitude IS NULL; -- Dantan
UPDATE bus_stops SET latitude = 26.732383, longitude = 88.407693, updated_at = @now WHERE id = 'cmwv7qvod002zgmwiw9cvqp12' AND latitude IS NULL; -- Darjeeling More
UPDATE bus_stops SET latitude = 22.607579, longitude = 87.722846, updated_at = @now WHERE id = 'cmwv7qvoc000mtiqpp7df2fee' AND latitude IS NULL; -- Daspur
UPDATE bus_stops SET latitude = 22.395552, longitude = 87.5616, updated_at = @now WHERE id = 'cmwv7qvoc000hbbg98ev176nd' AND latitude IS NULL; -- Debra
UPDATE bus_stops SET latitude = 23.204846, longitude = 87.069666, updated_at = @now WHERE id = 'cmwv7qvoc0014uwrr2l91qg58' AND latitude IS NULL; -- Dhaldanga
UPDATE bus_stops SET latitude = 23.791302, longitude = 86.429478, updated_at = @now WHERE id = 'cmwv7qvoe006qro3dhl27c7ys' AND latitude IS NULL; -- Dhanbad Rail Station
UPDATE bus_stops SET latitude = 23.791302, longitude = 86.429478, updated_at = @now WHERE id = 'cmwv7qvoe006p0t5gtm7vvuy3' AND latitude IS NULL; -- Dhanbad station
UPDATE bus_stops SET latitude = 22.967304, longitude = 88.098459, updated_at = @now WHERE id = 'cmwv7qvoi00iuo7mjf5p1pcge' AND latitude IS NULL; -- Dhaniakhali
UPDATE bus_stops SET latitude = 22.560609, longitude = 88.353166, updated_at = @now WHERE id = 'cmwv7qvod004lxysy1y5xmj75' AND latitude IS NULL; -- Dharmatala
UPDATE bus_stops SET latitude = 24.678654, longitude = 87.954654, updated_at = @now WHERE id = 'cmwv7qvoe00acz6ymuysb833o' AND latitude IS NULL; -- Dhuliyan
UPDATE bus_stops SET latitude = 22.103425, longitude = 87.58263, updated_at = @now WHERE id = 'cmwv7qvod002i5n1r2hlivjku' AND latitude IS NULL; -- Dhumsai
UPDATE bus_stops SET latitude = 21.623077, longitude = 87.508253, updated_at = @now WHERE id = 'cmwv7qvod00259ai21tkjzdru' AND latitude IS NULL; -- Digha
UPDATE bus_stops SET latitude = 21.623077, longitude = 87.508253, updated_at = @now WHERE id = 'cmwv7qvoe009eznfx0akmjd19' AND latitude IS NULL; -- Digha Boarder
UPDATE bus_stops SET latitude = 23.803031, longitude = 87.379095, updated_at = @now WHERE id = 'cmwv7qvoe008k036ph5g769n0' AND latitude IS NULL; -- Dubrajpur
UPDATE bus_stops SET latitude = 22.652496, longitude = 88.3773, updated_at = @now WHERE id = 'cmwv7qvoc00194pa3wu8tdetq' AND latitude IS NULL; -- Dunlop
UPDATE bus_stops SET latitude = 22.071261, longitude = 88.137623, updated_at = @now WHERE id = 'cmwv7qvoc000tf4o04ht7f0fx' AND latitude IS NULL; -- Durgachak
UPDATE bus_stops SET latitude = 23.494862, longitude = 87.318183, updated_at = @now WHERE id = 'cmwv7qvod005xafxv4xmoo08n' AND latitude IS NULL; -- Durgapur
UPDATE bus_stops SET latitude = 23.494862, longitude = 87.318183, updated_at = @now WHERE id = 'cmwv7qvof00bozm0cv1ucn6jn' AND latitude IS NULL; -- Durgapur bus stand
UPDATE bus_stops SET latitude = 23.535717, longitude = 87.29789, updated_at = @now WHERE id = 'cmwv7qvoh00grko4erc8nvm8d' AND latitude IS NULL; -- Durgapur City Center
UPDATE bus_stops SET latitude = 23.535717, longitude = 87.29789, updated_at = @now WHERE id = 'cmwv7qvod002a6vxzlfhi919d' AND latitude IS NULL; -- Durgapur City Centre
UPDATE bus_stops SET latitude = 23.494862, longitude = 87.318183, updated_at = @now WHERE id = 'cmwv7qvod005526v47cn4vkl0' AND latitude IS NULL; -- Durgapur Station
UPDATE bus_stops SET latitude = 23.85422, longitude = 87.453131, updated_at = @now WHERE id = 'cmwv7qvof00cljkudu24x2eke' AND latitude IS NULL; -- Durlabpur
UPDATE bus_stops SET latitude = 21.9047, longitude = 87.536655, updated_at = @now WHERE id = 'cmwv7qvoc001ftolbhki2ml2v' AND latitude IS NULL; -- Egra
UPDATE bus_stops SET latitude = 22.541045, longitude = 88.346806, updated_at = @now WHERE id = 'cmwv7qvoe006neo9jpl7aqfmp' AND latitude IS NULL; -- Exide
UPDATE bus_stops SET latitude = 22.542611, longitude = 88.347891, updated_at = @now WHERE id = 'cmwv7qvof00c73thcgjdicj5l' AND latitude IS NULL; -- Exide More
UPDATE bus_stops SET latitude = 24.786898, longitude = 87.909906, updated_at = @now WHERE id = 'cmwv7qvoi00i1c6tfbeww3n03' AND latitude IS NULL; -- Farakka
UPDATE bus_stops SET latitude = 22.222494, longitude = 88.047416, updated_at = @now WHERE id = 'cmwv7qvoe007efdvlw2tez42w' AND latitude IS NULL; -- Gadiyara
UPDATE bus_stops SET latitude = 22.861818, longitude = 87.355417, updated_at = @now WHERE id = 'cmwv7qvod001n3pzionuu49y1' AND latitude IS NULL; -- Garbeta
UPDATE bus_stops SET latitude = 22.861818, longitude = 87.355417, updated_at = @now WHERE id = 'cmwv7qvod002evhnnx6j2h3kd' AND latitude IS NULL; -- Garhbeta
UPDATE bus_stops SET latitude = 22.466016, longitude = 88.392848, updated_at = @now WHERE id = 'cmwv7qvod002wu0z4f9hgh33o' AND latitude IS NULL; -- Garia
UPDATE bus_stops SET latitude = 22.466016, longitude = 88.392848, updated_at = @now WHERE id = 'cmwv7qvoe006vzvcaabjct2t4' AND latitude IS NULL; -- Garia 6 No
UPDATE bus_stops SET latitude = 22.466016, longitude = 88.392848, updated_at = @now WHERE id = 'cmwv7qvoh00hgsm4e5w9a17fi' AND latitude IS NULL; -- Garia More
UPDATE bus_stops SET latitude = 22.466016, longitude = 88.392848, updated_at = @now WHERE id = 'cmwv7qvoe006o3iv8o36zvoqw' AND latitude IS NULL; -- Garia station
UPDATE bus_stops SET latitude = 25.215892, longitude = 88.193303, updated_at = @now WHERE id = 'cmwv7qvoi00ikev3dxwgplca8' AND latitude IS NULL; -- Gazol
UPDATE bus_stops SET latitude = 22.201479, longitude = 88.047205, updated_at = @now WHERE id = 'cmwv7qvof00bf2qqhgb1undty' AND latitude IS NULL; -- Geonkhali
UPDATE bus_stops SET latitude = 22.66453, longitude = 87.733857, updated_at = @now WHERE id = 'cmwv7qvoc000nr1tk1wtaqv97' AND latitude IS NULL; -- Ghatal
UPDATE bus_stops SET latitude = 22.585311, longitude = 86.476822, updated_at = @now WHERE id = 'cmwv7qvoe006jebdrnz8o7lnp' AND latitude IS NULL; -- Ghatshila
UPDATE bus_stops SET latitude = 22.488108, longitude = 86.85335, updated_at = @now WHERE id = 'cmwv7qvog00e2bubq37qio9cy' AND latitude IS NULL; -- Gidhni
UPDATE bus_stops SET latitude = 22.70989, longitude = 87.169777, updated_at = @now WHERE id = 'cmwv7qvod005r5igrfk01wj6c' AND latitude IS NULL; -- Goaltore
UPDATE bus_stops SET latitude = 23.077061, longitude = 86.906197, updated_at = @now WHERE id = 'cmwv7qvof00c0n0gelrfnj28z' AND latitude IS NULL; -- Gobindpur
UPDATE bus_stops SET latitude = 22.877404, longitude = 88.764396, updated_at = @now WHERE id = 'cmwv7qvog00f7c0xfkf4g4k7g' AND latitude IS NULL; -- Gobordanga
UPDATE bus_stops SET latitude = 22.889309, longitude = 87.706238, updated_at = @now WHERE id = 'cmwv7qvoi00j0pfhlss49l3sl' AND latitude IS NULL; -- Goghat
UPDATE bus_stops SET latitude = 24.393068, longitude = 87.903843, updated_at = @now WHERE id = 'cmwv7qvod004crelk72ahkw3z' AND latitude IS NULL; -- Golgram
UPDATE bus_stops SET latitude = 22.516276, longitude = 88.366237, updated_at = @now WHERE id = 'cmwv7qvof00cipp23nd6ec583' AND latitude IS NULL; -- Golpark
UPDATE bus_stops SET latitude = 22.333396, longitude = 88.406136, updated_at = @now WHERE id = 'cmwv7qvoe0090gx532xqxp68d' AND latitude IS NULL; -- Gopalpur
UPDATE bus_stops SET latitude = 22.20917, longitude = 86.897392, updated_at = @now WHERE id = 'cmwv7qvoc0002nj1gj0byk819' AND latitude IS NULL; -- Gopiballavpur
UPDATE bus_stops SET latitude = 22.0736, longitude = 88.253214, updated_at = @now WHERE id = 'cmwv7qvof00dcz5ofer97fhj2' AND latitude IS NULL; -- Gouripur
UPDATE bus_stops SET latitude = 23.492622, longitude = 87.737102, updated_at = @now WHERE id = 'cmwv7qvoc001cj6hfl9ek07e9' AND latitude IS NULL; -- Guskara
UPDATE bus_stops SET latitude = 23.489365, longitude = 87.74399, updated_at = @now WHERE id = 'cmwv7qvof00cof6ws6z50lekq' AND latitude IS NULL; -- Guskara bus stand
UPDATE bus_stops SET latitude = 26.180598, longitude = 91.753943, updated_at = @now WHERE id = 'cmwv7qvog00fldy9j796urlsz' AND latitude IS NULL; -- Guwahati
UPDATE bus_stops SET latitude = 22.840869, longitude = 88.657583, updated_at = @now WHERE id = 'cmwv7qvof00btk6nc71a183z1' AND latitude IS NULL; -- Habra
UPDATE bus_stops SET latitude = 22.044614, longitude = 88.065459, updated_at = @now WHERE id = 'cmwv7qvod002ubdk3lycrg00i' AND latitude IS NULL; -- Haldia
UPDATE bus_stops SET latitude = 22.071261, longitude = 88.137623, updated_at = @now WHERE id = 'cmwv7qvoc000c9xl48pvezxl6' AND latitude IS NULL; -- Haldia Durgachak
UPDATE bus_stops SET latitude = 22.025502, longitude = 88.062287, updated_at = @now WHERE id = 'cmwv7qvod001uiqfd8c092mpv' AND latitude IS NULL; -- Haldia Township
UPDATE bus_stops SET latitude = 22.627751, longitude = 88.433514, updated_at = @now WHERE id = 'cmwv7qvoe0095fkvkrs47xe96' AND latitude IS NULL; -- Haldiram
UPDATE bus_stops SET latitude = 22.223678, longitude = 88.46079, updated_at = @now WHERE id = 'cmwv7qvof00d6bxcscjektsfp' AND latitude IS NULL; -- Harinarayanpur
UPDATE bus_stops SET latitude = 22.412517, longitude = 88.418577, updated_at = @now WHERE id = 'cmwv7qvoh00hfgijg78rfm73s' AND latitude IS NULL; -- Harinavi
UPDATE bus_stops SET latitude = 22.194049, longitude = 88.366449, updated_at = @now WHERE id = 'cmwv7qvoe008lfpftmg3b1p9a' AND latitude IS NULL; -- Haripur
UPDATE bus_stops SET latitude = 23.061997, longitude = 86.878598, updated_at = @now WHERE id = 'cmwv7qvod005qec03jiykbyeh' AND latitude IS NULL; -- Hatirampur
UPDATE bus_stops SET latitude = 22.522723, longitude = 88.349924, updated_at = @now WHERE id = 'cmwv7qvoi00i8z01nm6fwfhr9' AND latitude IS NULL; -- Hazra
UPDATE bus_stops SET latitude = 22.522723, longitude = 88.349924, updated_at = @now WHERE id = 'cmwv7qvoh00hhytrpqz5skmyg' AND latitude IS NULL; -- Hazra More
UPDATE bus_stops SET latitude = 21.968524, longitude = 87.803593, updated_at = @now WHERE id = 'cmwv7qvod002svxnqnzn12c10' AND latitude IS NULL; -- Henria
UPDATE bus_stops SET latitude = 22.31808, longitude = 88.376341, updated_at = @now WHERE id = 'cmwv7qvoh00gd615zrq2z6hh9' AND latitude IS NULL; -- Heria
UPDATE bus_stops SET latitude = 22.582871, longitude = 88.342811, updated_at = @now WHERE id = 'cmwv7qvod002mwg4pcqhme956' AND latitude IS NULL; -- Howrah
UPDATE bus_stops SET latitude = 23.627, longitude = 87.538529, updated_at = @now WHERE id = 'cmwv7qvod001wsn1z95s0capn' AND latitude IS NULL; -- Ilambazar
UPDATE bus_stops SET latitude = 23.157392, longitude = 87.634683, updated_at = @now WHERE id = 'cmwv7qvog00eddaqeiqjzjv3e' AND latitude IS NULL; -- Indas
UPDATE bus_stops SET latitude = 26.256365, longitude = 88.186052, updated_at = @now WHERE id = 'cmwv7qvof00aybzwpdcdo48gy' AND latitude IS NULL; -- Islampur
UPDATE bus_stops SET latitude = 22.495499, longitude = 88.370901, updated_at = @now WHERE id = 'cmwv7qvof00ch42u5rq10boq9' AND latitude IS NULL; -- Jadavpur
UPDATE bus_stops SET latitude = 22.495654, longitude = 88.370612, updated_at = @now WHERE id = 'cmwv7qvof00ce0pdluippwepd' AND latitude IS NULL; -- Jadavpur 8B bus stand
UPDATE bus_stops SET latitude = 26.854859, longitude = 89.376732, updated_at = @now WHERE id = 'cmwv7qvoh00gw6rxcs4caeunv' AND latitude IS NULL; -- Jaigaon
UPDATE bus_stops SET latitude = 21.797637, longitude = 87.220064, updated_at = @now WHERE id = 'cmwv7qvoe006tqipb8z2wdp8u' AND latitude IS NULL; -- Jaleswar
UPDATE bus_stops SET latitude = 24.459111, longitude = 88.041287, updated_at = @now WHERE id = 'cmwv7qvof00b3c14qc9nl2frl' AND latitude IS NULL; -- Jangipur
UPDATE bus_stops SET latitude = 22.92387, longitude = 87.610545, updated_at = @now WHERE id = 'cmwv7qvof00cn08b2f6wxxvo7' AND latitude IS NULL; -- Jayrambati
UPDATE bus_stops SET latitude = 23.364868, longitude = 85.978426, updated_at = @now WHERE id = 'cmwv7qvoh00hlssm0v69aaivv' AND latitude IS NULL; -- Jhalda
UPDATE bus_stops SET latitude = 23.353617, longitude = 86.904653, updated_at = @now WHERE id = 'cmwv7qvoc000xw1a4vvl8ggfa' AND latitude IS NULL; -- Jhantipahari
UPDATE bus_stops SET latitude = 22.439606, longitude = 86.992676, updated_at = @now WHERE id = 'cmwv7qvoc0004fe2l21u32v7k' AND latitude IS NULL; -- Jhargram
UPDATE bus_stops SET latitude = 22.439606, longitude = 86.992676, updated_at = @now WHERE id = 'cmwv7qvod004pv0knigx5fy0q' AND latitude IS NULL; -- Jhargram bus stand
UPDATE bus_stops SET latitude = 22.809836, longitude = 86.646612, updated_at = @now WHERE id = 'cmwv7qvod005y4efp6h2v94vd' AND latitude IS NULL; -- Jhilimili
UPDATE bus_stops SET latitude = 23.428865, longitude = 86.888028, updated_at = @now WHERE id = 'cmwv7qvoc000ypttr50wy8qsg' AND latitude IS NULL; -- Jorhira
UPDATE bus_stops SET latitude = 22.328363, longitude = 87.232518, updated_at = @now WHERE id = 'cmwv7qvoh00h70wotsa4obzu7' AND latitude IS NULL; -- Kalaikunda
UPDATE bus_stops SET latitude = 23.221118, longitude = 88.359189, updated_at = @now WHERE id = 'cmwv7qvoe009om24d0mtr1je6' AND latitude IS NULL; -- Kalna
UPDATE bus_stops SET latitude = 22.974972, longitude = 88.434592, updated_at = @now WHERE id = 'cmwv7qvoe0088rkx3gf7542nh' AND latitude IS NULL; -- Kalyani
UPDATE bus_stops SET latitude = 22.974972, longitude = 88.434592, updated_at = @now WHERE id = 'cmwv7qvod005n8wbtkg9bb7if' AND latitude IS NULL; -- Kalyani Station
UPDATE bus_stops SET latitude = 22.449524, longitude = 88.395539, updated_at = @now WHERE id = 'cmwv7qvoe008o3mlos6vnxrf8' AND latitude IS NULL; -- Kamalgazi
UPDATE bus_stops SET latitude = 23.303964, longitude = 86.846569, updated_at = @now WHERE id = 'cmwv7qvoc0013v3guty0wylem' AND latitude IS NULL; -- Kamalpur
UPDATE bus_stops SET latitude = 22.898511, longitude = 87.657444, updated_at = @now WHERE id = 'cmwv7qvoc000qlnfuv5aviyw8' AND latitude IS NULL; -- Kamarpukur
UPDATE bus_stops SET latitude = 22.949643, longitude = 88.437884, updated_at = @now WHERE id = 'cmwv7qvod005mecg0lzjxbkvo' AND latitude IS NULL; -- Kanchrapara
UPDATE bus_stops SET latitude = 23.957862, longitude = 88.042245, updated_at = @now WHERE id = 'cmwv7qvod0033vp013zlprjy2' AND latitude IS NULL; -- Kandi
UPDATE bus_stops SET latitude = 23.965374, longitude = 88.038503, updated_at = @now WHERE id = 'cmwv7qvoh00h2dv01igetcm3e' AND latitude IS NULL; -- Kandi Bus stand
UPDATE bus_stops SET latitude = 21.788462, longitude = 87.733908, updated_at = @now WHERE id = 'cmwv7qvod0024px2n703qzhds' AND latitude IS NULL; -- Kanthi
UPDATE bus_stops SET latitude = 23.981603, longitude = 88.62961, updated_at = @now WHERE id = 'cmwv7qvoe00an29snlltq63ar' AND latitude IS NULL; -- Karimpur
UPDATE bus_stops SET latitude = 22.58638, longitude = 88.421531, updated_at = @now WHERE id = 'cmwv7qvoc001agiwf3v5l8hze' AND latitude IS NULL; -- Karunamoyee
UPDATE bus_stops SET latitude = 23.433923, longitude = 86.66689, updated_at = @now WHERE id = 'cmwv7qvoe006d63zsoa1oyyxm' AND latitude IS NULL; -- Kashipur
UPDATE bus_stops SET latitude = 23.640004, longitude = 88.123757, updated_at = @now WHERE id = 'cmwv7qvog00fcd6e6j7ds9ebi' AND latitude IS NULL; -- Katwa
UPDATE bus_stops SET latitude = 23.637797, longitude = 88.126867, updated_at = @now WHERE id = 'cmwv7qvoe007b5tvkkeniqte0' AND latitude IS NULL; -- Katwa bus stand
UPDATE bus_stops SET latitude = 23.195915, longitude = 86.514881, updated_at = @now WHERE id = 'cmwv7qvoi00idb41cn498yx1t' AND latitude IS NULL; -- Kenda
UPDATE bus_stops SET latitude = 22.458094, longitude = 87.324733, updated_at = @now WHERE id = 'cmwv7qvof00bsukcgua2dfqk7' AND latitude IS NULL; -- Keranichoti
UPDATE bus_stops SET latitude = 22.131098, longitude = 87.231194, updated_at = @now WHERE id = 'cmwv7qvod005gbei0sezhh4mj' AND latitude IS NULL; -- Keshiary
UPDATE bus_stops SET latitude = 22.558141, longitude = 87.461643, updated_at = @now WHERE id = 'cmwv7qvod0037t5eeei6fp8ia' AND latitude IS NULL; -- Keshpur
UPDATE bus_stops SET latitude = 23.70087, longitude = 88.04731, updated_at = @now WHERE id = 'cmwv7qvog00empapnjmywfc38' AND latitude IS NULL; -- Ketugram
UPDATE bus_stops SET latitude = 22.016317, longitude = 87.416427, updated_at = @now WHERE id = 'cmwv7qvod0065lu1np74wbv1e' AND latitude IS NULL; -- Khakurda
UPDATE bus_stops SET latitude = 22.34309, longitude = 87.301288, updated_at = @now WHERE id = 'cmwv7qvoc000i11r8e3arg6ja' AND latitude IS NULL; -- Khargapur
UPDATE bus_stops SET latitude = 22.34309, longitude = 87.301288, updated_at = @now WHERE id = 'cmwv7qvoh00g3ftiupqkd3l07' AND latitude IS NULL; -- Khargapur Bus Stand
UPDATE bus_stops SET latitude = 22.340614, longitude = 87.389192, updated_at = @now WHERE id = 'cmwv7qvod005essab7afg14pt' AND latitude IS NULL; -- Khargapur Bypass
UPDATE bus_stops SET latitude = 22.33994, longitude = 87.325005, updated_at = @now WHERE id = 'cmwv7qvod0051e1rqk2r4t5ts' AND latitude IS NULL; -- Khargapur Rail Station
UPDATE bus_stops SET latitude = 22.33994, longitude = 87.325005, updated_at = @now WHERE id = 'cmwv7qvof00bidhw3a0a9fm9v' AND latitude IS NULL; -- Khargapur station
UPDATE bus_stops SET latitude = 22.975325, longitude = 86.853961, updated_at = @now WHERE id = 'cmwv7qvoc0008iqshd81hbgyp' AND latitude IS NULL; -- Khatra
UPDATE bus_stops SET latitude = 22.972479, longitude = 87.649053, updated_at = @now WHERE id = 'cmwv7qvoe0073mvany84plhf7' AND latitude IS NULL; -- Khatul
UPDATE bus_stops SET latitude = 22.338431, longitude = 87.185129, updated_at = @now WHERE id = 'cmwv7qvoe007lhz9e5p2ea81l' AND latitude IS NULL; -- Khemasuli
UPDATE bus_stops SET latitude = 22.710406, longitude = 87.614965, updated_at = @now WHERE id = 'cmwv7qvoc000rngxjjp9bidbr' AND latitude IS NULL; -- Khirpai
UPDATE bus_stops SET latitude = 22.016317, longitude = 87.416427, updated_at = @now WHERE id = 'cmwv7qvoe008qp8ccd84lz18n' AND latitude IS NULL; -- Khukurda
UPDATE bus_stops SET latitude = 23.763882, longitude = 87.880122, updated_at = @now WHERE id = 'cmwv7qvod0031jlytehlin7jn' AND latitude IS NULL; -- Kirnahar
UPDATE bus_stops SET latitude = 22.435141, longitude = 87.880907, updated_at = @now WHERE id = 'cmwv7qvod003fwic7v17v6q0t' AND latitude IS NULL; -- Kolaghat
UPDATE bus_stops SET latitude = 22.601278, longitude = 88.384147, updated_at = @now WHERE id = 'cmwv7qvoe006b2m3ja1jltua0' AND latitude IS NULL; -- Kolkata
UPDATE bus_stops SET latitude = 22.601278, longitude = 88.384147, updated_at = @now WHERE id = 'cmwv7qvod003mkqzuij5834t9' AND latitude IS NULL; -- Kolkata Station
UPDATE bus_stops SET latitude = 22.618466, longitude = 88.296875, updated_at = @now WHERE id = 'cmwv7qvod003i3ry1x9664l71' AND latitude IS NULL; -- Kona
UPDATE bus_stops SET latitude = 23.411277, longitude = 86.07953, updated_at = @now WHERE id = 'cmwv7qvoh00hmq9mi762dcaov' AND latitude IS NULL; -- Kotshila
UPDATE bus_stops SET latitude = 23.011221, longitude = 87.596061, updated_at = @now WHERE id = 'cmwv7qvoe006s0acx9dgwh1iz' AND latitude IS NULL; -- Kotulpur
UPDATE bus_stops SET latitude = 23.778328, longitude = 87.426676, updated_at = @now WHERE id = 'cmwv7qvod0021lto3363x1le6' AND latitude IS NULL; -- Krishna Nagar
UPDATE bus_stops SET latitude = 22.187024, longitude = 88.118406, updated_at = @now WHERE id = 'cmwv7qvod002pjkj0tlpgp3lv' AND latitude IS NULL; -- Kukrahati
UPDATE bus_stops SET latitude = 23.967647, longitude = 87.957913, updated_at = @now WHERE id = 'cmwv7qvoe008bvnvjhdlj1506' AND latitude IS NULL; -- Kuli
UPDATE bus_stops SET latitude = 22.175647, longitude = 87.158902, updated_at = @now WHERE id = 'cmwv7qvoh00h0o1n5z4l1xgah' AND latitude IS NULL; -- Kultikri
UPDATE bus_stops SET latitude = 23.729962, longitude = 87.507563, updated_at = @now WHERE id = 'cmwv7qvoh00gl6fikqhuaawf0' AND latitude IS NULL; -- Kultora
UPDATE bus_stops SET latitude = 23.389846, longitude = 88.127861, updated_at = @now WHERE id = 'cmwv7qvod004td5dp7u35led3' AND latitude IS NULL; -- Kusumgram
UPDATE bus_stops SET latitude = 23.812563, longitude = 87.8057, updated_at = @now WHERE id = 'cmwv7qvoe009bg1txq80epixj' AND latitude IS NULL; -- Labhpur
UPDATE bus_stops SET latitude = 22.585322, longitude = 87.04812, updated_at = @now WHERE id = 'cmwv7qvoc00060rhizcwfmm36' AND latitude IS NULL; -- Lalgarh
UPDATE bus_stops SET latitude = 24.420475, longitude = 88.255121, updated_at = @now WHERE id = 'cmwv7qvoi00hzr64y8g5s2b3a' AND latitude IS NULL; -- Lalgola
UPDATE bus_stops SET latitude = 22.133209, longitude = 88.42282, updated_at = @now WHERE id = 'cmwv7qvod005py5n4j12ldtjl' AND latitude IS NULL; -- Lalpur
UPDATE bus_stops SET latitude = 22.918799, longitude = 87.007364, updated_at = @now WHERE id = 'cmwv7qvod0061rrr817xpfymb' AND latitude IS NULL; -- Laxmisagar
UPDATE bus_stops SET latitude = 22.620903, longitude = 88.339404, updated_at = @now WHERE id = 'cmwv7qvoh00g1z2jd2tf0hknk' AND latitude IS NULL; -- Liluah
UPDATE bus_stops SET latitude = 22.336282, longitude = 87.049248, updated_at = @now WHERE id = 'cmwv7qvoc0003epuhraoayoix' AND latitude IS NULL; -- Lodha suli
UPDATE bus_stops SET latitude = 22.694784, longitude = 88.453018, updated_at = @now WHERE id = 'cmwv7qvoe0076574zc33cbcyx' AND latitude IS NULL; -- Madhyamgram
UPDATE bus_stops SET latitude = 22.983868, longitude = 88.368337, updated_at = @now WHERE id = 'cmwv7qvog00fx8tig6mf2q6nd' AND latitude IS NULL; -- Magra
UPDATE bus_stops SET latitude = 22.341113, longitude = 88.387292, updated_at = @now WHERE id = 'cmwv7qvog00ebfpqvhmfoosyi' AND latitude IS NULL; -- Maheshpur
UPDATE bus_stops SET latitude = 22.188824, longitude = 87.983313, updated_at = @now WHERE id = 'cmwv7qvoc000dnn3nfms1919y' AND latitude IS NULL; -- Mahishadal
UPDATE bus_stops SET latitude = 23.414846, longitude = 88.719535, updated_at = @now WHERE id = 'cmwv7qvod004s8l4gptrzpoxz' AND latitude IS NULL; -- Majdia
UPDATE bus_stops SET latitude = 25.005745, longitude = 88.139848, updated_at = @now WHERE id = 'cmwv7qvof00b0ywrbw4b3vf1k' AND latitude IS NULL; -- Malda
UPDATE bus_stops SET latitude = 23.431629, longitude = 88.083249, updated_at = @now WHERE id = 'cmwv7qvof00d5htpk0qnfmpu9' AND latitude IS NULL; -- Maldanga
UPDATE bus_stops SET latitude = 24.077265, longitude = 87.722483, updated_at = @now WHERE id = 'cmwv7qvoe008e0renndlo8zw3' AND latitude IS NULL; -- Mallarpur
UPDATE bus_stops SET latitude = 23.05987, longitude = 86.660728, updated_at = @now WHERE id = 'cmwv7qvoc0018qu3mue9furzy' AND latitude IS NULL; -- Manbazar
UPDATE bus_stops SET latitude = 23.05987, longitude = 86.660728, updated_at = @now WHERE id = 'cmwv7qvoi00j2fx319e9vtkrx' AND latitude IS NULL; -- Manbazar bus stand
UPDATE bus_stops SET latitude = 22.082214, longitude = 87.638479, updated_at = @now WHERE id = 'cmwv7qvoc001ggdgc0aslyzqe' AND latitude IS NULL; -- Manglamaro
UPDATE bus_stops SET latitude = 23.573611, longitude = 88.228355, updated_at = @now WHERE id = 'cmwv7qvoe0081c1tsq15szif8' AND latitude IS NULL; -- Mango
UPDATE bus_stops SET latitude = 22.365818, longitude = 87.122473, updated_at = @now WHERE id = 'cmwv7qvoh00h1gnww1kohcbp0' AND latitude IS NULL; -- Manikpara
UPDATE bus_stops SET latitude = 22.869022, longitude = 87.867193, updated_at = @now WHERE id = 'cmwv7qvoe0071564y3kdsblyq' AND latitude IS NULL; -- Mayapur
UPDATE bus_stops SET latitude = 22.413217, longitude = 87.856636, updated_at = @now WHERE id = 'cmwv7qvoc000sgzhk5qfytxyt' AND latitude IS NULL; -- Mecheda
UPDATE bus_stops SET latitude = 22.413217, longitude = 87.856636, updated_at = @now WHERE id = 'cmwv7qvod003ta45ptzlqno6z' AND latitude IS NULL; -- Mecheda Flyover
UPDATE bus_stops SET latitude = 22.413217, longitude = 87.856636, updated_at = @now WHERE id = 'cmwv7qvoc000geg711jyqod8n' AND latitude IS NULL; -- Mecheda Station
UPDATE bus_stops SET latitude = 22.420703, longitude = 87.326996, updated_at = @now WHERE id = 'cmwv7qvof00ccx9jyyeuix3h9' AND latitude IS NULL; -- Medinipur
UPDATE bus_stops SET latitude = 23.573063, longitude = 87.107484, updated_at = @now WHERE id = 'cmwv7qvof00ck4ot5o78mqgk0' AND latitude IS NULL; -- Mejia
UPDATE bus_stops SET latitude = 23.177729, longitude = 88.096625, updated_at = @now WHERE id = 'cmwv7qvoe009pn5j3ua073bjo' AND latitude IS NULL; -- Memari
UPDATE bus_stops SET latitude = 23.177729, longitude = 88.096625, updated_at = @now WHERE id = 'cmwv7qvof00cpcxhashgxnyvq' AND latitude IS NULL; -- Memari Bus Stand
UPDATE bus_stops SET latitude = 22.425136, longitude = 87.307967, updated_at = @now WHERE id = 'cmwv7qvod002fhtk4gmonmu8o' AND latitude IS NULL; -- Midnapore
UPDATE bus_stops SET latitude = 22.541947, longitude = 88.354714, updated_at = @now WHERE id = 'cmwv7qvof00d1rowj6kuog3dj' AND latitude IS NULL; -- Minto Park
UPDATE bus_stops SET latitude = 21.842553, longitude = 87.422423, updated_at = @now WHERE id = 'cmwv7qvoe0078um90g4q0jwuq' AND latitude IS NULL; -- Mohanpur
UPDATE bus_stops SET latitude = 24.304808, longitude = 88.022089, updated_at = @now WHERE id = 'cmwv7qvoh00gir0kg3ktnhdoa' AND latitude IS NULL; -- Morgram
UPDATE bus_stops SET latitude = 24.300891, longitude = 88.032416, updated_at = @now WHERE id = 'cmwv7qvof00b7fhklzq6in98h' AND latitude IS NULL; -- Mougram
UPDATE bus_stops SET latitude = 22.239382, longitude = 87.754265, updated_at = @now WHERE id = 'cmwv7qvoe0080dz690a4xlj3a' AND latitude IS NULL; -- Moyna
UPDATE bus_stops SET latitude = 22.239382, longitude = 87.754265, updated_at = @now WHERE id = 'cmwv7qvog00e0cktyarvpr5m8' AND latitude IS NULL; -- Moyna Bus Stand
UPDATE bus_stops SET latitude = 22.492066, longitude = 88.411283, updated_at = @now WHERE id = 'cmwv7qvof00bh8ccews5awg0x' AND latitude IS NULL; -- Mukundapur
UPDATE bus_stops SET latitude = 22.962559, longitude = 86.787522, updated_at = @now WHERE id = 'cmwv7qvoh00gofa4aur1a4wkv' AND latitude IS NULL; -- Mukutmanipur
UPDATE bus_stops SET latitude = 23.397546, longitude = 88.3567, updated_at = @now WHERE id = 'cmwv7qvod0060bco7l1di8fga' AND latitude IS NULL; -- Nabadwip
UPDATE bus_stops SET latitude = 23.397546, longitude = 88.3567, updated_at = @now WHERE id = 'cmwv7qvoe0098oeai0kr4v2bg' AND latitude IS NULL; -- Nabadwip bus stand
UPDATE bus_stops SET latitude = 22.567568, longitude = 88.313683, updated_at = @now WHERE id = 'cmwv7qvod004j8ht581zx507c' AND latitude IS NULL; -- Nabanna
UPDATE bus_stops SET latitude = 22.622835, longitude = 88.413932, updated_at = @now WHERE id = 'cmwv7qvod0058o9brndji1zur' AND latitude IS NULL; -- Nagerbazar
UPDATE bus_stops SET latitude = 22.887006, longitude = 88.417653, updated_at = @now WHERE id = 'cmwv7qvod005lmpkqwtss1s9k' AND latitude IS NULL; -- Naihati
UPDATE bus_stops SET latitude = 24.296608, longitude = 87.835306, updated_at = @now WHERE id = 'cmwv7qvoe008cgq3rsvg1idub' AND latitude IS NULL; -- Nalhati
UPDATE bus_stops SET latitude = 22.197864, longitude = 87.924123, updated_at = @now WHERE id = 'cmwv7qvoc000e67w0a0ps4ge1' AND latitude IS NULL; -- Nandakumar
UPDATE bus_stops SET latitude = 22.197864, longitude = 87.924123, updated_at = @now WHERE id = 'cmwv7qvod001rtk2gu5hqb3ju' AND latitude IS NULL; -- Nandakumar Bazar
UPDATE bus_stops SET latitude = 22.003069, longitude = 87.980858, updated_at = @now WHERE id = 'cmwv7qvog00e8sdbaus694834' AND latitude IS NULL; -- Nandigram
UPDATE bus_stops SET latitude = 22.190659, longitude = 87.927636, updated_at = @now WHERE id = 'cmwv7qvoi00i39w1idyfzftwf' AND latitude IS NULL; -- Nandkumar
UPDATE bus_stops SET latitude = 23.704138, longitude = 87.867227, updated_at = @now WHERE id = 'cmwv7qvog00e31ezh0w3jyvkg' AND latitude IS NULL; -- Nanoor
UPDATE bus_stops SET latitude = 22.173862, longitude = 87.38103, updated_at = @now WHERE id = 'cmwv7qvog00f20k7gpq7d3e5s' AND latitude IS NULL; -- Narayangarh
UPDATE bus_stops SET latitude = 22.603245, longitude = 86.801146, updated_at = @now WHERE id = 'cmwv7qvoh00h6ole9qa6z3zkj' AND latitude IS NULL; -- Narayanpur
UPDATE bus_stops SET latitude = 22.439114, longitude = 88.396752, updated_at = @now WHERE id = 'cmwv7qvoi00iamu3ep8vwtu7g' AND latitude IS NULL; -- Narendrapur
UPDATE bus_stops SET latitude = 22.578575, longitude = 88.47167, updated_at = @now WHERE id = 'cmwv7qvog00eumkdt5gt8cxh8' AND latitude IS NULL; -- Narkelbagan
UPDATE bus_stops SET latitude = 23.949944, longitude = 87.57268, updated_at = @now WHERE id = 'cmwv7qvoe00a3l8nkq9ybo9bf' AND latitude IS NULL; -- Narsinghpur
UPDATE bus_stops SET latitude = 21.62102, longitude = 87.502151, updated_at = @now WHERE id = 'cmwv7qvoe0067y38w6z2raiot' AND latitude IS NULL; -- New Digha
UPDATE bus_stops SET latitude = 22.472658, longitude = 88.397751, updated_at = @now WHERE id = 'cmwv7qvof00cwtuzeejk5z02p' AND latitude IS NULL; -- New Garia
UPDATE bus_stops SET latitude = 22.588283, longitude = 88.473448, updated_at = @now WHERE id = 'cmwv7qvoe0096jqz40wijzlcj' AND latitude IS NULL; -- Newtown
UPDATE bus_stops SET latitude = 22.269224, longitude = 87.891745, updated_at = @now WHERE id = 'cmwv7qvof00bedjn92skuyyyp' AND latitude IS NULL; -- Nimtouri
UPDATE bus_stops SET latitude = 23.357386, longitude = 88.058939, updated_at = @now WHERE id = 'cmwv7qvof00dlsj4qbhl3z396' AND latitude IS NULL; -- Nittyanandapur
UPDATE bus_stops SET latitude = 22.639842, longitude = 88.394134, updated_at = @now WHERE id = 'cmwv7qvoe008zzh8mzqeg7u5r' AND latitude IS NULL; -- Nopara
UPDATE bus_stops SET latitude = 21.624429, longitude = 87.524976, updated_at = @now WHERE id = 'cmwv7qvof00ap7rnj0zzh3jvt' AND latitude IS NULL; -- Old Digha
UPDATE bus_stops SET latitude = 23.147943, longitude = 87.203059, updated_at = @now WHERE id = 'cmwv7qvoc001iv9pk0qz132sf' AND latitude IS NULL; -- Onda
UPDATE bus_stops SET latitude = 23.722434, longitude = 88.050747, updated_at = @now WHERE id = 'cmwv7qvoe009ajr8h36j3409u' AND latitude IS NULL; -- Pachundi
UPDATE bus_stops SET latitude = 23.810731, longitude = 87.488912, updated_at = @now WHERE id = 'cmwv7qvod002jnl5zeuiy04a4' AND latitude IS NULL; -- Palashbani
UPDATE bus_stops SET latitude = 23.443148, longitude = 87.458266, updated_at = @now WHERE id = 'cmwv7qvod001x05c7zznyuaab' AND latitude IS NULL; -- Panagarh
UPDATE bus_stops SET latitude = 23.443148, longitude = 87.458266, updated_at = @now WHERE id = 'cmwv7qvoe007aap2e6x1rgmmc' AND latitude IS NULL; -- Panagarh Bazar
UPDATE bus_stops SET latitude = 23.712169, longitude = 87.277177, updated_at = @now WHERE id = 'cmwv7qvoe008hp3g5tlf1h1hj' AND latitude IS NULL; -- Pandaveswar
UPDATE bus_stops SET latitude = 22.392694, longitude = 87.742741, updated_at = @now WHERE id = 'cmwv7qvoe00680pway4pu8nt3' AND latitude IS NULL; -- Panskura
UPDATE bus_stops SET latitude = 22.399471, longitude = 87.717507, updated_at = @now WHERE id = 'cmwv7qvof00arzwqa6fnbd65m' AND latitude IS NULL; -- Panskura St.
UPDATE bus_stops SET latitude = 22.392694, longitude = 87.742741, updated_at = @now WHERE id = 'cmwv7qvod0059f8k0j427tcnp' AND latitude IS NULL; -- Panskura Station
UPDATE bus_stops SET latitude = 22.519792, longitude = 86.84848, updated_at = @now WHERE id = 'cmwv7qvoe00824dsmdcby5zm1' AND latitude IS NULL; -- Parihati
UPDATE bus_stops SET latitude = 22.280377, longitude = 88.326316, updated_at = @now WHERE id = 'cmwv7qvog00eyxu64g9xwciil' AND latitude IS NULL; -- Parui
UPDATE bus_stops SET latitude = 22.020631, longitude = 87.540979, updated_at = @now WHERE id = 'cmwv7qvoe0077584ao1monxe2' AND latitude IS NULL; -- Patashpur
UPDATE bus_stops SET latitude = 25.609324, longitude = 85.123525, updated_at = @now WHERE id = 'cmwv7qvod0046cdvd3kf1sufy' AND latitude IS NULL; -- Patna
UPDATE bus_stops SET latitude = 23.19982, longitude = 87.532439, updated_at = @now WHERE id = 'cmwv7qvof00at6vvlrrj20ypc' AND latitude IS NULL; -- Patrasayer
UPDATE bus_stops SET latitude = 22.471928, longitude = 88.389746, updated_at = @now WHERE id = 'cmwv7qvog00fh15s3c0afihza' AND latitude IS NULL; -- Patuli
UPDATE bus_stops SET latitude = 22.28198, longitude = 87.586092, updated_at = @now WHERE id = 'cmwv7qvoh00gvtn17cf404t64' AND latitude IS NULL; -- Pingla
UPDATE bus_stops SET latitude = 22.56304, longitude = 87.181123, updated_at = @now WHERE id = 'cmwv7qvod005ftrai4h8il6xb' AND latitude IS NULL; -- Pirakata
UPDATE bus_stops SET latitude = 21.973076, longitude = 87.588072, updated_at = @now WHERE id = 'cmwv7qvof00bgpq6onw7bpn6p' AND latitude IS NULL; -- Pratapdighi
UPDATE bus_stops SET latitude = 23.20613, longitude = 87.020932, updated_at = @now WHERE id = 'cmwv7qvoc0015liut12bff0lp' AND latitude IS NULL; -- Puabagan
UPDATE bus_stops SET latitude = 23.158494, longitude = 86.650579, updated_at = @now WHERE id = 'cmwv7qvoe009vbgqjti8457v1' AND latitude IS NULL; -- Puncha
UPDATE bus_stops SET latitude = 19.807608, longitude = 85.825254, updated_at = @now WHERE id = 'cmwv7qvoe00a4i2k093xzv3wt' AND latitude IS NULL; -- Puri
UPDATE bus_stops SET latitude = 23.325579, longitude = 86.37798, updated_at = @now WHERE id = 'cmwv7qvod005oovpf7nuermz8' AND latitude IS NULL; -- Purulia
UPDATE bus_stops SET latitude = 23.325579, longitude = 86.37798, updated_at = @now WHERE id = 'cmwv7qvoi00ic3jb0522psumf' AND latitude IS NULL; -- Purulia Bus Stand
UPDATE bus_stops SET latitude = 23.325579, longitude = 86.37798, updated_at = @now WHERE id = 'cmwv7qvoe00agqjgwkwrthh89' AND latitude IS NULL; -- Purulia Busstand
UPDATE bus_stops SET latitude = 22.303922, longitude = 88.484082, updated_at = @now WHERE id = 'cmwv7qvoe007xr3a5wzbi1x94' AND latitude IS NULL; -- Purushottampur
UPDATE bus_stops SET latitude = 22.54149, longitude = 88.347349, updated_at = @now WHERE id = 'cmwv7qvog00fbukhg4wflxowj' AND latitude IS NULL; -- Rabindra Sadan
UPDATE bus_stops SET latitude = 22.312345, longitude = 87.873076, updated_at = @now WHERE id = 'cmwv7qvoe00692y3hvvtp7q1l' AND latitude IS NULL; -- Radhamoni
UPDATE bus_stops SET latitude = 22.312345, longitude = 87.873076, updated_at = @now WHERE id = 'cmwv7qvoi00j58kvozhyk9cef' AND latitude IS NULL; -- Radhmani
UPDATE bus_stops SET latitude = 23.538136, longitude = 86.673912, updated_at = @now WHERE id = 'cmwv7qvoe0084q9qxc3ukz26w' AND latitude IS NULL; -- Raghunathpur
UPDATE bus_stops SET latitude = 25.627197, longitude = 88.131797, updated_at = @now WHERE id = 'cmwv7qvof00azukjr639ec1nn' AND latitude IS NULL; -- Raiganj
UPDATE bus_stops SET latitude = 22.802487, longitude = 86.94662, updated_at = @now WHERE id = 'cmwv7qvod003o17y1b5473v6n' AND latitude IS NULL; -- Raipur
UPDATE bus_stops SET latitude = 23.945694, longitude = 87.31513, updated_at = @now WHERE id = 'cmwv7qvod0039sa6zntmlrfxu' AND latitude IS NULL; -- Rajnagar
UPDATE bus_stops SET latitude = 21.676884, longitude = 87.553927, updated_at = @now WHERE id = 'cmwv7qvoh00gc8tchmawq6ct3' AND latitude IS NULL; -- Ramanagar
UPDATE bus_stops SET latitude = 22.460779, longitude = 88.330003, updated_at = @now WHERE id = 'cmwv7qvoc00111c4le4q6wlaa' AND latitude IS NULL; -- Ramchandrapur
UPDATE bus_stops SET latitude = 22.828952, longitude = 87.599793, updated_at = @now WHERE id = 'cmwv7qvod002oef6ungunzs7e' AND latitude IS NULL; -- Ramjibanpur
UPDATE bus_stops SET latitude = 21.676884, longitude = 87.553927, updated_at = @now WHERE id = 'cmwv7qvod0066y8xnyo41uyyf' AND latitude IS NULL; -- Ramnagar
UPDATE bus_stops SET latitude = 24.170298, longitude = 87.790284, updated_at = @now WHERE id = 'cmwv7qvoe008dwx2sgkwaaduj' AND latitude IS NULL; -- Rampurhat
UPDATE bus_stops SET latitude = 23.106248, longitude = 87.277063, updated_at = @now WHERE id = 'cmwv7qvoc001jwitv7957jmcj' AND latitude IS NULL; -- Ramsagar
UPDATE bus_stops SET latitude = 23.173812, longitude = 88.563677, updated_at = @now WHERE id = 'cmwv7qvog00exesglcm28f1i2' AND latitude IS NULL; -- Ranaghat
UPDATE bus_stops SET latitude = 23.37005, longitude = 85.325039, updated_at = @now WHERE id = 'cmwv7qvof00cqdnewi564z1a0' AND latitude IS NULL; -- Ranchi
UPDATE bus_stops SET latitude = 26.890521, longitude = 88.70001, updated_at = @now WHERE id = 'cmwv7qvoe00879qsqtggcc73f' AND latitude IS NULL; -- Rangamati
UPDATE bus_stops SET latitude = 22.863611, longitude = 86.781702, updated_at = @now WHERE id = 'cmwv7qvog00f3bmcfsl6d9z9i' AND latitude IS NULL; -- Ranibadh
UPDATE bus_stops SET latitude = 22.863611, longitude = 86.781702, updated_at = @now WHERE id = 'cmwv7qvod002bgaka2rxezg9d' AND latitude IS NULL; -- Ranibandh
UPDATE bus_stops SET latitude = 22.051815, longitude = 88.086378, updated_at = @now WHERE id = 'cmwv7qvof00bap83lm4j46ux9' AND latitude IS NULL; -- Ranichak
UPDATE bus_stops SET latitude = 23.603045, longitude = 87.119379, updated_at = @now WHERE id = 'cmwv7qvod002yas53m059jbq6' AND latitude IS NULL; -- Raniganj
UPDATE bus_stops SET latitude = 23.603045, longitude = 87.119379, updated_at = @now WHERE id = 'cmwv7qvoe008m7lkwt5u9o0fd' AND latitude IS NULL; -- Raniganj More
UPDATE bus_stops SET latitude = 22.517172, longitude = 88.345564, updated_at = @now WHERE id = 'cmwv7qvof00cjlimvsvke624t' AND latitude IS NULL; -- Rasbehari
UPDATE bus_stops SET latitude = 23.187442, longitude = 88.040853, updated_at = @now WHERE id = 'cmwv7qvof00b4b135hvfavohi' AND latitude IS NULL; -- Rasulpur
UPDATE bus_stops SET latitude = 23.105784, longitude = 87.073125, updated_at = @now WHERE id = 'cmwv7qvoi00iztvsx5hlyov51' AND latitude IS NULL; -- Ratanpur
UPDATE bus_stops SET latitude = 26.76471, longitude = 88.336089, updated_at = @now WHERE id = 'cmwv7qvoh00hkykow4to5iqqy' AND latitude IS NULL; -- Rohini
UPDATE bus_stops SET latitude = 22.513245, longitude = 88.402565, updated_at = @now WHERE id = 'cmwv7qvoe007fse3phunda9ki' AND latitude IS NULL; -- Rubi
UPDATE bus_stops SET latitude = 23.814891, longitude = 86.886437, updated_at = @now WHERE id = 'cmwv7qvoe0079c2ar80l41mrp' AND latitude IS NULL; -- Rupnarayanpur
UPDATE bus_stops SET latitude = 22.177404, longitude = 87.594574, updated_at = @now WHERE id = 'cmwv7qvof00bvvbhfb7uwt9c0' AND latitude IS NULL; -- Sabang
UPDATE bus_stops SET latitude = 23.132529, longitude = 87.676011, updated_at = @now WHERE id = 'cmwv7qvog00eewbk6w2i2e6d3' AND latitude IS NULL; -- Sahaspur
UPDATE bus_stops SET latitude = 23.949688, longitude = 87.682935, updated_at = @now WHERE id = 'cmwv7qvoi00hv4ga7s1dwnkt1' AND latitude IS NULL; -- Sainthia
UPDATE bus_stops SET latitude = 23.770408, longitude = 88.101467, updated_at = @now WHERE id = 'cmwv7qvoe008idjkphqih1n9t' AND latitude IS NULL; -- Salar
UPDATE bus_stops SET latitude = 22.639649, longitude = 87.321372, updated_at = @now WHERE id = 'cmwv7qvoe009dx3eb3s78pn1u' AND latitude IS NULL; -- Salboni
UPDATE bus_stops SET latitude = 23.170675, longitude = 86.811812, updated_at = @now WHERE id = 'cmwv7qvoe007ojgbztv8uuu5l' AND latitude IS NULL; -- Saldiha
UPDATE bus_stops SET latitude = 23.521789, longitude = 86.935786, updated_at = @now WHERE id = 'cmwv7qvoc000zsi3mnp25i38o' AND latitude IS NULL; -- Saltora
UPDATE bus_stops SET latitude = 23.596624, longitude = 86.48331, updated_at = @now WHERE id = 'cmwv7qvoi00i4bqjhf0hfejhj' AND latitude IS NULL; -- Santaldih
UPDATE bus_stops SET latitude = 22.582213, longitude = 88.279811, updated_at = @now WHERE id = 'cmwv7qvoh00hay9y06o7o87u4' AND latitude IS NULL; -- Santaragachi
UPDATE bus_stops SET latitude = 22.496048, longitude = 88.38223, updated_at = @now WHERE id = 'cmwv7qvoi00i9a93b6lhd42we' AND latitude IS NULL; -- Santoshpur
UPDATE bus_stops SET latitude = 22.582213, longitude = 88.279811, updated_at = @now WHERE id = 'cmwv7qvod004i6gh1yb76drzw' AND latitude IS NULL; -- Santragachi
UPDATE bus_stops SET latitude = 23.526438, longitude = 86.856294, updated_at = @now WHERE id = 'cmwv7qvoc0010t6n2ra1y65dp' AND latitude IS NULL; -- Santuri
UPDATE bus_stops SET latitude = 23.648748, longitude = 86.816118, updated_at = @now WHERE id = 'cmwv7qvoi00i2nrr7q38kbhyu' AND latitude IS NULL; -- Sarbori
UPDATE bus_stops SET latitude = 23.648748, longitude = 86.816118, updated_at = @now WHERE id = 'cmwv7qvog00dv09qo6h1wazvl' AND latitude IS NULL; -- Sarbori More
UPDATE bus_stops SET latitude = 22.76249, longitude = 87.020946, updated_at = @now WHERE id = 'cmwv7qvoc0007da794i14m4fg' AND latitude IS NULL; -- Sarenga
UPDATE bus_stops SET latitude = 22.406735, longitude = 88.18172, updated_at = @now WHERE id = 'cmwv7qvod001z8t9x8o2iahvq' AND latitude IS NULL; -- Satgachhia
UPDATE bus_stops SET latitude = 22.54006, longitude = 88.395847, updated_at = @now WHERE id = 'cmwv7qvof00c9nfrp1ya7d1w4' AND latitude IS NULL; -- Science City
UPDATE bus_stops SET latitude = 22.580943, longitude = 88.429087, updated_at = @now WHERE id = 'cmwv7qvog00ev94gu4jfmr3j9' AND latitude IS NULL; -- Sector 5
UPDATE bus_stops SET latitude = 22.754995, longitude = 88.341667, updated_at = @now WHERE id = 'cmwv7qvod005z9bxyqdxfv5i2' AND latitude IS NULL; -- Serampore
UPDATE bus_stops SET latitude = 22.491457, longitude = 88.367812, updated_at = @now WHERE id = 'cmwv7qvog00fm6uipnkaavfno' AND latitude IS NULL; -- Shaktigarh
UPDATE bus_stops SET latitude = 22.566035, longitude = 88.514649, updated_at = @now WHERE id = 'cmwv7qvog00fjqlvf72aac9by' AND latitude IS NULL; -- Shapoorji
UPDATE bus_stops SET latitude = 22.828516, longitude = 88.380189, updated_at = @now WHERE id = 'cmwv7qvoe0097a43a71dufif7' AND latitude IS NULL; -- Shaymnagar
UPDATE bus_stops SET latitude = 23.656947, longitude = 87.49958, updated_at = @now WHERE id = 'cmwv7qvof00b9cpv62q3pimgv' AND latitude IS NULL; -- Shipur
UPDATE bus_stops SET latitude = 23.656947, longitude = 87.49958, updated_at = @now WHERE id = 'cmwv7qvod0049s7g24htfv7tc' AND latitude IS NULL; -- Shripur
UPDATE bus_stops SET latitude = 22.601335, longitude = 88.372497, updated_at = @now WHERE id = 'cmwv7qvod005u4x9mwtzi0z3f' AND latitude IS NULL; -- Shyambazar
UPDATE bus_stops SET latitude = 22.303431, longitude = 88.056397, updated_at = @now WHERE id = 'cmwv7qvof00aqgg5lqv7akfn7' AND latitude IS NULL; -- Shyampur
UPDATE bus_stops SET latitude = 22.616761, longitude = 86.81598, updated_at = @now WHERE id = 'cmwv7qvod002kgwcjwib7h7zd' AND latitude IS NULL; -- Silda
UPDATE bus_stops SET latitude = 26.705394, longitude = 88.43109, updated_at = @now WHERE id = 'cmwv7qvoe00a8d2oe60yt30v4' AND latitude IS NULL; -- Siliguri
UPDATE bus_stops SET latitude = 22.910879, longitude = 87.070727, updated_at = @now WHERE id = 'cmwv7qvod002cs00g8ligytf1' AND latitude IS NULL; -- Simlapal
UPDATE bus_stops SET latitude = 23.044011, longitude = 86.498266, updated_at = @now WHERE id = 'cmwv7qvof00d9bo6gbk1rxv1f' AND latitude IS NULL; -- Sindri
UPDATE bus_stops SET latitude = 22.813039, longitude = 88.228365, updated_at = @now WHERE id = 'cmwv7qvog00fn9vyr3y9r0vzy' AND latitude IS NULL; -- Singur
UPDATE bus_stops SET latitude = 22.625215, longitude = 88.38274, updated_at = @now WHERE id = 'cmwv7qvod003kwux26whiw22e' AND latitude IS NULL; -- Sinthi More
UPDATE bus_stops SET latitude = 23.89036, longitude = 87.531349, updated_at = @now WHERE id = 'cmwv7qvoe008gi9qh18vnq6vj' AND latitude IS NULL; -- Siuri
UPDATE bus_stops SET latitude = 22.697175, longitude = 88.380563, updated_at = @now WHERE id = 'cmwv7qvod005jwgdjl0l7azl4' AND latitude IS NULL; -- Sodepur
UPDATE bus_stops SET latitude = 23.303459, longitude = 87.413903, updated_at = @now WHERE id = 'cmwv7qvof00b5z2cdsl0q1xsl' AND latitude IS NULL; -- Sonamukhi
UPDATE bus_stops SET latitude = 22.551463, longitude = 87.767855, updated_at = @now WHERE id = 'cmwv7qvoe00af5loj6xg4u9ir' AND latitude IS NULL; -- Sonathali
UPDATE bus_stops SET latitude = 22.298028, longitude = 88.158769, updated_at = @now WHERE id = 'cmwv7qvoi00irkv7ifupoalsf' AND latitude IS NULL; -- Srirampur
UPDATE bus_stops SET latitude = 22.166864, longitude = 88.200506, updated_at = @now WHERE id = 'cmwv7qvod004xkxftwt2nhs7z' AND latitude IS NULL; -- Sultanpur
UPDATE bus_stops SET latitude = 22.121385, longitude = 88.109601, updated_at = @now WHERE id = 'cmwv7qvod001tx02o71p03r0h' AND latitude IS NULL; -- Sutahata
UPDATE bus_stops SET latitude = 23.01919, longitude = 87.099751, updated_at = @now WHERE id = 'cmwv7qvod0022ibba4n9vjgzd' AND latitude IS NULL; -- Taldangra
UPDATE bus_stops SET latitude = 22.274648, longitude = 87.920116, updated_at = @now WHERE id = 'cmwv7qvoc000fzplyy9yr19m4' AND latitude IS NULL; -- Tamluk
UPDATE bus_stops SET latitude = 22.880957, longitude = 88.014477, updated_at = @now WHERE id = 'cmwv7qvoc000p6nkkegfyxzkl' AND latitude IS NULL; -- Tarakeshwar
UPDATE bus_stops SET latitude = 24.127191, longitude = 87.752965, updated_at = @now WHERE id = 'cmwv7qvof00awm72d71yap2s3' AND latitude IS NULL; -- Tarapith
UPDATE bus_stops SET latitude = 22.801519, longitude = 86.202958, updated_at = @now WHERE id = 'cmwv7qvoe008aygf5jxes96dg' AND latitude IS NULL; -- Tata
UPDATE bus_stops SET latitude = 22.815386, longitude = 86.211674, updated_at = @now WHERE id = 'cmwv7qvoe006k8q9v5e1x40r2' AND latitude IS NULL; -- Tata Mango Bus Stand
UPDATE bus_stops SET latitude = 22.638336, longitude = 88.375905, updated_at = @now WHERE id = 'cmwv7qvof00c4xyrxu9259fyr' AND latitude IS NULL; -- Tobin Road
UPDATE bus_stops SET latitude = 22.494687, longitude = 88.345475, updated_at = @now WHERE id = 'cmwv7qvog00dz61um7ne5icpt' AND latitude IS NULL; -- Tollygunge Metro
UPDATE bus_stops SET latitude = 23.031787, longitude = 87.779986, updated_at = @now WHERE id = 'cmwv7qvog00ehj6u4z2fxlyek' AND latitude IS NULL; -- Uchalan
UPDATE bus_stops SET latitude = 22.472223, longitude = 88.093845, updated_at = @now WHERE id = 'cmwv7qvof00c57df2f1w35q3v' AND latitude IS NULL; -- Ulberia
UPDATE bus_stops SET latitude = 22.472223, longitude = 88.093845, updated_at = @now WHERE id = 'cmwv7qvod003hpk5qknxbytmz' AND latitude IS NULL; -- Uluberia
UPDATE bus_stops SET latitude = 22.524685, longitude = 88.396233, updated_at = @now WHERE id = 'cmwv7qvog00fg1f8ca2dwikry' AND latitude IS NULL; -- VIP bazar
COMMIT;
