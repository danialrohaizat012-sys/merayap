// Pustaka books. Each tip is [Malay source, English]; the English half feeds the i18n dictionary (BOOKS_EN).
// A book is { t, c, pages: [{ h, tips }] }. Fishing tips live here, grouped by topic, instead of as one short list.
const B = (t, tEn, c, pages) => ({ t, tEn, c, pages });
const P = (h, hEn, tips) => ({ h, hEn, tips });

const RAW = [
  B('Asas Memancing', 'Fishing Basics', '#2F6F8F', [
    P('Mula dari mana', 'Where to start', [
      ['Joran lama boleh ditukar dengan Pok Su Mat di Ikan Bakar Pok Su. Selesaikan misi beg dahulu.', 'Pok Su Mat at Ikan Bakar Pok Su gives you the old rod. Finish the bag mission first.'],
      ['Joran lama dan umpan cacing sudah cukup untuk tali air dan paya. Cacing percuma dan tak habis.', 'The old rod and worm bait are enough for the tali air and the paya. Worms are free and never run out.'],
      ['Ketik butang Pancing bila kau berdiri dekat air yang boleh dipancing.', 'Tap the Fish button when you stand near water you can fish in.'],
    ]),
    P('Cara menarik ikan', 'How to reel a fish in', [
      ['Bila pelampung bergerak, tunggu sekejap sebelum tarik. Tarik terlalu awal, ikan terlepas.', 'When the float moves, wait a moment before pulling. Pull too early and the fish gets away.'],
      ['Jangan biar tali terlalu tegang. Kendurkan bila tali bertukar merah, kemudian tarik semula.', 'Do not let the line get too tight. Ease off when the line turns red, then pull again.'],
      ['Ikan besar melawan lebih kuat. Joran yang lebih baik membuat tali lebih tahan.', 'Big fish fight harder. A better rod makes the line last longer.'],
    ]),
    P('Buku Ikan', 'The Fish Book', [
      ['Setiap ikan baru yang kau tangkap masuk ke Buku Ikan. Ikan yang belum ditangkap kelihatan sebagai bayang.', 'Every new fish you catch goes into the Fish Book. Fish you have not caught show as a silhouette.'],
      ['Buka butiran ikan untuk lihat tempat, waktu, musim dan umpan kegemarannya.', 'Open a fish to see its place, time, season and favourite bait.'],
      ['Ikan boleh dijual atau dibakar. Pitis tiada nilai tunai dan hanya untuk permainan.', 'Fish can be sold or grilled. Pitis has no cash value and is only for the game.'],
    ]),
  ]),
  B('Tali Air dan Paya', 'Tali Air and the Paya', '#3F8F5A', [
    P('Tali Air', 'Tali Air', [
      ['Air cetek, dasar nampak. Puyu dan sepat siam sentiasa ada, jadi sesuai untuk belajar.', 'The water is shallow and you can see the bottom. Puyu and sepat siam are always around, so it is good for learning.'],
      ['Sepat siam suka dedak. Cacing sudah cukup untuk puyu.', 'Sepat siam like dedak. Worms are enough for puyu.'],
      ['Seluang berkawan dekat permukaan siang hari. Betok boleh memanjat tebing. Tilapia makan apa sahaja.', 'Seluang school near the surface by day. Betok can climb banks. Tilapia eat almost anything.'],
      ['Cari pelaga waktu pagi. Ia kecil dan cantik, tetapi jarang.', 'Look for pelaga in the morning. It is small and pretty, but rare.'],
    ]),
    P('Paya Kampung', 'Paya Kampung', [
      ['Paya ada di Paya Kampung. Air tenang berlumpur dan penuh rumpai.', 'The paya is at Paya Kampung. The water is calm, muddy and full of reeds.'],
      ['Haruan paling aktif waktu subuh dan petang. Gunakan anak ikan sebagai umpan.', 'Haruan are most active at dawn and in the late afternoon. Use anak ikan as bait.'],
      ['Keli dan sembilang keluar dari petang hingga pagi. Umpan udang menarik mereka.', 'Keli and sembilang come out from evening to morning. Udang bait attracts them.'],
      ['Belut bersembunyi dalam lumpur dan hanya keluar waktu malam. Ia jarang, jadi bersabar.', 'Belut hide in the mud and only come out at night. They are rare, so be patient.'],
      ['Udang galah keluar waktu malam. Cacing dan dedak menarik mereka.', 'Udang galah come out at night. Worms and dedak attract them.'],
      ['Kalui besar dan suka dedak. Siluk (arowana) sangat jarang, dilindungi dan dilepaskan semula.', 'Kalui are big and like dedak. Siluk (arowana) is very rare, protected and released back.'],
    ]),
  ]),
  B('Sungai Kelantan dan Tengkujuh', 'Sungai Kelantan and Tengkujuh', '#2B5E7E', [
    P('Memancing di sungai', 'Fishing in the river', [
      ['Sungai Kelantan perlukan Joran Sungai. Tebing curam, air keruh dan ikan lebih besar.', 'The Sungai Kelantan needs a Joran Sungai. The banks are steep, the water is muddy and the fish are bigger.'],
      ['Lampam dan patin ada sepanjang tahun. Lampam suka dedak, patin suka umpan udang.', 'Lampam and patin are there all year. Lampam like dedak, patin like udang bait.'],
      ['Jelawat bersisik emas naik bila air bertambah. Cuba dedak waktu Tengkujuh.', 'Golden-scaled jelawat come up when the water rises. Try dedak in Tengkujuh.'],
    ]),
    P('Musim Tengkujuh', 'The Tengkujuh season', [
      ['Tengkujuh ialah musim hujan dari November hingga Mac. Sungai dan paya penuh, laut bergelora.', 'Tengkujuh is the rainy season from November to March. Rivers and the paya are full and the sea is rough.'],
      ['Baung, lais dan sembilang lebih banyak waktu Tengkujuh. Lais keluar waktu malam.', 'Baung, lais and sembilang are more common in Tengkujuh. Lais come out at night.'],
      ['Kelah suka air jernih. Cari kelah dalam musim kering dengan umpan dedak.', 'Kelah like clear water. Look for kelah in the dry season with dedak bait.'],
    ]),
    P('Pemangsa dan raja sungai', 'Predators and kings of the river', [
      ['Sebarau menyambar anak ikan waktu subuh dan petang.', 'Sebarau strike anak ikan at dawn and in the late afternoon.'],
      ['Toman ialah raja sungai yang garang. Gunakan anak ikan dan sabar.', 'Toman are the fierce kings of the river. Use anak ikan and be patient.'],
      ['Tapah hanya naik waktu malam. Bawa joran yang kuat.', 'Tapah only come up at night. Bring a strong rod.'],
    ]),
  ]),
  B('Pantai dan Laut Dalam', 'The Beach and the Deep Sea', '#1F5E88', [
    P('Pantai', 'The beach', [
      ['Pantai perlukan Joran Laut. Ombak kuat dan air dalam.', 'The beach needs a Joran Laut. The waves are strong and the water is deep.'],
      ['Kembung dan bawal lebih banyak waktu musim kering. Bawal paling aktif pagi hingga tengah hari.', 'Kembung and bawal are more common in the dry season. Bawal are most active from morning to midday.'],
      ['Waktu malam udang harimau dan sotong katak keluar. Cahaya malam menarik sotong.', 'At night udang harimau and sotong katak come out. Night light draws the sotong.'],
      ['Ketam bakau suka sotong dan udang. Jangan biar ia menyepit tali.', 'Ketam bakau like sotong and udang. Do not let them pinch the line.'],
      ['Selayang dan cencaru berkawan dekat pantai. Parang bergigi taring, gunakan anak ikan.', 'Selayang and cencaru school near the shore. Parang have fangs, use anak ikan.'],
      ['Gelama berbunyi di dasar berlumpur waktu malam. Sebelah berpura di pasir. Hati-hati dengan sengat ikan duri dan jangan makan buntal.', 'Gelama drum on muddy bottoms at night. Sebelah hide in the sand. Watch the stings of ikan duri and never eat buntal.'],
      ['Ketam renjong biru suka sotong dan udang. Kerisi merah jambu mencari makan di pasir.', 'Blue ketam renjong like sotong and udang. Pink kerisi feed on the sand.'],
    ]),
    P('Laut Dalam', 'The deep sea', [
      ['Laut Dalam perlukan Joran Dalam dan bot nelayan. Tambang bot ialah 100 Pitis.', 'The deep sea needs a Joran Dalam and a fishing boat. The boat fare is 100 Pitis.'],
      ['Kerapu hidup dekat karang dan suka sotong umpan. Cuba waktu pagi.', 'Kerapu live near the reef and like sotong bait. Try in the morning.'],
      ['Jenahak merah menyala dan suka sotong atau udang.', 'Jenahak are bright red and like sotong or udang.'],
      ['Ikan merah suka sotong atau udang. Udang karang keluar waktu malam dari celah karang.', 'Ikan merah like sotong or udang. Udang karang come out of the reef gaps at night.'],
      ['Tenggiri dan todak jarang sekali. Gunakan anak ikan atau sotong dan bawa banyak umpan.', 'Tenggiri and todak are very rare. Use anak ikan or sotong and bring plenty of bait.'],
      ['Tuna sirip kuning dan layar di laut terbuka. Layar paling aktif pagi di musim kering. Yu karang keluar waktu malam.', 'Yellowfin tuna and layar live in the open sea. Layar are most active in the dry-season morning. Yu karang come out at night.'],
    ]),
  ]),
  B('Waktu dan Musim', 'Time and Season', '#6B4A9A', [
    P('Waktu dalam sehari', 'Time of day', [
      ['Ikan berbeza ikut waktu: subuh, pagi, tengah hari, petang dan malam. Jam dalam permainan ikut waktu Malaysia sebenar.', 'Fish differ by time: dawn, morning, midday, late afternoon and night. The in-game clock follows real Malaysia time.'],
      ['Pemangsa seperti haruan dan sebarau aktif waktu subuh dan petang.', 'Predators like haruan and sebarau are active at dawn and in the late afternoon.'],
      ['Ikan berkumis, belut, udang dan sotong banyak keluar waktu malam.', 'Whiskered fish, belut, prawns and sotong mostly come out at night.'],
    ]),
    P('Dua musim', 'Two seasons', [
      ['Kelantan ada dua musim: Tengkujuh (November hingga Mac) dan musim kering (April hingga Oktober).', 'Kelantan has two seasons: Tengkujuh (November to March) and the dry season (April to October).'],
      ['Ikan di luar waktu atau musimnya masih boleh tertangkap, tetapi sangat jarang. Jadi buku ikan sentiasa boleh dilengkapkan.', 'A fish outside its time or season can still be caught, but very rarely. So the Fish Book can always be completed.'],
      ['Buku Ikan menunjukkan waktu dan musim setiap ikan. Gunakannya untuk merancang.', 'The Fish Book shows each fish time and season. Use it to plan.'],
    ]),
  ]),
  B('Umpan dan Joran', 'Bait and Rods', '#B5651D', [
    P('Joran', 'Rods', [
      ['Ada empat joran: Lama (percuma), Sungai, Laut dan Dalam. Setiap satu membuka air baru.', 'There are four rods: Lama (free), Sungai, Laut and Dalam. Each one opens new water.'],
      ['Joran yang lebih baik membuat tali lebih tahan. Ikan besar lebih mudah ditarik.', 'A better rod makes the line last longer. Big fish are easier to reel in.'],
      ['Beli joran di Kedai Pancing Pak Leh. Ia dekat Paya Kampung.', 'Buy rods at Kedai Pancing Pak Leh. It is near Paya Kampung.'],
    ]),
    P('Umpan', 'Bait', [
      ['Cacing percuma dan tak habis. Sesuai untuk ikan kecil dan udang air tawar.', 'Worms are free and never run out. Good for small fish and freshwater prawns.'],
      ['Dedak untuk sepat, lampam, kelah, bawal dan udang.', 'Dedak is for sepat, lampam, kelah, bawal and prawns.'],
      ['Udang untuk ikan dasar, ketam dan ikan laut kecil.', 'Udang is for bottom fish, crabs and small sea fish.'],
      ['Anak ikan untuk pemangsa besar dan ikan jarang.', 'Anak ikan is for big predators and rare fish.'],
      ['Sotong umpan untuk pemangsa laut, kerapu dan jenahak.', 'Sotong bait is for sea predators, kerapu and jenahak.'],
      ['Umpan yang betul menarik ikan yang kau mahu. Umpan yang salah masih boleh dapat ikan, tetapi kurang.', 'The right bait attracts the fish you want. The wrong bait can still catch fish, but fewer.'],
    ]),
  ]),
  B('Tangkap Umpan Sendiri', 'Catch Your Own Bait', '#5A7A2E', [
    P('Jala', 'The Jala (cast net)', [
      ['Beli Jala di Kedai Pancing Pak Leh. Ketik bila penanda dalam kawasan hijau untuk tebar.', 'Buy the Jala at Kedai Pancing Pak Leh. Tap when the marker is in the green area to cast.'],
      ['Tengah-tengah kawasan hijau dapat paling banyak. Tersasar boleh dapat kosong.', 'The middle of the green area gives the most. A miss can come up empty.'],
      ['Jala di sungai dapat anak ikan dan udang. Di pantai dapat udang, sotong dan anak ikan.', 'A Jala in the river brings anak ikan and udang. At the beach it brings udang, sotong and anak ikan.'],
    ]),
    P('Bubu', 'The Bubu (trap)', [
      ['Letak bubu di tepi air dan tinggalkan. Datang semula bila sudah siap.', 'Place the bubu at the water edge and leave it. Come back when it is ready.'],
      ['Bubu mengambil masa. Pasang sebelum pergi merayap dan kutip bila pulang.', 'A bubu takes time. Set it before you go exploring and collect when you return.'],
      ['Umpan sendiri lebih murah daripada membeli. Simpan stok untuk joran yang lebih jauh.', 'Your own bait is cheaper than buying. Keep stock for rods that go further.'],
    ]),
  ]),
  B('Rahsia Ikan Jarang', 'Secrets of Rare Fish', '#9A2E3A', [
    P('Cara cari ikan jarang', 'How to find rare fish', [
      ['Ikan jarang berat dan melawan kuat. Bawa joran terbaik dan umpan yang mereka suka.', 'Rare fish are heavy and fight hard. Bring your best rod and the bait they like.'],
      ['Padankan tempat, waktu, musim dan umpan. Buku Ikan menunjukkan semuanya.', 'Match place, time, season and bait. The Fish Book shows all of it.'],
      ['Belut hanya malam. Tapah hanya malam di sungai. Kelah dalam musim kering.', 'Belut only at night. Tapah only at night in the river. Kelah in the dry season.'],
      ['Tenggiri dan todak di pantai dan laut dalam. Mereka paling mahal dan paling sukar.', 'Tenggiri and todak at the beach and deep sea. They are the most valuable and the hardest.'],
      ['Jangan putus asa. Setiap kali melontar ada peluang walaupun kecil.', 'Do not give up. Every cast has a chance, even a small one.'],
    ]),
  ]),
  B('Buah-buahan Pasar Siti Khadijah', 'Fruit of Pasar Siti Khadijah', '#C9582B', [
    P('Di pasar', 'At the market', [
      ['Gerai buah di pasar paling segar waktu pagi.', 'Fruit stalls at the market are freshest in the morning.'],
      ['Pilih buah yang berat dan wangi. Buah yang lembut sangat cepat rosak.', 'Pick fruit that is heavy and fragrant. Soft fruit spoils very quickly.'],
      ['Setiap musim ada buah yang berbeza. Nanti akan ada buah bermusim di pasar.', 'Each season has different fruit. Seasonal fruit will come to the market later.'],
    ]),
  ]),
  B('Tip Merayap untuk Orang Baru', 'Merayap Tips for Newcomers', '#5B3A7E', [
    P('Mula merayap', 'Getting started', [
      ['Cop hanya diberi bila kau selesaikan aktiviti di tempat itu.', 'A Cop is only given when you finish the activity at that place.'],
      ['Pitis tiada nilai tunai. Gunakan untuk beli barang dan kereta dalam permainan.', 'Pitis has no cash value. Use it to buy items and cars in the game.'],
      ['Kalau tersangkut, tekan menu dan pilih tempat untuk terus ke sana.', 'If you get stuck, press the menu and choose a place to go there.'],
    ]),
  ]),
];

export const BOOKS = RAW.map(b => ({ t: b.t, c: b.c, pages: b.pages.map(p => ({ h: p.h, tips: p.tips.map(x => x[0]) })) }));
export const BOOKS_EN = {};
for (const b of RAW) { BOOKS_EN[b.t] = b.tEn; for (const p of b.pages) { BOOKS_EN[p.h] = p.hEn; for (const [bm, en] of p.tips) BOOKS_EN[bm] = en; } }
