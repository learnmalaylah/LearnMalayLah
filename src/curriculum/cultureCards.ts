import type { ReviewStatus } from './types';

export interface CulturePhraseLink {
  malay: string;
  english: string;
  note: string;
  audioId?: string;
}

export interface MalaysianCultureCard {
  id: string;
  titleEn: string;
  titleMs: string;
  regionTag: string;
  illustrationId: string;
  summaryEn: string;
  summaryMs: string;
  etiquetteTipsEn: string[];
  etiquetteTipsMs: string[];
  phrases: CulturePhraseLink[];
  reviewStatus: ReviewStatus;
}

export const MALAYSIAN_CULTURE_CARDS: MalaysianCultureCard[] = [
  {
    id: 'malaysian-greetings',
    titleEn: 'Malaysian Greetings & Politeness',
    titleMs: 'Ucapan & Kesopanan Malaysia',
    regionTag: 'Nationwide',
    illustrationId: 'ibu-bapa',
    summaryEn:
      'Politeness in Malaysia is warm, unhurried, and community-centred. Asking "Sudah makan?" (Have you eaten?) is a genuine way of showing care, and addressing elders respectfully as Encik, Puan, Abang, Kakak, Pak Cik, or Mak Cik builds instant goodwill.',
    summaryMs:
      'Kesopanan di Malaysia bersifat mesra dan menghormati masyarakat. Bertanya "Sudah makan?" ialah cara tulus menunjukkan keprihatinan, manakala panggilan seperti Encik, Puan, Abang, Kakak, Pak Cik, atau Mak Cik menzahirkan rasa hormat.',
    etiquetteTipsEn: [
      'Use your right hand when giving or receiving items, food, or business cards.',
      'A gentle nod and smile — or placing your right hand briefly over your heart after a salam — is warm and respectful.',
      'Remove your shoes before entering a Malaysian home and many traditional spaces.',
    ],
    etiquetteTipsMs: [
      'Gunakan tangan kanan apabila memberi atau menerima barang, makanan, atau kad.',
      'Senyuman dan anggukan mesra — atau meletakkan tangan kanan di dada selepas bersalam — amat dihargai.',
      'Tanggalkan kasut sebelum memasuki rumah di Malaysia.',
    ],
    phrases: [
      {
        malay: 'Apa khabar?',
        english: 'How are you?',
        note: 'Universal warm greeting.',
        audioId: 'ms-my-apa-khabar',
      },
      {
        malay: 'Sudah makan?',
        english: 'Have you eaten?',
        note: 'Everyday greeting showing care.',
        audioId: 'ms-my-sudah-makan',
      },
      {
        malay: 'Sila masuk.',
        english: 'Please come in.',
        note: 'Warm welcome into a home.',
        audioId: 'ms-my-sila-masuk',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'mamak-culture',
    titleEn: 'Mamak Restaurant Culture',
    titleMs: 'Budaya Kedai Mamak',
    regionTag: 'Peninsular & Urban Malaysia',
    illustrationId: 'teh-tarik',
    summaryEn:
      'Mamak eateries — traditionally run by Malaysian Indian-Muslim families — are beloved community living rooms open from early morning until late night. Friends, families, and students gather over teh tarik and roti canai to chat, study, or watch football.',
    summaryMs:
      'Kedai mamak ialah ruang santai kegemaran rakyat Malaysia dari awal pagi hingga lewat malam. Rakan, keluarga, dan pelajar berkumpul menikmati teh tarik dan roti canai sambil berbual atau menonton bola sepak.',
    etiquetteTipsEn: [
      'Simply find a table and a server will come over — ordering is casual and fast.',
      'Customize your drink easily: "kurang manis" (less sweet), "kosong" (no sugar), "ais" (iced).',
      'When finished, call out politely "Boleh kira?" and settle at the counter or with the server.',
    ],
    etiquetteTipsMs: [
      'Duduk di mana-mana meja kosong dan pelayan akan datang mengambil pesanan dengan pantas.',
      'Sesuaikan minuman anda dengan mudah: "kurang manis", "kosong", atau "ais".',
      'Selepas makan, sebut dengan sopan "Boleh kira?" untuk mendapatkan bil.',
    ],
    phrases: [
      {
        malay: 'Teh tarik satu, kurang manis.',
        english: 'One teh tarik, less sweet.',
        note: 'Classic mamak drink order.',
        audioId: 'ms-my-kurang-manis',
      },
      {
        malay: 'Roti canai satu.',
        english: 'One roti canai.',
        note: 'Flaky flatbread with dhal or curry.',
        audioId: 'ms-my-roti-canai',
      },
      {
        malay: 'Boleh kira?',
        english: 'Could we get the bill?',
        note: 'Natural way to ask for the bill.',
        audioId: 'ms-my-boleh-kira',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'hari-raya',
    titleEn: 'Hari Raya Aidilfitri',
    titleMs: 'Hari Raya Aidilfitri',
    regionTag: 'Nationwide',
    illustrationId: 'house-rumah',
    summaryEn:
      'Celebrated at the end of the fasting month of Ramadan, Hari Raya Aidilfitri is a joyful festival of forgiveness, family reunions ("balik kampung"), and "Rumah Terbuka" (open houses) where neighbours and friends of all backgrounds are warmly welcomed.',
    summaryMs:
      'Disambut selepas bulan Ramadan, Hari Raya Aidilfitri ialah perayaan kemaafan, tradisi balik kampung, dan Rumah Terbuka yang mengalu-alukan jiran serta rakan daripada pelbagai latar belakang.',
    etiquetteTipsEn: [
      'Greet hosts with "Selamat Hari Raya, Maaf Zahir dan Batin" (Happy Eid, seeking forgiveness).',
      'Dress modestly and neatly when visiting an open house.',
      'Accept offered festive dishes like ketupat, lemang, and rendang graciously.',
    ],
    etiquetteTipsMs: [
      'Ucapkan "Selamat Hari Raya, Maaf Zahir dan Batin" kepada tuan rumah.',
      'Berpakaian sopan dan kemas ketika mengunjungi rumah terbuka.',
      'Nikmati juadah tradisi seperti ketupat, lemang, dan rendang dengan penuh penghargaan.',
    ],
    phrases: [
      {
        malay: 'Selamat Hari Raya!',
        english: 'Happy Hari Raya!',
        note: 'Festive Aidilfitri greeting.',
        audioId: 'ms-my-selamat-hari-raya',
      },
      {
        malay: 'Rumah terbuka',
        english: 'Open house',
        note: 'Malaysian festive hospitality tradition.',
        audioId: 'ms-my-rumah-terbuka',
      },
      {
        malay: 'Terima kasih atas jemputan.',
        english: 'Thank you for the invitation.',
        note: 'Polite thanks to your host.',
        audioId: 'ms-my-terima-kasih-jemput',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'chinese-new-year',
    titleEn: 'Chinese New Year in Malaysia',
    titleMs: 'Tahun Baru Cina di Malaysia',
    regionTag: 'Nationwide',
    illustrationId: 'shopping-bag',
    summaryEn:
      'Malaysian Chinese families celebrate Lunar New Year with reunion dinners, vibrant lion dances, red lanterns, mandarin oranges, and tossing "yee sang" (prosperity salad) together while calling out auspicious wishes.',
    summaryMs:
      'Masyarakat Cina di Malaysia menyambut Tahun Baru Cina dengan makan besar keluarga, tarian singa, tanglung merah, limau mandarin, dan tradisi melambung yee sang sambil mengucapkan doa kebaikan.',
    etiquetteTipsEn: [
      'Bringing a pair of mandarin oranges when visiting is a thoughtful gesture of goodwill.',
      'Wear bright, cheerful colours such as red, gold, or pastel tones rather than all-black.',
      'Greet friends with "Selamat Tahun Baru Cina" or "Gong Xi Fa Cai".',
    ],
    etiquetteTipsMs: [
      'Membawa sepasang limau mandarin semasa berkunjung ialah tanda ingatan yang baik.',
      'Pakai warna ceria seperti merah atau emas ketika menziarahi keluarga dan rakan.',
      'Ucapkan "Selamat Tahun Baru Cina" atau "Gong Xi Fa Cai".',
    ],
    phrases: [
      {
        malay: 'Selamat Tahun Baru Cina!',
        english: 'Happy Chinese New Year!',
        note: 'Warm Malay festive greeting.',
      },
      {
        malay: 'Jemput datang ke rumah.',
        english: 'Please come visit our home.',
        note: 'Festive hospitality phrase.',
        audioId: 'ms-my-jemput-datang',
      },
      {
        malay: 'Tahniah dan semoga sihat selalu!',
        english: 'Best wishes and good health always!',
        note: 'Kind seasonal wish.',
        audioId: 'ms-my-tahniah',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'deepavali',
    titleEn: 'Deepavali — Festival of Lights',
    titleMs: 'Deepavali — Pesta Cahaya',
    regionTag: 'Nationwide',
    illustrationId: 'sun-morning',
    summaryEn:
      'Deepavali celebrates the triumph of light over darkness and goodness over evil. Malaysian Indian homes glow with oil lamps ("vilakku") and colourful rice-flour "kolam" art at the entrance, alongside festive sweets and open-house visits.',
    summaryMs:
      'Deepavali meraikan kemenangan cahaya mengatasi kegelapan. Rumah masyarakat India di Malaysia dihiasi pelita dan seni kolam berwarna-warni di pintu masuk bersama kuih-muih tradisi serta kunjungan rumah terbuka.',
    etiquetteTipsEn: [
      'Admire the kolam artwork carefully and avoid stepping directly over it.',
      'Greet friends warmly with "Selamat Hari Deepavali!".',
      'Enjoy traditional treats like murukku, laddu, and spiced tea offered by hosts.',
    ],
    etiquetteTipsMs: [
      'Hargai hiasan kolam di pintu masuk dan elakkan memijaknya.',
      'Ucapkan "Selamat Hari Deepavali!" dengan mesra.',
      'Nikmati hidangan tradisi seperti murukku, laddu, dan teh berempah.',
    ],
    phrases: [
      {
        malay: 'Selamat Hari Deepavali!',
        english: 'Happy Deepavali!',
        note: 'Standard Malaysian Malay festive greeting.',
      },
      {
        malay: 'Jemput makan!',
        english: 'Please help yourself to the food!',
        note: 'Common open-house phrase.',
        audioId: 'ms-my-jemput-makan',
      },
      {
        malay: 'Terima kasih.',
        english: 'Thank you.',
        note: 'Polite appreciation.',
        audioId: 'ms-my-terima-kasih',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'gawai-kaamatan',
    titleEn: 'Gawai Dayak & Pesta Kaamatan',
    titleMs: 'Hari Gawai & Pesta Kaamatan',
    regionTag: 'Sarawak & Sabah (Malaysian Borneo)',
    illustrationId: 'hujan-payung',
    summaryEn:
      'At the end of May and start of June, Sabah celebrates Pesta Kaamatan (Kadazandusun & Murut harvest festival) and Sarawak celebrates Hari Gawai Dayak (Iban, Bidayuh & Orang Ulu harvest festival) with traditional dances, music, longhouse hospitality, and gratitude for the harvest.',
    summaryMs:
      'Pada hujung Mei dan awal Jun, Sabah menyambut Pesta Kaamatan manakala Sarawak menyambut Hari Gawai Dayak dengan tarian tradisi, muzik, kunjungan rumah panjang, dan rasa syukur atas hasil tuaian.',
    etiquetteTipsEn: [
      'In Sabah, greet friends with "Kotobian Tadau Tagazo Do Kaamatan" or "Selamat Pesta Kaamatan".',
      'In Sarawak, say "Gayu Guru Gerai Nyamai" (wishing long life, health, and prosperity) or "Selamat Hari Gawai".',
      'When visiting a longhouse, follow your host’s guidance and respect communal spaces.',
    ],
    etiquetteTipsMs: [
      'Di Sabah, ucapkan "Kotobian Tadau Tagazo Do Kaamatan" atau "Selamat Pesta Kaamatan".',
      'Di Sarawak, ucapkan "Gayu Guru Gerai Nyamai" atau "Selamat Hari Gawai".',
      'Apabila melawat rumah panjang, ikuti panduan tuan rumah dan hormati ruang bersama.',
    ],
    phrases: [
      {
        malay: 'Selamat Hari Gawai!',
        english: 'Happy Gawai Dayak! (Sarawak)',
        note: 'Celebrated 1–2 June in Sarawak.',
      },
      {
        malay: 'Selamat Pesta Kaamatan!',
        english: 'Happy Harvest Festival! (Sabah)',
        note: 'Celebrated 30–31 May in Sabah.',
      },
      {
        malay: 'Kita makan bersama.',
        english: 'Let us eat together.',
        note: 'Warm communal phrase.',
        audioId: 'ms-my-kita-makan-bersama',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'traditional-clothing',
    titleEn: 'Traditional Malaysian Attire',
    titleMs: 'Pakaian Tradisional Malaysia',
    regionTag: 'Nationwide',
    illustrationId: 'baju-kurung',
    summaryEn:
      'Malaysia’s multicultural heritage shines through its attire: Baju Melayu (with sampin and songkok), Baju Kurung, and Kebaya; Cheongsam and Samfu; Saree, Kurta, and Punjabi suits; plus intricate handwoven Pua Kumbu and beaded Borneo attire in Sarawak and Sabah.',
    summaryMs:
      'Kepelbagaian warisan Malaysia terserlah melalui pakaian tradisinya: Baju Melayu, Baju Kurung, dan Kebaya; Cheongsam dan Samfu; Saree dan Kurta; serta tenunan Pua Kumbu dan busana etnik Sabah dan Sarawak.',
    etiquetteTipsEn: [
      'Malaysian batik shirts and blouses are widely worn for formal events, Fridays at work, and celebrations.',
      'Visitors are warmly welcome to wear respectful traditional attire at festivals or weddings.',
      'When visiting mosques, temples, or places of worship, modest clothing covering shoulders and knees is appreciated.',
    ],
    etiquetteTipsMs: [
      'Baju batik Malaysia sering dipakai ke majlis rasmi, tempat kerja, dan sambutan perayaan.',
      'Pelawat dialu-alukan memakai pakaian tradisional secara sopan ketika perayaan atau majlis perkahwinan.',
      'Pakai pakaian yang sopan apabila melawat masjid, kuil, atau rumah ibadat.',
    ],
    phrases: [
      {
        malay: 'Baju ini cantik sekali.',
        english: 'This outfit is very beautiful.',
        note: 'Friendly compliment.',
        audioId: 'ms-my-baju',
      },
      {
        malay: 'Ada saiz lain?',
        english: 'Do you have another size?',
        note: 'Helpful when shopping for batik or attire.',
        audioId: 'ms-my-ada-saiz-lain',
      },
      {
        malay: 'Saya suka warna ini.',
        english: 'I like this colour.',
        note: 'Useful at boutiques and textile shops.',
        audioId: 'ms-my-saya-suka-ini',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'regional-food',
    titleEn: 'Food & Regional Dishes',
    titleMs: 'Makanan & Hidangan Serantau',
    regionTag: 'Penang, Melaka, East Coast & Borneo',
    illustrationId: 'nasi-lemak',
    summaryEn:
      'Every Malaysian state takes pride in its signature flavours: Penang’s Char Kway Teow and Asam Laksa, Melaka’s Nyonya laksa and chicken rice balls, Kelantan’s Nasi Kerabu, Sarawak’s Laksa Sarawak and Kolo Mee, Sabah’s Hinava, and nationwide Nasi Lemak and Satay.',
    summaryMs:
      'Setiap negeri di Malaysia berbangga dengan hidangan istimewanya: Char Kway Teow dan Asam Laksa Pulau Pinang, Laksa Nyonya Melaka, Nasi Kerabu Kelantan, Laksa Sarawak dan Mi Kolok, Hinava Sabah, serta Nasi Lemak dan Sate di seluruh negara.',
    etiquetteTipsEn: [
      'Sharing multiple dishes in the centre of the table ("makan berhidang") is common with family and friends.',
      'When eating by hand (common with nasi lemak or banana-leaf rice), use your right hand.',
      'Check if a stall is "Halal" or "Pork-free" when dining with friends of different dietary needs.',
    ],
    etiquetteTipsMs: [
      'Berkongsi beberapa lauk di tengah meja ialah kebiasaan mesra bersama keluarga dan rakan.',
      'Gunakan tangan kanan sekiranya menikmati hidangan seperti nasi lemak menggunakan tangan.',
      'Hormati keperluan diet rakan seperti pilihan Halal atau vegetarian.',
    ],
    phrases: [
      {
        malay: 'Nasi lemak',
        english: 'Fragrant coconut rice dish',
        note: 'Beloved breakfast and all-day dish.',
        audioId: 'ms-my-nasi-lemak',
      },
      {
        malay: 'Sedap dan pedas!',
        english: 'Delicious and spicy!',
        note: 'Describing Malaysian flavours.',
        audioId: 'ms-my-sedap-pedas',
      },
      {
        malay: 'Jom makan!',
        english: "Let's eat!",
        note: 'Everyday Malaysian invitation.',
        audioId: 'ms-my-jom-makan',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
  {
    id: 'local-expressions',
    titleEn: 'Local Expressions & Social Customs',
    titleMs: 'Ungkapan Tempatan & Adat Harian',
    regionTag: 'Nationwide',
    illustrationId: 'mamak-stall',
    summaryEn:
      'Everyday Malaysian speech blends politeness with friendly warmth. Words like "Jom!" (Let’s go!), "Tak apa" (It’s okay), "Sekejap" (Just a moment), and gentle particles like "-lah" soften requests and make conversations feel natural and welcoming.',
    summaryMs:
      'Pertuturan harian rakyat Malaysia menggabungkan kesopanan dengan kemesraan. Perkataan seperti "Jom!", "Tak apa", "Sekejap", dan partikel "-lah" melembutkan nada perbualan supaya lebih mesra.',
    etiquetteTipsEn: [
      'Keep your tone calm and friendly — raising your voice in public is generally frowned upon.',
      'Pointing with your right thumb (instead of an index finger) is considered polite in Malaysia.',
      'Using "Jom!" when inviting friends for coffee or lunch immediately sounds natural.',
    ],
    etiquetteTipsMs: [
      'Kekalkan nada suara yang tenang dan mesra ketika berbual di tempat awam.',
      'Menunjuk arah menggunakan ibu jari tangan kanan dianggap lebih sopan di Malaysia.',
      'Ungkapan "Jom!" untuk mengajak rakan minum kopi kedengaran sangat semula jadi.',
    ],
    phrases: [
      {
        malay: 'Jom kita minum kopi!',
        english: "Let's go grab coffee!",
        note: 'Friendly everyday invitation.',
        audioId: 'ms-my-jom-kita-minum-kopi',
      },
      {
        malay: 'Tak apalah.',
        english: "It's totally fine / Never mind.",
        note: 'Softened reassurance with "-lah".',
        audioId: 'ms-my-tak-apalah',
      },
      {
        malay: 'Sekejap, ya.',
        english: 'Just a moment, please.',
        note: 'Polite everyday expression.',
        audioId: 'ms-my-sekejap',
      },
    ],
    reviewStatus: 'REVIEW_REQUIRED',
  },
];
