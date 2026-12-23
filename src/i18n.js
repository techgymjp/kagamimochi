// 文言はすべてここ。{n}=ステージ番号 {p}=きれい度
(function (root) {
  const KEYS = ['name', 'title', 'play', 'how', 'stage', 'next', 'retry', 'select', 'share', 'clear', 'fail', 'neat',
    'tap', 'click', 'h2', 'h3', 'h4', 'perfect', 'good', 'copied', 'shareClear', 'shareFail', 'all', 'back', 'sound', 'lang'];
  const T = {
    ja: ['日本語', '鏡餅タワー', 'あそぶ', '遊び方', 'ステージ {n}', '次のステージ', 'もう一度', 'ステージ選択', 'シェア', '完成！', '崩壊…', 'きれい度',
      'タップでお餅を落とす', 'クリックかスペースキーでお餅を落とす', '下のお餅の真ん中に重ねるほど、きれいに積めます。', 'ひとつでも落ちると、全部くずれます。', '最後に橙をのせて、2秒くずれなければ完成です。',
      'ぴったり！', 'いいね', 'コピーしました', 'ステージ{n}の鏡餅が完成！ きれい度{p}%', 'ステージ{n}で鏡餅が全部くずれた…', '全ステージ完成！', '戻る', '音', '言語'],
    en: ['English', 'Rice Cake Tower', 'Play', 'How to play', 'Stage {n}', 'Next stage', 'Try again', 'Stages', 'Share', 'Complete!', 'It collapsed…', 'Neatness',
      'Tap to drop the rice cake', 'Click or press Space to drop the rice cake', 'The closer to the centre of the cake below, the neater your tower.', 'If even one piece falls, the whole tower collapses.', 'Finish with the bitter orange on top. If it stays up for 2 seconds, you win.',
      'Perfect!', 'Nice', 'Copied', 'I finished the stage {n} rice cake tower! Neatness {p}%', 'My rice cake tower collapsed on stage {n}…', 'All stages complete!', 'Back', 'Sound', 'Language'],
    es: ['Español', 'Torre de Pasteles de Arroz', 'Jugar', 'Cómo jugar', 'Nivel {n}', 'Siguiente nivel', 'Reintentar', 'Niveles', 'Compartir', '¡Completada!', 'Se derrumbó…', 'Precisión',
      'Toca para soltar el pastel', 'Haz clic o pulsa Espacio para soltar el pastel', 'Cuanto más centrado sobre el pastel de abajo, más bonita queda la torre.', 'Si cae una sola pieza, se derrumba toda la torre.', 'Corona la torre con la naranja amarga. Si aguanta 2 segundos, ganas.',
      '¡Perfecto!', 'Bien', 'Copiado', '¡Completé la torre de pasteles de arroz del nivel {n}! Precisión: {p}%', 'Mi torre de pasteles de arroz se derrumbó en el nivel {n}…', '¡Todos los niveles completados!', 'Volver', 'Sonido', 'Idioma'],
    pt: ['Português', 'Torre de Bolos de Arroz', 'Jogar', 'Como jogar', 'Fase {n}', 'Próxima fase', 'Tentar de novo', 'Fases', 'Compartilhar', 'Completa!', 'Desabou…', 'Precisão',
      'Toque para soltar o bolo', 'Clique ou aperte Espaço para soltar o bolo', 'Quanto mais no centro do bolo de baixo, mais bonita fica a torre.', 'Se uma única peça cair, a torre inteira desaba.', 'Termine com a laranja-azeda no topo. Se ela aguentar 2 segundos, você vence.',
      'Perfeito!', 'Boa', 'Copiado', 'Completei a torre de bolos de arroz da fase {n}! Precisão: {p}%', 'Minha torre de bolos de arroz desabou na fase {n}…', 'Todas as fases completas!', 'Voltar', 'Som', 'Idioma'],
    de: ['Deutsch', 'Reiskuchen-Turm', 'Spielen', 'So geht’s', 'Level {n}', 'Nächstes Level', 'Nochmal', 'Level', 'Teilen', 'Geschafft!', 'Eingestürzt…', 'Genauigkeit',
      'Tippe, um den Reiskuchen fallen zu lassen', 'Klicke oder drücke die Leertaste, um den Reiskuchen fallen zu lassen', 'Je mittiger du auf den unteren Kuchen triffst, desto schöner wird der Turm.', 'Fällt auch nur ein Teil, stürzt der ganze Turm ein.', 'Zum Schluss kommt die Bitterorange obendrauf. Hält alles 2 Sekunden, hast du gewonnen.',
      'Perfekt!', 'Gut', 'Kopiert', 'Ich habe den Reiskuchen-Turm in Level {n} geschafft! Genauigkeit: {p} %', 'Mein Reiskuchen-Turm ist in Level {n} eingestürzt…', 'Alle Level geschafft!', 'Zurück', 'Ton', 'Sprache'],
    fr: ['Français', 'La Tour de Gâteaux de Riz', 'Jouer', 'Comment jouer', 'Niveau {n}', 'Niveau suivant', 'Réessayer', 'Niveaux', 'Partager', 'Réussi !', 'Tout s’écroule…', 'Précision',
      'Touchez pour lâcher le gâteau', 'Cliquez ou appuyez sur Espace pour lâcher le gâteau', 'Plus vous visez le centre du gâteau du dessous, plus la tour est belle.', 'Si une seule pièce tombe, toute la tour s’écroule.', 'Terminez avec l’orange amère au sommet. Si elle tient 2 secondes, c’est gagné.',
      'Parfait !', 'Bien', 'Copié', 'J’ai réussi la tour de gâteaux de riz du niveau {n} ! Précision : {p} %', 'Ma tour de gâteaux de riz s’est écroulée au niveau {n}…', 'Tous les niveaux réussis !', 'Retour', 'Son', 'Langue'],
    it: ['Italiano', 'Torre di Dolci di Riso', 'Gioca', 'Come si gioca', 'Livello {n}', 'Livello successivo', 'Riprova', 'Livelli', 'Condividi', 'Completata!', 'È crollata…', 'Precisione',
      'Tocca per far cadere il dolce', 'Fai clic o premi Spazio per far cadere il dolce', 'Più sei vicino al centro del dolce sotto, più bella è la torre.', 'Se cade anche un solo pezzo, crolla tutta la torre.', 'Completa la torre con l’arancia amara. Se resiste 2 secondi, hai vinto.',
      'Perfetto!', 'Bene', 'Copiato', 'Ho completato la torre di dolci di riso del livello {n}! Precisione: {p}%', 'La mia torre di dolci di riso è crollata al livello {n}…', 'Tutti i livelli completati!', 'Indietro', 'Audio', 'Lingua'],
    ko: ['한국어', '찹쌀떡 탑 쌓기', '플레이', '게임 방법', '스테이지 {n}', '다음 스테이지', '다시 하기', '스테이지 선택', '공유', '완성!', '무너졌어요…', '정확도',
      '탭해서 떡을 떨어뜨리세요', '클릭하거나 스페이스 키를 눌러 떡을 떨어뜨리세요', '아래 떡의 한가운데에 가까울수록 예쁘게 쌓여요.', '하나라도 떨어지면 탑 전체가 무너져요.', '마지막에 광귤을 올리고 2초 동안 버티면 완성이에요.',
      '완벽해요!', '좋아요', '복사했어요', '스테이지 {n} 찹쌀떡 탑 완성! 정확도 {p}%', '스테이지 {n}에서 찹쌀떡 탑이 무너졌어요…', '모든 스테이지 완성!', '뒤로', '소리', '언어'],
    'zh-Hant': ['繁體中文', '年糕疊疊塔', '開始遊戲', '玩法說明', '第 {n} 關', '下一關', '再試一次', '選擇關卡', '分享', '完成！', '全部倒塌…', '整齊度',
      '點一下，讓年糕落下', '按一下滑鼠或空白鍵，讓年糕落下', '越靠近下方年糕的正中央，疊得越漂亮。', '只要有一個掉下來，整座塔就會倒塌。', '最後放上酸橙，撐過 2 秒不倒就完成了。',
      '完美！', '不錯', '已複製', '我完成了第 {n} 關的年糕塔！整齊度 {p}%', '我的年糕塔在第 {n} 關全部倒塌了…', '全部關卡完成！', '返回', '聲音', '語言'],
    id: ['Bahasa Indonesia', 'Menara Kue Beras', 'Main', 'Cara bermain', 'Level {n}', 'Level berikutnya', 'Coba lagi', 'Pilih level', 'Bagikan', 'Selesai!', 'Runtuh…', 'Kerapian',
      'Ketuk untuk menjatuhkan kue', 'Klik atau tekan Spasi untuk menjatuhkan kue', 'Makin dekat ke tengah kue di bawahnya, makin rapi menaranya.', 'Jika satu saja jatuh, seluruh menara runtuh.', 'Terakhir, taruh jeruk pahit di puncak. Jika bertahan 2 detik, kamu menang.',
      'Sempurna!', 'Bagus', 'Disalin', 'Menara kue beras level {n} selesai! Kerapian {p}%', 'Menara kue berasku runtuh di level {n}…', 'Semua level selesai!', 'Kembali', 'Suara', 'Bahasa'],
    ru: ['Русский', 'Башня из рисовых лепёшек', 'Играть', 'Как играть', 'Уровень {n}', 'Следующий уровень', 'Ещё раз', 'Уровни', 'Поделиться', 'Готово!', 'Всё рухнуло…', 'Точность',
      'Коснитесь экрана, чтобы сбросить лепёшку', 'Щёлкните мышью или нажмите пробел, чтобы сбросить лепёшку', 'Чем ближе к центру нижней лепёшки, тем красивее башня.', 'Если упадёт хотя бы одна деталь, рухнет вся башня.', 'В конце положите наверх горький апельсин. Если башня простоит 2 секунды, вы победили.',
      'Идеально!', 'Хорошо', 'Скопировано', 'Башня из рисовых лепёшек на уровне {n} готова! Точность: {p}%', 'Моя башня из рисовых лепёшек рухнула на уровне {n}…', 'Все уровни пройдены!', 'Назад', 'Звук', 'Язык'],
    vi: ['Tiếng Việt', 'Tháp Bánh Gạo', 'Chơi', 'Cách chơi', 'Màn {n}', 'Màn tiếp theo', 'Chơi lại', 'Chọn màn', 'Chia sẻ', 'Hoàn thành!', 'Sập mất rồi…', 'Độ ngay ngắn',
      'Chạm để thả bánh', 'Nhấp chuột hoặc nhấn phím cách để thả bánh', 'Càng gần chính giữa chiếc bánh bên dưới, tháp càng đẹp.', 'Chỉ cần một miếng rơi, cả tháp sẽ sập.', 'Cuối cùng, đặt quả cam đắng lên đỉnh. Trụ được 2 giây là thắng.',
      'Hoàn hảo!', 'Tốt', 'Đã sao chép', 'Mình đã xếp xong tháp bánh gạo màn {n}! Độ ngay ngắn {p}%', 'Tháp bánh gạo của mình bị sập ở màn {n}…', 'Hoàn thành tất cả các màn!', 'Quay lại', 'Âm thanh', 'Ngôn ngữ'],
    tr: ['Türkçe', 'Pirinç Keki Kulesi', 'Oyna', 'Nasıl oynanır', 'Bölüm {n}', 'Sonraki bölüm', 'Tekrar dene', 'Bölümler', 'Paylaş', 'Tamamlandı!', 'Yıkıldı…', 'Düzgünlük',
      'Keki bırakmak için dokun', 'Keki bırakmak için tıkla veya boşluk tuşuna bas', 'Alttaki kekin ortasına ne kadar yakınsa kule o kadar düzgün olur.', 'Tek bir parça bile düşerse bütün kule yıkılır.', 'En son tepeye turuncu koy. Kule 2 saniye ayakta kalırsa kazanırsın.',
      'Mükemmel!', 'Güzel', 'Kopyalandı', '{n}. bölümün pirinç keki kulesini tamamladım! Düzgünlük: %{p}', 'Pirinç keki kulem {n}. bölümde yıkıldı…', 'Tüm bölümler tamamlandı!', 'Geri', 'Ses', 'Dil'],
    th: ['ไทย', 'หอคอยขนมโมจิ', 'เล่น', 'วิธีเล่น', 'ด่าน {n}', 'ด่านต่อไป', 'ลองอีกครั้ง', 'เลือกด่าน', 'แชร์', 'สำเร็จ!', 'พังหมดแล้ว…', 'ความสวยงาม',
      'แตะเพื่อปล่อยโมจิ', 'คลิกหรือกดสเปซบาร์เพื่อปล่อยโมจิ', 'ยิ่งวางใกล้กึ่งกลางของโมจิชิ้นล่าง หอคอยก็ยิ่งสวย', 'ถ้าตกแม้แต่ชิ้นเดียว หอคอยจะพังทั้งหมด', 'สุดท้ายวางส้มไว้บนยอด ถ้าไม่ล้มภายใน 2 วินาทีก็สำเร็จ',
      'เป๊ะมาก!', 'ดี', 'คัดลอกแล้ว', 'ต่อหอคอยขนมโมจิด่าน {n} สำเร็จ! ความสวยงาม {p}%', 'หอคอยขนมโมจิของฉันพังที่ด่าน {n}…', 'สำเร็จครบทุกด่าน!', 'กลับ', 'เสียง', 'ภาษา'],
    ar: ['العربية', 'برج كعك الأرز', 'العب', 'طريقة اللعب', 'المرحلة {n}', 'المرحلة التالية', 'حاول مجددًا', 'المراحل', 'مشاركة', 'اكتمل!', 'انهار البرج…', 'الدقة',
      'المس الشاشة لإسقاط الكعكة', 'انقر أو اضغط على مفتاح المسافة لإسقاط الكعكة', 'كلما اقتربت من منتصف الكعكة السفلى كان البرج أجمل.', 'إذا سقطت قطعة واحدة ينهار البرج كله.', 'في النهاية ضع النارنج على القمة. إذا صمد البرج ثانيتين فقد فزت.',
      'ممتاز!', 'جيد', 'تم النسخ', 'أكملت برج كعك الأرز في المرحلة {n}! الدقة: {p}%', 'انهار برج كعك الأرز في المرحلة {n}…', 'أكملت كل المراحل!', 'رجوع', 'الصوت', 'اللغة'],
    hi: ['हिन्दी', 'चावल केक की मीनार', 'खेलें', 'कैसे खेलें', 'स्तर {n}', 'अगला स्तर', 'फिर से खेलें', 'स्तर चुनें', 'शेयर करें', 'पूरा हुआ!', 'सब गिर गया…', 'सटीकता',
      'केक गिराने के लिए टैप करें', 'केक गिराने के लिए क्लिक करें या स्पेस दबाएँ', 'नीचे वाले केक के बीच के जितना पास, मीनार उतनी सुंदर।', 'एक भी टुकड़ा गिरा तो पूरी मीनार ढह जाएगी।', 'आख़िर में ऊपर खट्टा संतरा रखें। 2 सेकंड टिक गया तो आप जीत गए।',
      'एकदम सही!', 'बढ़िया', 'कॉपी हो गया', 'मैंने स्तर {n} की चावल केक मीनार पूरी की! सटीकता {p}%', 'स्तर {n} पर मेरी चावल केक मीनार ढह गई…', 'सभी स्तर पूरे!', 'वापस', 'आवाज़', 'भाषा'],
    bn: ['বাংলা', 'চালের পিঠার মিনার', 'খেলুন', 'কীভাবে খেলবেন', 'ধাপ {n}', 'পরের ধাপ', 'আবার চেষ্টা', 'ধাপ বাছুন', 'শেয়ার', 'সম্পূর্ণ!', 'সব ভেঙে পড়ল…', 'নিখুঁততা',
      'পিঠা ফেলতে ট্যাপ করুন', 'পিঠা ফেলতে ক্লিক করুন বা স্পেস চাপুন', 'নিচের পিঠার মাঝখানের যত কাছে, মিনার তত সুন্দর।', 'একটি টুকরো পড়লেও পুরো মিনার ভেঙে পড়বে।', 'শেষে চূড়ায় টক কমলা রাখুন। 2 সেকেন্ড টিকলেই জয়।',
      'নিখুঁত!', 'ভালো', 'কপি হয়েছে', 'ধাপ {n}-এর চালের পিঠার মিনার সম্পূর্ণ করেছি! নিখুঁততা {p}%', 'ধাপ {n}-এ আমার চালের পিঠার মিনার ভেঙে পড়েছে…', 'সব ধাপ সম্পূর্ণ!', 'ফিরে যান', 'শব্দ', 'ভাষা'],
    ur: ['اردو', 'چاول کے کیک کا مینار', 'کھیلیں', 'کھیلنے کا طریقہ', 'مرحلہ {n}', 'اگلا مرحلہ', 'دوبارہ کوشش', 'مرحلے', 'شیئر کریں', 'مکمل!', 'سب گر گیا…', 'درستگی',
      'کیک گرانے کے لیے ٹیپ کریں', 'کیک گرانے کے لیے کلک کریں یا اسپیس دبائیں', 'نیچے والے کیک کے درمیان کے جتنا قریب، مینار اتنا ہی خوبصورت۔', 'ایک ٹکڑا بھی گرا تو پورا مینار گر جائے گا۔', 'آخر میں اوپر کھٹا نارنگی رکھیں۔ 2 سیکنڈ تک قائم رہا تو آپ جیت گئے۔',
      'بہترین!', 'اچھا', 'کاپی ہو گیا', 'میں نے مرحلہ {n} کا چاول کے کیک کا مینار مکمل کر لیا! درستگی {p}%', 'مرحلہ {n} پر میرا چاول کے کیک کا مینار گر گیا…', 'تمام مرحلے مکمل!', 'واپس', 'آواز', 'زبان'],
    sw: ['Kiswahili', 'Mnara wa Keki za Mchele', 'Cheza', 'Jinsi ya kucheza', 'Hatua {n}', 'Hatua inayofuata', 'Jaribu tena', 'Chagua hatua', 'Shiriki', 'Umekamilika!', 'Umeporomoka…', 'Usahihi',
      'Gusa ili kudondosha keki', 'Bofya au bonyeza Space ili kudondosha keki', 'Ukikaribia katikati ya keki ya chini, mnara unakuwa mzuri zaidi.', 'Kipande kimoja kikianguka, mnara wote unaporomoka.', 'Mwishoni weka chungwa chungu juu. Mnara ukisimama kwa sekunde 2, umeshinda.',
      'Kamili!', 'Vizuri', 'Imenakiliwa', 'Nimekamilisha mnara wa keki za mchele wa hatua ya {n}! Usahihi {p}%', 'Mnara wangu wa keki za mchele umeporomoka katika hatua ya {n}…', 'Hatua zote zimekamilika!', 'Rudi', 'Sauti', 'Lugha'],
    ta: ['தமிழ்', 'அரிசி கேக் கோபுரம்', 'விளையாடு', 'விளையாடும் முறை', 'நிலை {n}', 'அடுத்த நிலை', 'மீண்டும் முயல்க', 'நிலைகள்', 'பகிர்', 'முடிந்தது!', 'சரிந்துவிட்டது…', 'துல்லியம்',
      'கேக்கை விட தட்டவும்', 'கேக்கை விட கிளிக் செய்யவும் அல்லது Space அழுத்தவும்', 'கீழே உள்ள கேக்கின் நடுவுக்கு நெருக்கமாக வைத்தால் கோபுரம் அழகாகும்.', 'ஒரு துண்டு விழுந்தாலும் முழுக் கோபுரமும் சரியும்.', 'கடைசியில் உச்சியில் நார்த்தங்காயை வைக்கவும். 2 வினாடி நின்றால் வெற்றி.',
      'அருமை!', 'நன்று', 'நகலெடுக்கப்பட்டது', 'நிலை {n} அரிசி கேக் கோபுரத்தை முடித்தேன்! துல்லியம் {p}%', 'நிலை {n}-இல் என் அரிசி கேக் கோபுரம் சரிந்தது…', 'எல்லா நிலைகளும் முடிந்தன!', 'பின்செல்', 'ஒலி', 'மொழி'],
  };
  const LANGS = {};
  for (const k in T) LANGS[k] = Object.fromEntries(KEYS.map((key, i) => [key, T[k][i]]));

  function detect(list) {
    for (const raw of list || []) {
      const l = raw.toLowerCase();
      if (l.startsWith('zh')) return 'zh-Hant';
      const b = l.split('-')[0].replace(/^in$/, 'id');
      if (LANGS[b]) return b;
    }
    return 'en';
  }
  const api = { LANGS, KEYS, RAW: T, detect, RTL: ['ar', 'ur'] };
  if (typeof module !== 'undefined') module.exports = api; else root.I18N = api;
})(typeof self !== 'undefined' ? self : this);
