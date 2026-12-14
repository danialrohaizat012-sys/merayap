> **Nota 14 Dis 2026:** model bayar-untuk-muncul dalam dokumen ini sudah ditukar. Vendor terpilih masuk percuma, papan iklan tidak disewakan (khas untuk Meney Gaming dan BinaLab), dan harga di bawah tidak lagi dilaksanakan. Lihat `CLAUDE.md`.

# MerayapKB · Kertas Strategi (Draf 4)

**Oleh:** BinaLab
**Untuk:** kront & Reka
**Tarikh:** 2 Disember 2026

**Baharu dalam Draf 4:** Kad Edisi Merayap (Connect Card fizikal) dengan app imbas vendor, dan cadangan USP tambahan.

**Dalam Draf 3:** senarai minigame vendor (termasuk Hana Is Cleaning), tempat ikonik dan tapak "Dalam Pembinaan", domain merayap.my, kenderaan dengan lesen dan polis trafik, multiplayer berperingkat, dan visual 3D.

Dokumen ni kumpulkan semua perbincangan setakat ini: kajian Geng Pekan, konsep MerayapKB, program vendor, monetisasi, teknologi dan pelan kerja.

Penanda status dalam dokumen:

- ✅ **Diputuskan**: idea pemilik projek yang dah dipersetujui
- 💡 **Cadangan**: belum diputuskan
- ❓ **Perlu disemak**: fakta yang belum disahkan

---

## 0. Ringkasan satu muka

**Apa dia MerayapKB:** Game browser di mana pemain merayap Kota Bharu sebenar. Setiap kedai vendor dalam game ialah kedai betul, diletakkan dalam daerah yang betul, dan ada butang **See Shop** ke kedai mereka.

**Kenapa sekarang:** Geng Pekan buktikan tiga perkara:

- Orang Malaysia mahu game yang rasa tempatan.
- Bisnes sanggup bayar untuk muncul dalam game.
- Seorang developer dengan bantuan AI boleh bina game skala ni dengan sangat laju.

**Pembeza kita:** Dalam Geng Pekan, iklan cuma papan dalam pekan rekaan. Dalam MerayapKB, **vendor ialah sebahagian dari peta sebenar**.

**Visi:** Francais **Merayap Malaysia**. Bermula di KB, kemudian ke ibu negeri lain (KT, Kuantan, Seremban, KL dan seterusnya), dengan satu akaun yang dibawa merentas bandar.

**Model duit:** Pendapatan utama dari **vendor dan penaja**. Harga ditetapkan ikut jenis bisnes. Pemain **tidak** dibebankan.

**Prinsip nombor satu:** Buat benda yang buat pemain **datang**, bukan buat mereka rasa kena jual.

---

## 1. Kenapa kami kaji Geng Pekan

