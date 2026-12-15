import type { Locale } from "./i18n.ts";

/*
 * What's new in each version: a heading and a sentence or two per
 * change, in every language. It's shown once, in a small window,
 * after AI Exporter updates to that version (see whats-new.ts and
 * openWhatsNew() in background.ts).
 *
 * Every release adds its notes here: release-notes.test.ts fails
 * when the version in package.json has none, or a language is
 * missing. Newest first.
 */
export type ReleaseNote = [heading: string, text: string];

export const RELEASE_NOTES: Record<string, Record<Locale, ReleaseNote[]>> = {
  "3.3.0": {
    en: [
      ["Google Drive", "Save a chat into your Google Drive as a Google Doc you can edit, or as a file. Connect your Google account in Settings > Google Drive."],
      ["Backup to Google Drive", "Automatic backup can keep each chat as a Google Doc in your Drive, and updates that same Doc when the chat goes on."],
    ],
    de: [
      ["Google Drive", "Speichere einen Chat als bearbeitbares Google-Dokument oder als Datei in deinem Google Drive. Verbinde dein Google-Konto unter Einstellungen > Google Drive."],
      ["Sicherung in Google Drive", "Die automatische Sicherung kann jeden Chat als Google-Dokument in deinem Drive ablegen und aktualisiert dasselbe Dokument, wenn der Chat weitergeht."],
    ],
    es: [
      ["Google Drive", "Guarda un chat en tu Google Drive como un documento de Google editable o como archivo. Conecta tu cuenta de Google en Ajustes > Google Drive."],
      ["Copia de seguridad en Google Drive", "La copia de seguridad automática puede guardar cada chat como un documento de Google en tu Drive, y actualiza ese mismo documento cuando el chat continúa."],
    ],
    fr: [
      ["Google Drive", "Enregistrez une conversation dans votre Google Drive sous forme de document Google modifiable ou de fichier. Connectez votre compte Google dans Paramètres > Google Drive."],
      ["Sauvegarde dans Google Drive", "La sauvegarde automatique peut garder chaque conversation dans un document Google de votre Drive, et met à jour ce même document quand la conversation continue."],
    ],
    hi: [
      ["Google Drive", "किसी चैट को अपने Google Drive में बदलने लायक Google Doc या फ़ाइल के रूप में सेव करें। सेटिंग्स > Google Drive में अपना Google खाता जोड़ें।"],
      ["Google Drive में बैकअप", "अपने-आप बैकअप हर चैट को आपके Drive में एक Google Doc के रूप में रख सकता है, और चैट आगे बढ़ने पर उसी Doc को अपडेट करता है।"],
    ],
    id: [
      ["Google Drive", "Simpan obrolan ke Google Drive Anda sebagai Google Dokumen yang bisa diedit, atau sebagai file. Hubungkan akun Google Anda di Pengaturan > Google Drive."],
      ["Cadangan ke Google Drive", "Pencadangan otomatis dapat menyimpan setiap obrolan sebagai Google Dokumen di Drive Anda, dan memperbarui dokumen yang sama saat obrolan berlanjut."],
    ],
    it: [
      ["Google Drive", "Salva una chat nel tuo Google Drive come documento Google modificabile o come file. Collega il tuo account Google in Impostazioni > Google Drive."],
      ["Backup su Google Drive", "Il backup automatico può tenere ogni chat come documento Google nel tuo Drive, e aggiorna lo stesso documento quando la chat continua."],
    ],
    ja: [
      ["Google ドライブ", "チャットを編集できる Google ドキュメントまたはファイルとして Google ドライブに保存できます。設定 > Google ドライブで Google アカウントを接続してください。"],
      ["Google ドライブへのバックアップ", "自動バックアップで各チャットを Google ドライブの Google ドキュメントとして保存できます。チャットが続くと同じドキュメントを更新します。"],
    ],
    ko: [
      ["Google 드라이브", "채팅을 편집할 수 있는 Google 문서나 파일로 Google 드라이브에 저장하세요. 설정 > Google 드라이브에서 Google 계정을 연결하세요."],
      ["Google 드라이브에 백업", "자동 백업이 각 채팅을 드라이브의 Google 문서로 보관하고, 채팅이 이어지면 같은 문서를 업데이트합니다."],
    ],
    pt: [
      ["Google Drive", "Salve um chat no seu Google Drive como um documento Google editável ou como arquivo. Conecte sua conta Google em Configurações > Google Drive."],
      ["Backup no Google Drive", "O backup automático pode manter cada chat como um documento Google no seu Drive, e atualiza o mesmo documento quando o chat continua."],
    ],
    ru: [
      ["Google Диск", "Сохраняйте чат на свой Google Диск как редактируемый Google Документ или как файл. Подключите аккаунт Google в разделе Настройки > Google Диск."],
      ["Резервное копирование на Google Диск", "Автоматическое резервное копирование может хранить каждый чат как Google Документ на вашем Диске и обновляет тот же документ, когда чат продолжается."],
    ],
    tr: [
      ["Google Drive", "Bir sohbeti Google Drive'ınıza düzenlenebilir bir Google Dokümanı ya da dosya olarak kaydedin. Google hesabınızı Ayarlar > Google Drive'da bağlayın."],
      ["Google Drive'a yedekleme", "Otomatik yedekleme her sohbeti Drive'ınızda bir Google Dokümanı olarak tutabilir ve sohbet devam ettiğinde aynı dokümanı günceller."],
    ],
    zh: [
      ["Google 云端硬盘", "把聊天保存到你的 Google 云端硬盘，作为可编辑的 Google 文档或文件。在 设置 > Google 云端硬盘 中连接你的 Google 账号。"],
      ["备份到 Google 云端硬盘", "自动备份可以把每个聊天保存为云端硬盘中的一个 Google 文档，聊天继续时会更新同一个文档。"],
    ],
  },
  "3.2.0": {
    en: [
      ["Files you uploaded", "Files you uploaded to ChatGPT (any file) or Claude (PDF and text files) are saved with the export, in an “attachments” folder, and the chat links to them. Turn on Settings > Include pictures."],
      ["Collection", "Press “Add to collection” in chats from any AI, then save them all as one PDF, Word or Markdown file with a table of contents."],
      ["Deep research", "Deep research reports from ChatGPT and Research reports from Claude are exported in full, with their sources."],
      ["Clickable links", "Links, email addresses and citation numbers are clickable in Word and PDF files."],
      ["Drime Cloud", "Connect your Drime Cloud account in Settings and every file you save is uploaded there too."],
      ["Gemini pictures", "Pictures you uploaded to Gemini are saved again. Settings > Include pictures asks once for access to Google's image server."],
    ],
    de: [
      ["Hochgeladene Dateien", "Dateien, die du in ChatGPT (jede Datei) oder Claude (PDF- und Textdateien) hochgeladen hast, werden mit dem Export in einem Ordner „attachments“ gespeichert, und der Chat verlinkt sie. Schalte Einstellungen > Bilder einschließen ein."],
      ["Sammlung", "Drücke in Chats beliebiger KIs auf „Zur Sammlung hinzufügen“ und speichere sie dann zusammen als eine PDF-, Word- oder Markdown-Datei mit Inhaltsverzeichnis."],
      ["Deep Research", "Deep-Research-Berichte aus ChatGPT und Research-Berichte aus Claude werden vollständig exportiert, mit ihren Quellen."],
      ["Klickbare Links", "Links, E-Mail-Adressen und Quellennummern sind in Word- und PDF-Dateien anklickbar."],
      ["Drime Cloud", "Verbinde dein Drime-Cloud-Konto in den Einstellungen, und jede gespeicherte Datei wird auch dorthin hochgeladen."],
      ["Gemini-Bilder", "Bilder, die du in Gemini hochgeladen hast, werden wieder gespeichert. Einstellungen > Bilder einschließen fragt einmal nach Zugriff auf Googles Bildserver."],
    ],
    es: [
      ["Archivos que subiste", "Los archivos que subiste a ChatGPT (cualquier archivo) o a Claude (PDF y archivos de texto) se guardan con la exportación, en una carpeta «attachments», y el chat enlaza a ellos. Activa Ajustes > Incluir imágenes."],
      ["Colección", "Pulsa «Añadir a la colección» en chats de cualquier IA y después guárdalos todos como un solo archivo PDF, Word o Markdown con índice."],
      ["Deep research", "Los informes de Deep research de ChatGPT y los informes de Research de Claude se exportan completos, con sus fuentes."],
      ["Enlaces clicables", "Los enlaces, las direcciones de correo y los números de cita se pueden pulsar en los archivos Word y PDF."],
      ["Drime Cloud", "Conecta tu cuenta de Drime Cloud en Ajustes y cada archivo que guardes también se subirá allí."],
      ["Imágenes de Gemini", "Las imágenes que subiste a Gemini se vuelven a guardar. Ajustes > Incluir imágenes pide una vez acceso al servidor de imágenes de Google."],
    ],
    fr: [
      ["Fichiers envoyés", "Les fichiers envoyés à ChatGPT (tout fichier) ou à Claude (PDF et fichiers texte) sont enregistrés avec l'export, dans un dossier « attachments », et la conversation renvoie vers eux. Activez Paramètres > Inclure les images."],
      ["Collection", "Cliquez sur « Ajouter à la collection » dans des conversations de n'importe quelle IA, puis enregistrez-les ensemble dans un seul fichier PDF, Word ou Markdown avec table des matières."],
      ["Deep research", "Les rapports Deep research de ChatGPT et les rapports Research de Claude sont exportés en entier, avec leurs sources."],
      ["Liens cliquables", "Les liens, les adresses e-mail et les numéros de citation sont cliquables dans les fichiers Word et PDF."],
      ["Drime Cloud", "Connectez votre compte Drime Cloud dans les Paramètres et chaque fichier enregistré y est aussi envoyé."],
      ["Images de Gemini", "Les images envoyées à Gemini sont de nouveau enregistrées. Paramètres > Inclure les images demande une fois l'accès au serveur d'images de Google."],
    ],
    hi: [
      ["आपकी अपलोड की गई फ़ाइलें", "ChatGPT (कोई भी फ़ाइल) या Claude (PDF और टेक्स्ट फ़ाइलें) में अपलोड की गई फ़ाइलें एक्सपोर्ट के साथ “attachments” फ़ोल्डर में सेव होती हैं, और चैट में उनके लिंक होते हैं। सेटिंग्स > तस्वीरें शामिल करें चालू करें।"],
      ["संग्रह", "किसी भी AI की चैट में “संग्रह में जोड़ें” दबाएँ, फिर उन सबको विषय-सूची के साथ एक PDF, Word या Markdown फ़ाइल में सेव करें।"],
      ["Deep research", "ChatGPT की Deep research रिपोर्ट और Claude की Research रिपोर्ट अपने स्रोतों के साथ पूरी एक्सपोर्ट होती हैं।"],
      ["क्लिक करने लायक लिंक", "Word और PDF फ़ाइलों में लिंक, ईमेल पते और उद्धरण संख्याएँ क्लिक की जा सकती हैं।"],
      ["Drime Cloud", "सेटिंग्स में अपना Drime Cloud खाता जोड़ें, फिर आपकी सेव की गई हर फ़ाइल वहाँ भी अपलोड होगी।"],
      ["Gemini की तस्वीरें", "Gemini में अपलोड की गई तस्वीरें फिर से सेव होती हैं। सेटिंग्स > तस्वीरें शामिल करें एक बार Google के इमेज सर्वर की अनुमति माँगता है।"],
    ],
    id: [
      ["File yang Anda unggah", "File yang Anda unggah ke ChatGPT (file apa pun) atau Claude (PDF dan file teks) disimpan bersama ekspor, di folder “attachments”, dan obrolan menautkannya. Aktifkan Pengaturan > Sertakan gambar."],
      ["Koleksi", "Tekan “Tambahkan ke koleksi” di obrolan dari AI mana pun, lalu simpan semuanya sebagai satu file PDF, Word, atau Markdown dengan daftar isi."],
      ["Deep research", "Laporan Deep research dari ChatGPT dan laporan Research dari Claude diekspor lengkap, beserta sumbernya."],
      ["Tautan yang bisa diklik", "Tautan, alamat email, dan nomor kutipan bisa diklik di file Word dan PDF."],
      ["Drime Cloud", "Hubungkan akun Drime Cloud Anda di Pengaturan, dan setiap file yang Anda simpan juga diunggah ke sana."],
      ["Gambar Gemini", "Gambar yang Anda unggah ke Gemini kembali tersimpan. Pengaturan > Sertakan gambar meminta akses ke server gambar Google satu kali."],
    ],
    it: [
      ["File caricati", "I file caricati in ChatGPT (qualsiasi file) o in Claude (PDF e file di testo) vengono salvati con l'esportazione, in una cartella “attachments”, e la chat li collega. Attiva Impostazioni > Includi le immagini."],
      ["Raccolta", "Premi “Aggiungi alla raccolta” in chat di qualsiasi IA, poi salvale tutte in un unico file PDF, Word o Markdown con indice."],
      ["Deep research", "I report Deep research di ChatGPT e i report Research di Claude vengono esportati per intero, con le loro fonti."],
      ["Link cliccabili", "Link, indirizzi email e numeri delle citazioni sono cliccabili nei file Word e PDF."],
      ["Drime Cloud", "Collega il tuo account Drime Cloud nelle Impostazioni e ogni file che salvi viene caricato anche lì."],
      ["Immagini di Gemini", "Le immagini caricate in Gemini vengono di nuovo salvate. Impostazioni > Includi le immagini chiede una volta l'accesso al server delle immagini di Google."],
    ],
    ja: [
      ["アップロードしたファイル", "ChatGPT（どのファイルでも）や Claude（PDF とテキストファイル）にアップロードしたファイルが、エクスポートと一緒に「attachments」フォルダに保存され、チャットからリンクされます。設定 > 画像を含める をオンにしてください。"],
      ["コレクション", "どの AI のチャットでも「コレクションに追加」を押し、目次付きの 1 つの PDF、Word、Markdown ファイルにまとめて保存できます。"],
      ["Deep research", "ChatGPT の Deep research レポートと Claude の Research レポートが、出典付きで全文エクスポートされます。"],
      ["クリックできるリンク", "Word と PDF ファイルで、リンク、メールアドレス、引用番号をクリックできます。"],
      ["Drime Cloud", "設定で Drime Cloud アカウントを接続すると、保存したファイルがすべてそこにもアップロードされます。"],
      ["Gemini の画像", "Gemini にアップロードした画像が再び保存されます。設定 > 画像を含める で、Google の画像サーバーへのアクセスを一度だけ求められます。"],
    ],
    ko: [
      ["올린 파일", "ChatGPT(모든 파일)나 Claude(PDF와 텍스트 파일)에 올린 파일이 내보내기와 함께 “attachments” 폴더에 저장되고, 채팅에서 링크로 연결됩니다. 설정 > 그림 포함을 켜세요."],
      ["컬렉션", "어떤 AI의 채팅에서든 “컬렉션에 추가”를 누른 다음, 모두 목차가 있는 PDF, Word 또는 Markdown 파일 하나로 저장하세요."],
      ["Deep research", "ChatGPT의 Deep research 보고서와 Claude의 Research 보고서가 출처와 함께 전부 내보내집니다."],
      ["클릭할 수 있는 링크", "Word와 PDF 파일에서 링크, 이메일 주소, 인용 번호를 클릭할 수 있습니다."],
      ["Drime Cloud", "설정에서 Drime Cloud 계정을 연결하면 저장하는 모든 파일이 그곳에도 올라갑니다."],
      ["Gemini 그림", "Gemini에 올린 그림이 다시 저장됩니다. 설정 > 그림 포함에서 Google 이미지 서버 접근 권한을 한 번 요청합니다."],
    ],
    pt: [
      ["Arquivos que você enviou", "Os arquivos que você enviou ao ChatGPT (qualquer arquivo) ou ao Claude (PDF e arquivos de texto) são salvos com a exportação, em uma pasta “attachments”, e a conversa tem links para eles. Ative Configurações > Incluir imagens."],
      ["Coleção", "Toque em “Adicionar à coleção” em conversas de qualquer IA e depois salve todas como um único arquivo PDF, Word ou Markdown com sumário."],
      ["Deep research", "Os relatórios de Deep research do ChatGPT e os relatórios de Research do Claude são exportados por completo, com suas fontes."],
      ["Links clicáveis", "Links, endereços de e-mail e números de citação são clicáveis nos arquivos Word e PDF."],
      ["Drime Cloud", "Conecte sua conta do Drime Cloud em Configurações e cada arquivo que você salvar também será enviado para lá."],
      ["Imagens do Gemini", "As imagens que você enviou ao Gemini voltam a ser salvas. Configurações > Incluir imagens pede uma vez acesso ao servidor de imagens do Google."],
    ],
    ru: [
      ["Загруженные файлы", "Файлы, загруженные в ChatGPT (любые) или в Claude (PDF и текстовые), сохраняются вместе с экспортом в папку «attachments», и чат ссылается на них. Включите Настройки > Добавлять изображения."],
      ["Коллекция", "Нажмите «Добавить в коллекцию» в чатах любых ИИ, а затем сохраните их все одним файлом PDF, Word или Markdown с оглавлением."],
      ["Deep research", "Отчёты Deep research из ChatGPT и отчёты Research из Claude экспортируются полностью, вместе с источниками."],
      ["Кликабельные ссылки", "Ссылки, адреса электронной почты и номера цитат кликабельны в файлах Word и PDF."],
      ["Drime Cloud", "Подключите аккаунт Drime Cloud в настройках, и каждый сохранённый файл будет загружаться и туда."],
      ["Изображения из Gemini", "Изображения, загруженные в Gemini, снова сохраняются. Настройки > Добавлять изображения один раз запросит доступ к серверу изображений Google."],
    ],
    tr: [
      ["Yüklediğiniz dosyalar", "ChatGPT'ye (her tür dosya) veya Claude'a (PDF ve metin dosyaları) yüklediğiniz dosyalar dışa aktarmayla birlikte bir “attachments” klasörüne kaydedilir ve sohbet bunlara bağlantı verir. Ayarlar > Görselleri dahil et seçeneğini açın."],
      ["Koleksiyon", "Herhangi bir yapay zekâdaki sohbetlerde “Koleksiyona ekle”ye basın, sonra hepsini içindekiler tablosu olan tek bir PDF, Word veya Markdown dosyası olarak kaydedin."],
      ["Deep research", "ChatGPT'nin Deep research raporları ve Claude'un Research raporları kaynaklarıyla birlikte eksiksiz dışa aktarılır."],
      ["Tıklanabilir bağlantılar", "Word ve PDF dosyalarında bağlantılar, e-posta adresleri ve alıntı numaraları tıklanabilir."],
      ["Drime Cloud", "Ayarlar'da Drime Cloud hesabınızı bağlayın; kaydettiğiniz her dosya oraya da yüklenir."],
      ["Gemini görselleri", "Gemini'ye yüklediğiniz görseller yeniden kaydediliyor. Ayarlar > Görselleri dahil et, Google'ın görsel sunucusu için bir kez izin ister."],
    ],
    zh: [
      ["你上传的文件", "你上传到 ChatGPT（任何文件）或 Claude（PDF 和文本文件）的文件会随导出一起保存在“attachments”文件夹中，聊天中会链接到它们。请打开 设置 > 包含图片。"],
      ["合集", "在任意 AI 的聊天中点“添加到合集”，然后把它们一起保存为一个带目录的 PDF、Word 或 Markdown 文件。"],
      ["Deep research", "ChatGPT 的 Deep research 报告和 Claude 的 Research 报告会完整导出，并附上来源。"],
      ["可点击的链接", "Word 和 PDF 文件中的链接、电子邮件地址和引用编号都可以点击。"],
      ["Drime Cloud", "在设置中连接你的 Drime Cloud 账号，你保存的每个文件也会上传到那里。"],
      ["Gemini 图片", "你上传到 Gemini 的图片又能保存了。设置 > 包含图片 会请求一次访问 Google 图片服务器的权限。"],
    ],
  },
};

/* chrome.storage.local: true once the person turned the window off */
export const WHATS_NEW_OFF_KEY = "whatsNewOff";