Geng Pekan ialah game sim pekan Pantai Timur dalam browser (https://gengpekan.appcademy.app/), dibangunkan oleh Zufar Marwah (Appcademy). Data di bawah dari semakan pada 1 Dis 2026 (v0.6.335).

| Apa yang terbukti | Bukti |
|---|---|
| Orang mahu game tempatan | 211,000 pemain dan ~26,000 main sehari, dalam masa kurang sebulan. Percuma, terus dari browser. |
| Bisnes bayar untuk muncul dalam game | Semua 16 papan iklan dalam peta penuh (RM 5.90 – RM 15.90 / 5 hari, sebulan dari RM 18.90). Pasar Geng: 44 kedai bayar Pas Peniaga RM 15.80 sekali, tanpa komisen. |
| Pemain bayar untuk projek bersama | 1,087 penyokong untuk projek "Bandar SURI Fasa 2" (71.7% siap). Setiap RM 1 dapat 400 Dinar. Plat Khas dijual RM 2 – RM 8. |
| Pembangunan dengan AI sangat laju | 445 kemas kini dalam 21 hari (10 – 35 sehari). Komen kod dan changelog menunjukkan corak kerja dengan AI. Ini anggaran berdasarkan corak, belum disahkan. |

### Apa yang kita ambil dan apa yang kita elak

| Ambil | Elak / buat lebih baik |
|---|---|
| Main terus dari browser, percuma, tanpa daftar | Menu padat dan terlalu banyak mod serentak |
| Identiti tempatan yang kuat | Masalah prestasi di telefon murah |
| Kemas kini kerap, komuniti WhatsApp | Iklan yang tak berkait dengan tempat sebenar |
| Tabung bersama untuk buka kawasan baru | Tiada data untuk vendor |

MerayapKB ialah game **asli**: peta, watak, cerita dan rupa sendiri. Kita cuma belajar dari genre dan model bisnes Geng Pekan. Kita tak salin nama, watak atau aset dia.

---

## 2. Konsep game

### 2.1 Watak: 2 pilihan semasa log masuk pertama ✅

| | Perantau balik bercuti | Pelancong dari luar |
|---|---|---|
| Tempat tinggal | Rumah keluarga (mak, ayah, nenek sebagai NPC) | Hotel atau homestay, yang jadi slot vendor |
| Loghat | Faham. Dialog NPC dalam Bahasa Melayu biasa (keputusan 5 Dis 2026); loghat hanya sebagai perisa kecil jika perlu. | "Kamus loghat": lucu dan mendidik |
| Misi awal | Nostalgia: kawan lama, kedai zaman kecil, kenduri | Senarai wajib: pasar, nasi kerabu, pantai |
| Ke negeri lain | "Balik ke tempat kerja" | "Sambung pengembaraan" |

💡 Kedua-dua cerita berbeza di **permulaan** saja (lebih kurang 15 – 30 minit pertama). Lepas tu kedua-duanya masuk ke peta dan matlamat yang sama, supaya kita tak perlu bina dua game. Pilihan ni juga beri data nisbah pemain tempatan berbanding pelancong.

### 2.2 Ketibaan rawak: 3 cara ✅

| Cara | Tempat turun |
|---|---|
| ECRL | Stesen Tunjong |
| Bas | Terminal Bas Lembah Sireh |
| Kapal terbang | Lapangan Terbang Sultan Ismail Petra, Pengkalan Chepa |

❓ Nama dan lokasi ketiga-tiga tempat perlu disahkan.

💡 Lepas pemain kenal bandar, dua cara ketibaan yang lain dibuka sebagai misi.

### 2.3 Peta ✅

- Seluruh **Kelantan nampak sebagai siluet**, tapi belum diterokai. **Kota Bharu** dibuka dulu.
- **Pemain mesti discover semua jajahan dalam negeri pertama** sebelum boleh ke negeri lain.
- **Vendor diletakkan dalam daerah yang betul** (lihat Bahagian 4).

💡 Cadangan untuk peraturan "discover":

- **"Discover" bermaksud sampai dan buat satu aktiviti utama**, bukan siapkan semua misi.
- Jajahan selain ibu negeri cukup sebagai kawasan kecil: 1 – 2 mercu tanda, satu aktiviti khas, dan 1 – 2 vendor.
- Untuk negeri besar (Pahang, Sarawak), pertimbangkan sasaran ikut peratus, contohnya 70% daerah.
- Setiap jajahan baru dikeluarkan sebagai satu kemas kini. Setiap satu jadi berita, peluang vendor baru, dan sebab pemain kembali.

### 2.4 Francais Merayap Malaysia & akaun merentas bandar ✅

- Bandar seterusnya: Merayap KT, Merayap Kuantan, Merayap Seremban, Merayap KL, dan seterusnya, bermula dari ibu negeri.
- **Satu akaun.** Progres dari KB dibawa ke bandar seterusnya.
- **Perjalanan antara negeri guna pengangkutan sebenar.** Ini ruang untuk kerjasama dengan KTM, lapangan terbang, dan syarikat bas swasta seperti Sani Express.

💡 Cadangan tambahan:

- Pemain baru boleh mula di mana-mana negeri yang dah dibuka. Negeri itu jadi "rumah" mereka.
- Satu matawang untuk semua bandar.
- Koleksi merentas bandar, contohnya cop pasport digital.

💡 Strategi kerjasama pengangkutan:

- Syarikat bas swasta paling realistik untuk didekati awal.
- KTM, ECRL dan lapangan terbang selepas ada data.
- Jangan guna nama atau logo syarikat tanpa izin.

❓ Semak nama "Merayap" atau "Merayap Malaysia" di MyIPO, dan pastikan domain serta akaun sosial masih tersedia.

---

## 3. Prinsip reka bentuk: tak rasa menjual ✅

1. **Vendor jadi tempat, bukan iklan.** Pemain singgah sebab cerita atau aktiviti, bukan sebab pop-up.
2. **Pemain pilih sendiri.** See Shop cuma butang. Tiada iklan paksa, iklan yang tak boleh dilangkau, atau notifikasi jualan.
3. **Ganjaran untuk pemain dulu.** Baucar sebenar terasa macam hadiah.
4. **Seronok tanpa beli apa-apa.**
5. **Hadkan bilangan vendor**, contohnya satu kategori dalam satu kawasan. Bandar mesti terasa hidup.
6. **Ukur rasa menyampah.** Kalau pemain keluar sejurus masuk kawasan vendor, ubah kawasan tu.

**Ujian utama:** Kalau semua vendor dibuang, adakah game ni masih seronok?

### Ekonomi dalam game: bajet yang berputar ✅

- Pemain dibekalkan **bajet awal** (matawang dalam game).
- **Belanja di vendor** dengan kos kecil.
- **Menang minigame dapat lebih banyak** dari yang dibelanja, atau dapat baucar sebenar.
- **Duit habis? Kerja sambilan**, contohnya hantar makanan atau jadi pemandu pelancong. Ini sebahagian keseronokan.
- Pilihan: tenaga atau penat yang lembut, pulih dengan tidur di rumah atau homestay.
- ❌ **Tiada energy berbayar.** Kalau melawat vendor terasa rugi, pemain akan elak vendor, vendor hilang nilai, dan model bisnes kita runtuh.

---

## 4. Vendor

### 4.1 Lokasi: bentuk sebenar, kedudukan anggaran ✅

- Koordinat sebenar setiap vendor disimpan dalam Supabase, dan disahkan dengan vendor sendiri.
- Jalan dan bangunan diambil dari **OpenStreetMap**, dengan kredit wajib. Jangan guna data Google Maps untuk bina peta.
- 💡 **Bentuk sebenar, kedudukan anggaran.** Bentuk negeri Kelantan dan sempadan 10 jajahan ikut peta sebenar. Bandar Kota Bharu dimampatkan, jadi kedudukan kedai dalam game adalah anggaran: pasti dalam daerah yang betul, tidak tepat ke meter. Kami tidak mendakwa kedudukan dalam game sama dengan peta sebenar.
- 💡 Butang **"Arah ke Kedai"** buka Google Maps atau Waze ke alamat kedai sebenar yang disahkan, bukan ke kedudukan dalam game.

### 4.2 Apa vendor dapat

- Kedai dalam game, dalam daerah yang betul.
- Minigame bertema bisnes mereka.
- Butang **See Shop**, ke halaman **Connect Card** atau **Bina Menu** (produk BinaLab). Vendor guna versi percuma dulu, dan naik taraf kemudian. ✅
- **Percuma 60 hari** sebagai pilot. ✅

💡 Kelebihan guna Connect Card dan Bina Menu:

- Tak perlu bina website khas untuk setiap vendor. Onboarding jadi beberapa minit.
- Produk BinaLab dapat pendedahan.
- Ada laluan naik taraf, iaitu pendapatan tambahan dari vendor yang sama.

❓ Bolehkah Connect Card dan Bina Menu jejak klik dari game? Contohnya dengan parameter `?dari=merayapkb`.

### 4.3 Calon vendor & minigame ✅

Ini calon vendor sahaja. Kerjasama belum disahkan, kecuali Meney Gaming.

| Vendor | Jenis | Minigame (konsep) | Cara jejak |
|---|---|---|---|
| Mos Kart | Litar go-kart | Lumba kart lawan robot. Litar ikut bentuk sebenar, item tempatan (kerepok lekor, sambal, wau). | Tempahan sesi |
| Nasken Coffee | Kafe | Barista sibuk: ambil pesanan, bancuh, hidang | Baucar di kaunter |
| KST Ikan Bakar | Kedai makan | Panggang Kilat: terbalikkan ikan tepat pada masa, hidang sebelum hangus | Baucar di kaunter |
| Fix Mobile | Repair telefon | Puzzle repair: skru, skrin, bateri | Tempahan / kod |
| Meney Gaming | Kedai game | Arena Meney FPS (minigame tembak-menembak) | Kod promo |
| Nasrom | Dealer kereta | Pandu Uji KB, dan bilik pameran tempat beli kereta dengan Pitis (Fasa 2) | Pandu uji hadir |
| Min House Camp | Kem / rekreasi | Paintball sasaran (pandangan atas, mesra keluarga) | Tempahan |
| Hana Is Cleaning | Servis cucian | Cuci Karpet Kilat: pergi ke rumah pelanggan, vakum, buang kotoran, sental, bilas. Acara "Kalut Raya" sebelum Hari Raya. | Tempahan servis |

💡 **Enam enjin minigame** dikongsi oleh semua vendor:
1. Masak & servis
2. Repair
3. Lumba & pandu
4. Sasaran
5. Sukan musiman (Stadium)
6. Servis ke rumah: Hana Is Cleaning, dan kemudian aircond, paip, kawalan serangga

Vendor baru masuk dengan reskin, bukan game baru.

💡 Satu minigame dulu untuk prototaip. Pilihan terbaik: KST Ikan Bakar atau Hana Is Cleaning, sebab kedua-duanya berasaskan baucar atau tempahan.

### 4.4 Tempat ikonik & "Dalam Pembinaan" ✅

- **Tempat ikonik dan bangunan awam, bukan vendor**, contohnya Masjid Muhammadi, Pasar Besar Siti Khadijah, Istana Jahar, Kampung Kraftangan, Jambatan Sultan Yahya Petra, Pantai Cahaya Bulan, Wakaf Che Yeh dan Stadium. ❓ Semua lokasi dan nama perlu disemak.
  - Peranan: cop Pasport, kisah sejarah ringkas, tempat bergambar, acara bermusim. **Bukan tempat jualan.**
  - Rumah ibadat dihormati: info dan cop sahaja, tiada minigame yang tak sesuai.
  - Logo dan lambang kerajaan perlukan izin.
- **Tanda "Dalam Pembinaan"** untuk tempat dan vendor yang belum siap: perancah, papan tanda, dan butang **"Beritahu saya bila dibuka"**.
  - Bilangan tekanan butang ni jadi data permintaan, untuk pilih apa yang dibina dulu dan untuk ditunjuk kepada vendor.

---|---|---|---|
| Kedai kereta | Nasrom | Pandu uji atau cabaran parkir di jalan KB | Pandu uji hadir |
| Kedai makan | Nasken | Siapkan pesanan waktu sibuk | Baucar di kaunter |
| Litar go-kart | Mos Kart | Lumba kart, ranking mingguan | Tempahan sesi |
| Kedai game | Meney Gaming | Arena Meney FPS (minigame tembak-menembak) | Kod promo |

💡 **Templat minigame.** Bina 4 – 5 templat (masak, lumba, pandu, kuiz, repair) dan reskin ikut vendor. Jangan bina game baru untuk setiap vendor.

💡 **Mula dengan Meney Gaming** sebagai vendor pertama dan demo hidup.

---

## 4B. Ciri Fasa 2 – 3 ✅

### Kenderaan, lesen & polis trafik (Fasa 2)
- **Beli kenderaan dengan Pitis** (bukan duit sebenar) di bilik pameran dealer rakan, contohnya Nasrom.
- **Ubah suai** di bengkel atau kedai aksesori rakan: warna, rim, pelekat, plat.
- **Ujian lesen** wajib sebelum memandu di jalan: lampu isyarat, bukit, parkir selari.
- **Polis trafik** di sekatan jalan. Mereka hanya tahan pemain yang **tiada lesen, langgar lampu merah atau terlalu laju**.
  - Kesalahan pertama: **amaran**. Selepas tu: saman kecil dalam Pitis.
  - Boleh dielak dengan memandu betul. Jadikan ia cabaran, bukan perangkap.
- Guna "Polis Trafik" dan "Ujian Lesen" yang **generik**. Tiada logo PDRM atau JPJ tanpa kerjasama rasmi.
- Pembeza dari Geng Pekan (yang pun ada ujian lesen dan memandu): **kereta dari dealer sebenar, jalan sebenar KB, dan modifikasi dari kedai rakan**.

### Kad Edisi Merayap · Connect Card fizikal (Fasa 2) ✅
- **Kad fizikal dengan cip**, edisi khas Connect Card (produk BinaLab). Dibeli dalam game dengan duit sebenar, sebagai **barang fizikal** melalui gateway sendiri, jadi tiada komisen app store.
- **Vendor dapat app imbas** (Merayap Connect). Staf ketuk atau imbas kad di kaunter, dan pemain dapat **Cop Emas**.
- **Pilihan, bukan kewajipan:**
  - Tanpa kad: imbas QR percuma di kaunter untuk dapat cop biasa.
  - Dengan kad: dapat Cop Emas, kosmetik (contohnya bingkai Pasport hologram) dan kemegahan.
  - Cerita dan ganjaran utama **sama untuk semua pemain**.
- **Edisi dan kelangkaan untuk dikumpul:**

  | Edisi | Kelangkaan | Cara dapat |
  |---|---|---|
  | Perintis | Holo, bernombor (contoh: 1000 unit) | Beli |
  | Wau Hologram | Super rare, bermusim | Beli |
  | Emas Senja | Legenda (contoh: 100 unit) | **Dibuka dengan pencapaian**, contohnya 30 cop |
  | Siri Jajahan | 1 kad untuk setiap jajahan | Beli |

- **Ambil kad di kedai rakan.** Pemain beli dalam game, kemudian ambil kad di kedai vendor. Lawatan fizikal pertama berlaku masa ambil kad, tanpa kos penghantaran. Untuk pelancong, kad juga boleh dijual di hotel, stesen atau lapangan terbang.
- **Perlu dijaga:**
  - Imbasan mesti siap dalam beberapa saat.
  - Kad terikat pada akaun, jadi boleh diganti kalau hilang.
  - Vendor hanya nampak rekod lawatan (PDPA).
  - Cetak kuantiti kecil dulu (100 – 300 kad).
  - ❓ Harga dan kos cetak kad (dengan atau tanpa NFC) belum ditetapkan.

### USP tambahan berbanding Geng Pekan 💡
- **Jejak Sebenar:** laluan di KB yang sebenar, contohnya "Jejak Warisan" dan "Jejak Makan Pagi". Pemain pergi ke tempat sebenar untuk kumpul cop.
- **Perancang Trip KB:** tempat yang pemain suka dalam game jadi senarai lawatan sebenar, dengan arah, kedai dan homestay.
- **Budaya Kelantan sebagai permainan:** wau, dikir barat, gasing, batik dan songket. Dibuat dengan hormat, dengan rujukan pengamal.
- **Kebanggaan tempat:** ranking jajahan lawan jajahan, kemudian negeri lawan negeri. Pilihan "kampung aku" untuk perantau.
- **Loghat:** dialog NPC kini Bahasa Melayu biasa supaya pemain luar faham; kamus loghat boleh jadi ciri pilihan kemudian.
- **Tabung Komuniti bertaja:** bila pemain capai sasaran bersama, penaja menderma duit sebenar kepada komuniti setempat.
- ⚠️ **Pitis tak boleh ditukar kepada duit atau baucar secara terus.** Baucar kekal sebagai ganjaran pencapaian sahaja.

### Multiplayer berperingkat
| Fasa | Apa |
|---|---|
| 1 | Sosial tak serentak: ranking, kad kongsi, lumba lawan rekod kawan |
| 2 | **Bilik kawasan**: 30 – 50 pemain sekawasan saling nampak. Emote dan ayat siap, **tiada sembang bebas** (selamat untuk semua umur). |
| 3 | Aktiviti bersama: lumba kart online, acara Stadium serentak, Trip Geng |

Multiplayer penuh macam Roblox **bukan ciri pelancaran**. Ia datang selepas pemain dan pendapatan stabil. Cabaran utamanya ialah keselamatan pemain, kos pelayan dan lag di telefon.

---

## 5. Monetisasi

### 5.1 Harga ikut jenis bisnes ✅

Bisnes yang senang dijejak bayar ikut jualan. Yang susah dijejak bayar bulanan.

| Jenis bisnes | Senang jejak? | Model |
|---|---|---|
| Go-kart, homestay, aktiviti | Ya (tempahan) | Komisen setiap tempahan |
| Kedai online | Ya (kod promo) | Komisen % jualan |
| Kedai makan | Sederhana (baucar) | Bulanan, atau bayaran setiap baucar ditebus |
| Kedai kereta | Susah | Bulanan, atau bayaran setiap pandu uji hadir |
| Kedai walk-in | Susah | Bulanan |

💡 Tiga syarat supaya model ni adil dan tahan lama:

1. **Peraturan yang jelas untuk semua**, bukan rundingan satu per satu. Vendor di KB saling kenal dan akan bandingkan harga.
2. **Yuran asas kecil** (contohnya RM 20 – 30 sebulan) walaupun vendor guna model komisen, untuk tanggung kos hosting.
3. Untuk bisnes di tengah-tengah, **vendor pilih sendiri** antara bulanan dan komisen.

### 5.2 Contoh pakej bulanan 💡

Ini titik mula perbincangan, belum diuji di pasaran.

| Pakej | Isi | RM / bulan |
|---|---|---|
| Asas | Lokasi dalam game, See Shop, Connect Card / Bina Menu | 49 – 79 |
| Pro | Asas + minigame bertema + baucar + laporan bulanan | 129 – 199 |
| Utama | Pro + eksklusif kategori + penajaan acara + papan iklan | 299 + |

Contoh kiraan: 10 vendor × RM 129 ≈ **RM 1,290 sebulan** pendapatan asas, sebelum iklan dan penajaan.

### 5.3 Pendapatan berulang lain 💡

- **Papan iklan dan penempatan produk**, contohnya kereta Nasrom di jalan raya dalam game.
- **Penajaan acara**, contohnya "Piala Mos Kart" mingguan.
- **Penajaan perjalanan antara negeri**: bas, KTM, ECRL, syarikat penerbangan.
- **Kemudian, dari pemain, dan pilihan sahaja:** kosmetik, atau tabung untuk buka jajahan lebih awal. **Jangan jual kemajuan atau kelebihan.**

### 5.4 Pilot 60 hari 💡

- **Mula kira 60 hari pada hari pelancaran awam**, bukan hari tandatangan. Kalau tak, vendor tak nampak hasil dan takkan bayar.
- **Persetujuan bertulis** yang menyatakan harga selepas pilot dari awal.
- **Harga perintis** dikunci selama 12 bulan untuk vendor awal.
- **Eksklusif kategori.**
- **Laporan pada hari ke-30 dan ke-55**: tontonan, main minigame, klik See Shop, klik WhatsApp, baucar ditebus.
- **Patuhi PDPA** untuk data pelanggan.

---

## 6. Teknologi

| Bahagian | Pilihan |
|---|---|
| Domain | **merayap.my** ✅: website utama. Game di **merayap.my/kb**, dan bandar lain di /kt, /kl. Bisnes di /bisnes, beta di /beta. Papan pemuka vendor di bisnes.merayap.my. Guna laluan, bukan subdomain, supaya log masuk dan Pasport dikongsi semua bandar. |
| Platform | **Browser dulu** ✅, kemudian Google Play, kemudian App Store. Dibungkus dengan Capacitor. Kod yang sama, dan akaun yang sama. |
| Backend | **Supabase Pro** (sedia ada) ✅ |
| Peta | OpenStreetMap, dengan skala dimampatkan |
| Vendor | Connect Card dan Bina Menu ✅ |

💡 Penggunaan Supabase:

- **Auth**: Google, Apple, nombor telefon.
- **Postgres**: skema dirancang untuk banyak bandar.
- **Realtime**: ranking dan acara.
- **Storage**: gambar vendor.
- **Edge Functions**: sahkan skor, baucar dan bayaran **di server**, supaya tak ada penipuan.
- **RLS**: data vendor tak bercampur.
- **Region Singapura**.
- Data game **diasingkan** dari produk BinaLab yang lain.

💡 Nota untuk app store:

- Apple mungkin tolak app yang cuma website dibungkus. Perlu tambah ciri app sebenar, contohnya notifikasi dan getaran.
- **Barang digital** yang dijual dalam app (kosmetik, matawang game) wajib guna bayaran Apple atau Google, yang ambil komisen lebih kurang 15 – 30%.
- **Barang dunia sebenar dan bayaran vendor (B2B)** tidak kena komisen tu, jadi pendapatan utama kita selamat.
- ❓ Semak polisi terkini sebelum hantar app.

---

### Visual & aset 3D
- Visual pitch dah dirender dengan Three.js, guna model **CC0 dari Kenney dan Quaternius**: bangunan, kenderaan, watak beranimasi, pokok.
- Pencahayaan sinematik: langit, pantulan air, ambient occlusion, bloom.
- 💡 Untuk produk sebenar: pek aset sebagai asas, dan **tempat ikonik serta kedai vendor dibuat khas** dari gambar sebenar (artis 3D atau alat AI 3D).

---

## 7. Impak & kerajaan 💡

Potensi impak MerayapKB:

- Pendigitalan PKS
- Pelancongan domestik
- Perhatian kepada daerah kecil, bukan bandar besar saja
- Kandungan digital tempatan
- Promosi pengangkutan awam

Kerajaan akan tanya **angka impak**:

- Berapa PKS terlibat?
- Berapa lawatan ke kedai sebenar?
- Berapa nilai jualan yang dibawa?
- Berapa pemain luar yang merancang datang?

Sistem penjejakan untuk vendor menghasilkan data yang sama, jadi tiada kerja tambahan.

Urutan: **pemain datang → PKS untung → data impak → perhatian kerajaan.**

- Mula dari pihak tempatan (pelancongan negeri, majlis bandaran) sebelum pihak persekutuan.
- Kekal neutral dari segi politik.
- Jangan bergantung pada geran.
- ❓ Program geran yang aktif belum disemak.

---

## 8. Risiko & cara ujian 💡

| Risiko | Cara kurangkan |
|---|---|
| Game jadi direktori iklan, bukan game seronok | Prinsip di Bahagian 3. Gameplay mesti seronok dulu. |
| Ayam dan telur: vendor perlukan pemain, pemain perlukan game seronok | Pelan tarik pemain yang setara dengan pelan vendor |
| Terlalu banyak kerja (game + website + banyak jajahan) | Templat minigame, Connect Card / Bina Menu, jajahan kecil |
| Vendor biasa dapat percuma | Harga selepas pilot ditulis dari awal |
| Komisen susah dijejak | Komisen hanya untuk bisnes yang boleh dijejak |
| Sensitiviti tempatan | Kandungan sesuai dengan norma Kelantan, tiada mekanik menyerupai judi |

**Dua ujian murah sebelum labur besar, dibuat serentak:**

1. **Ujian pemain.** Prototaip satu kawasan KB yang seronok selama 5 minit. Kongsi dalam group Kelantan dan ukur berapa main sampai habis dan berapa yang kembali.
2. **Ujian vendor.** Dapatkan persetujuan bertulis (walaupun tak mengikat) dari 3 – 5 vendor dengan demo awal.

---

## 9. Pelan berfasa 💡

| Bila | Apa |
|---|---|
| Minggu 1 – 2 | **Prototaip KB**: satu ketibaan, satu kawasan, siluet Kelantan, kedai demo Meney Gaming dengan See Shop. Boleh dibuka di telefon. |
| Minggu 2 – 4 | Jenama dan akaun sosial MerayapKB. Kongsi proses pembinaan. Jumpa Nasrom, Nasken dan Mos Kart dengan demo. |
| Minggu 4 – 8 | Versi awal: 2 watak, 3 ketibaan, 3 – 4 templat minigame, simpan progres, baucar, laporan vendor. |
| Pelancaran | Pelancaran awam di browser. Pilot 60 hari bermula. Komuniti WhatsApp dan acara mingguan. |
| Hari 55 – 60 | Laporan dan tawaran pakej kepada vendor. |
| Seterusnya | Jajahan Kelantan satu demi satu. Google Play, kemudian App Store. |
| Fasa 2 | Kenderaan (Pitis), ubah suai, ujian lesen, polis trafik, bilik multiplayer. |
| Bila ada trafik | **Check-in QR di kedai sebenar** ✅. Sekali setiap vendor untuk setiap pemain, ganjaran dalam game (cop koleksi "Merayap Sebenar"), QR yang bertukar setiap hari, dan laporan lawatan fizikal untuk vendor. |
| Selepas Kelantan lengkap | Negeri kedua, dengan perjalanan guna pengangkutan sebenar. |

---

## 10. Keputusan & soalan terbuka

### Dah diputuskan ✅

- Konsep pelancong merayap KB, dengan 2 pilihan watak dan 3 ketibaan rawak
- Siluet Kelantan, discover semua jajahan sebelum ke negeri lain
- Francais Merayap dengan akaun merentas bandar dan pengangkutan sebenar
- Vendor diletakkan dalam daerah yang betul
- Pilot percuma 60 hari
- Harga vendor ikut jenis bisnes
- Tiada beban kepada pemain
- Browser dulu, app store kemudian
- Supabase Pro, Connect Card dan Bina Menu
- Check-in QR selepas ada trafik
- Hana Is Cleaning sebagai calon vendor (servis ke rumah)
- Tempat ikonik dan bangunan awam dalam peta, dan tanda "Dalam Pembinaan" untuk yang belum siap
- Domain merayap.my, dengan bandar di laluan /kb
- Kenderaan dibeli dengan Pitis, lesen dan polis trafik (Fasa 2)
- Multiplayer berperingkat, bermula dengan bilik kawasan dan emote
- Kad Edisi Merayap (Connect Card fizikal), pilihan sahaja, dengan app imbas untuk vendor

### Perlu dibincang

1. Setuju dengan prinsip "tiada energy berbayar" dan bajet berputar?
2. Kadar komisen dan yuran asas sebenar untuk setiap jenis bisnes?
3. Berapa vendor untuk pilot pertama, dan siapa dekati vendor mana?
4. Gaya visual: 3D low-poly atau 2D?
5. Siapa jaga komuniti dan media sosial?
6. Domain dan jenama: merayapkb sendiri, atau di bawah BinaLab?
7. Bila dan bagaimana dekati pihak pelancongan dan pengangkutan?

### Perlu disemak ❓

- Nama dan lokasi Stesen Tunjong, Terminal Bas Lembah Sireh dan Lapangan Terbang Pengkalan Chepa
- Status nama "Merayap" di MyIPO
- Penjejakan klik dalam Connect Card dan Bina Menu
- Polisi app store terkini
- Program geran yang aktif

### Untuk mula bina prototaip

- Repo GitHub MerayapKB
- Projek Supabase (kunci diberi melalui borang selamat, bukan dalam chat)
- Contoh link Connect Card dan Bina Menu

## Sistem quest (tambahan 2 Dis 2026)

- **Main quest** di mercu tanda: cerita + tugas/minigame (budaya, khidmat masyarakat). Cop mercu tanda hanya diberi selepas quest siap. Daerah seterusnya dibuka bila semua main quest daerah semasa siap.
- **Side quest** dengan NPC: pilihan, tak menghalang kemajuan. Ganjaran: Pitis, wearable (kosmetik), atau baucar vendor.
- Baucar vendor = nilai dunia sebenar: ditaja vendor, kuota terhad, dikeluarkan dan ditebus hanya melalui `supabase/functions/*`.
- Pitis kekal tanpa nilai tunai. Hadiah tunai sebenar (jika ada) = pertandingan berhadiah, perlu semakan undang-undang dahulu.
- Pelan pelancaran: Beta Perintis 7 Dis 2026, dibuka umum 12 Dis 2026, dengan 3 main quest (ketibaan, Masjid Muhammadi, Pasar Siti Khadijah) dan 6 side quest.

## Main quest tambahan (2 Dis 2026)

Tempat penting seperti kampus dan hospital jadi main quest. Pemain bantu NPC melalui dialog pendek (Bahasa Melayu biasa), dan dapat Pitis serta pakaian RARE.

| # | Tempat | Tugas | Ganjaran |
| --- | --- | --- | --- |
| 4 | JPJ Kota Bharu | Ujian lesen 5 soalan (lulus 4) | Lencana Lesen, 250 Pitis |
| 5 | UMK Pengkalan Chepa | Bantu pelajar baharu (2 soalan) | Topi graduasi, 200 Pitis |
| 6 | HRPZ (Hospital Raja Perempuan Zainab II) | Bantu pelawat hospital (2 soalan) | Kot sukarelawan, 200 Pitis |

- Bangunan dibina generik, tanpa logo atau lambang rasmi (universiti, hospital, JPJ, Palang Merah). Logo hanya dengan izin bertulis.
- Kedudukan dalam game anggaran (UMK di timur laut dekat lapangan terbang, HRPZ di tebing barat), bukan kedudukan tepat.
- Wakaf Che Yeh: operasi 6 petang hingga 12 malam, rehat azan 7 hingga 7.30 malam, ikut waktu Malaysia sebenar.

## Status game (2 Dis 2026)

Siap dalam game: watak chibi (Kenney dan KayKit, CC0) dengan songkok, tudung, baju Melayu, kurung dan kain pelikat; masa sebenar Malaysia dan Wakaf Che Yeh (6 petang hingga 12 malam, rehat azan); JPJ (ujian lesen), UMK dan HRPZ sebagai quest; polis trafik dan orang kampung chibi yang menegur dengan loghat Kelantan; peta Malaysia boleh seret, cubit dan pusing; muzik santai dan kesan bunyi (butang, kad, kereta, ketibaan); ketibaan beranimasi (kapal terbang mendarat, bas parking, ECRL berhenti); panduan 3 langkah; grafik rendah automatik untuk telefon ringan; "Apa baru" awam; pendaftaran Google dikunci untuk beta tester sehingga 12 Dis (tetamu bebas main).

Belum: ujian di telefon sebenar, pengesahan kunci pendaftaran di server, deploy Edge Functions dan Stripe, pin kedai dan arah ke kedai sebenar, izin bertulis logo Meney.
