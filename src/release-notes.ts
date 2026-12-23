import type { Locale } from "./i18n.ts";

/* A change: its heading, a sentence or two, and "fix" when it fixed something (the rest are new) */
export type ReleaseNote = [heading: string, text: string, kind?: "fix"];

/*
 * What's new in each version, from the very first: a heading and a
 * sentence or two per change, in every language. The running
 * version's notes are shown once, in a small window, after AI
 * Exporter updates to it (see whats-new.ts and openWhatsNew() in
 * background.ts); Settings > Patch notes lists them all (see
 * renderPatchNotes() in options.ts).
 *
 * Every release adds its notes here, and its day to RELEASE_DATES:
 * release-notes.test.ts fails when the version in package.json has
 * none, or a language is missing. Newest first.
 */

export const RELEASE_NOTES: Record<string, Record<Locale, ReleaseNote[]>> = {
  "3.5.0": {
    en: [
      ["Google AI Mode", "Threads from AI Mode in Google Search are saved with their answers, tables, code and sources. AI Exporter reads only the tab you open it on, and asks for no new permission."],
      ["Gemini Enterprise", "Chats in Gemini Enterprise (enterprise.gemini.google.com, for Google Workspace) can be saved, one at a time, from the open chat."],
      ["Gemini Deep Research", "A research plan is saved with its steps instead of being left out, and a report lists every page it cites.", "fix"],
    ],
    de: [
      ["Google KI-Modus", "Unterhaltungen aus dem KI-Modus der Google Suche werden mit Antworten, Tabellen, Code und Quellen gespeichert. AI Exporter liest nur den Tab, in dem du ihn öffnest, und fragt nach keiner neuen Berechtigung."],
      ["Gemini Enterprise", "Chats in Gemini Enterprise (enterprise.gemini.google.com, für Google Workspace) lassen sich einzeln aus dem geöffneten Chat speichern."],
      ["Gemini Deep Research", "Ein Rechercheplan wird mit seinen Schritten gespeichert, statt zu fehlen, und ein Bericht listet jede Seite auf, die er zitiert.", "fix"],
    ],
    es: [
      ["Modo IA de Google", "Las conversaciones del Modo IA de la Búsqueda de Google se guardan con sus respuestas, tablas, código y fuentes. AI Exporter solo lee la pestaña en la que lo abres y no pide ningún permiso nuevo."],
      ["Gemini Enterprise", "Los chats de Gemini Enterprise (enterprise.gemini.google.com, para Google Workspace) se pueden guardar, de uno en uno, desde el chat abierto."],
      ["Gemini Deep Research", "Un plan de investigación se guarda con sus pasos en lugar de omitirse, y un informe enumera todas las páginas que cita.", "fix"],
    ],
    fr: [
      ["Mode IA de Google", "Les fils du Mode IA de la recherche Google sont enregistrés avec leurs réponses, tableaux, code et sources. AI Exporter ne lit que l'onglet sur lequel vous l'ouvrez et ne demande aucune nouvelle autorisation."],
      ["Gemini Enterprise", "Les discussions de Gemini Enterprise (enterprise.gemini.google.com, pour Google Workspace) peuvent être enregistrées, une à la fois, depuis la discussion ouverte."],
      ["Gemini Deep Research", "Un plan de recherche est enregistré avec ses étapes au lieu d'être omis, et un rapport liste toutes les pages qu'il cite.", "fix"],
    ],
    hi: [
      ["Google AI मोड", "Google सर्च के AI मोड की बातचीत अब जवाबों, टेबल, कोड और स्रोतों के साथ सेव होती है। AI Exporter सिर्फ़ उसी टैब को पढ़ता है जिस पर आप उसे खोलते हैं, और कोई नई अनुमति नहीं माँगता।"],
      ["Gemini Enterprise", "Gemini Enterprise (enterprise.gemini.google.com, Google Workspace के लिए) की चैट अब खुली चैट से, एक-एक करके, सेव की जा सकती हैं।"],
      ["Gemini Deep Research", "रिसर्च प्लान अब छूटता नहीं, अपने चरणों के साथ सेव होता है, और रिपोर्ट में वे सभी पेज होते हैं जिनका वह हवाला देती है।", "fix"],
    ],
    id: [
      ["Mode AI Google", "Utas dari Mode AI di Google Penelusuran disimpan bersama jawaban, tabel, kode, dan sumbernya. AI Exporter hanya membaca tab tempat Anda membukanya, dan tidak meminta izin baru."],
      ["Gemini Enterprise", "Chat di Gemini Enterprise (enterprise.gemini.google.com, untuk Google Workspace) bisa disimpan satu per satu dari chat yang terbuka."],
      ["Gemini Deep Research", "Rencana riset disimpan beserta langkah-langkahnya, tidak lagi terlewat, dan laporan mencantumkan setiap halaman yang dikutipnya.", "fix"],
    ],
    it: [
      ["Modalità AI di Google", "Le conversazioni della Modalità AI della Ricerca Google vengono salvate con risposte, tabelle, codice e fonti. AI Exporter legge solo la scheda in cui lo apri e non chiede nessun nuovo permesso."],
      ["Gemini Enterprise", "Le chat di Gemini Enterprise (enterprise.gemini.google.com, per Google Workspace) si possono salvare, una alla volta, dalla chat aperta."],
      ["Gemini Deep Research", "Un piano di ricerca viene salvato con i suoi passaggi invece di mancare, e un report elenca tutte le pagine che cita.", "fix"],
    ],
    ja: [
      ["Google の AI モード", "Google 検索の AI モードのスレッドを、回答・表・コード・出典ごと保存できるようになりました。AI Exporter は開いたタブだけを読み取り、新しい権限は求めません。"],
      ["Gemini Enterprise", "Gemini Enterprise（enterprise.gemini.google.com、Google Workspace 向け）のチャットを、開いているチャットから 1 件ずつ保存できます。"],
      ["Gemini Deep Research", "リサーチ計画が省かれず、手順ごと保存されるようになりました。レポートには引用したすべてのページが一覧表示されます。", "fix"],
    ],
    ko: [
      ["Google AI 모드", "Google 검색 AI 모드의 대화를 답변, 표, 코드, 출처와 함께 저장할 수 있습니다. AI Exporter는 사용자가 연 탭만 읽고 새 권한을 요청하지 않습니다."],
      ["Gemini Enterprise", "Gemini Enterprise(enterprise.gemini.google.com, Google Workspace용)의 채팅을 열린 채팅에서 하나씩 저장할 수 있습니다."],
      ["Gemini Deep Research", "리서치 계획이 빠지지 않고 단계와 함께 저장되며, 보고서에 인용한 모든 페이지가 나열됩니다.", "fix"],
    ],
    pt: [
      ["Modo IA do Google", "As conversas do Modo IA da Pesquisa Google são salvas com respostas, tabelas, código e fontes. O AI Exporter lê só a aba em que você o abre e não pede nenhuma permissão nova."],
      ["Gemini Enterprise", "Os chats do Gemini Enterprise (enterprise.gemini.google.com, para o Google Workspace) podem ser salvos, um de cada vez, a partir do chat aberto."],
      ["Gemini Deep Research", "Um plano de pesquisa é salvo com suas etapas em vez de ficar de fora, e um relatório lista todas as páginas que cita.", "fix"],
    ],
    ru: [
      ["Режим ИИ в Google", "Беседы из режима ИИ в Google Поиске сохраняются с ответами, таблицами, кодом и источниками. AI Exporter читает только вкладку, на которой вы его открыли, и не просит новых разрешений."],
      ["Gemini Enterprise", "Чаты Gemini Enterprise (enterprise.gemini.google.com, для Google Workspace) можно сохранять по одному из открытого чата."],
      ["Gemini Deep Research", "План исследования сохраняется со всеми шагами, а не пропадает, а в отчёте перечислены все страницы, на которые он ссылается.", "fix"],
    ],
    tr: [
      ["Google Yapay Zeka Modu", "Google Arama'daki Yapay Zeka Modu sohbetleri yanıtları, tabloları, kodu ve kaynaklarıyla kaydedilir. AI Exporter yalnızca açtığınız sekmeyi okur ve yeni bir izin istemez."],
      ["Gemini Enterprise", "Gemini Enterprise (enterprise.gemini.google.com, Google Workspace için) sohbetleri açık sohbetten tek tek kaydedilebilir."],
      ["Gemini Deep Research", "Araştırma planı atlanmak yerine adımlarıyla kaydedilir ve rapor, alıntıladığı tüm sayfaları listeler.", "fix"],
    ],
    zh: [
      ["Google AI 模式", "Google 搜索 AI 模式中的对话可连同回答、表格、代码和来源一起保存。AI Exporter 只读取你打开它的那个标签页，不需要任何新权限。"],
      ["Gemini Enterprise", "Gemini Enterprise（enterprise.gemini.google.com，面向 Google Workspace）中的聊天可以从打开的聊天中逐个保存。"],
      ["Gemini Deep Research", "研究计划会连同步骤一起保存，不再遗漏；报告会列出它引用的所有网页。", "fix"],
    ],
  },
  "3.4.0": {
    en: [
      ["Patch notes", "Settings has a new Patch notes section: what's new and what's fixed in every version of AI Exporter, from the first one."],
    ],
    de: [
      ["Versionshinweise", "In den Einstellungen gibt es den neuen Bereich Versionshinweise: was in jeder Version von AI Exporter neu ist und was behoben wurde, von der ersten an."],
    ],
    es: [
      ["Notas de la versión", "Ajustes tiene una nueva sección Notas de la versión: qué hay de nuevo y qué se ha corregido en cada versión de AI Exporter, desde la primera."],
    ],
    fr: [
      ["Notes de version", "Les Paramètres ont une nouvelle section Notes de version : les nouveautés et les corrections de chaque version d'AI Exporter, depuis la première."],
    ],
    hi: [
      ["पैच नोट्स", "सेटिंग्स में नया पैच नोट्स सेक्शन है: AI Exporter के हर वर्ज़न में क्या नया आया और क्या ठीक हुआ, पहले वर्ज़न से।"],
    ],
    id: [
      ["Catatan rilis", "Pengaturan punya bagian Catatan rilis baru: apa yang baru dan apa yang diperbaiki di setiap versi AI Exporter, sejak versi pertama."],
    ],
    it: [
      ["Note di rilascio", "Le Impostazioni hanno una nuova sezione Note di rilascio: le novità e le correzioni di ogni versione di AI Exporter, dalla prima."],
    ],
    ja: [
      ["更新履歴", "設定に新しい「更新履歴」セクションができました。AI Exporter の最初のバージョンから、各バージョンの新機能と修正を確認できます。"],
    ],
    ko: [
      ["패치 노트", "설정에 새 패치 노트 섹션이 생겼습니다. AI Exporter의 첫 버전부터 모든 버전의 새 기능과 수정 사항을 볼 수 있습니다."],
    ],
    pt: [
      ["Notas da versão", "Configurações tem uma nova seção Notas da versão: o que há de novo e o que foi corrigido em cada versão do AI Exporter, desde a primeira."],
    ],
    ru: [
      ["Список изменений", "В настройках появился раздел «Список изменений»: что нового и что исправлено в каждой версии AI Exporter, начиная с первой."],
    ],
    tr: [
      ["Sürüm notları", "Ayarlar'da yeni bir Sürüm notları bölümü var: AI Exporter'ın ilk sürümünden bu yana her sürümdeki yenilikler ve düzeltmeler."],
    ],
    zh: [
      ["更新日志", "设置中新增“更新日志”部分：从第一个版本起，AI Exporter 每个版本的新功能和修复。"],
    ],
  },
  "3.3.1": {
    en: [
      ["Long ChatGPT chats", "Long ChatGPT chats no longer stop with \"page bridge timed out\" when ChatGPT is slow. AI Exporter now waits longer and loads a very long chat in smaller parts.", "fix"],
    ],
    de: [
      ["Lange ChatGPT-Chats", "Lange ChatGPT-Chats brechen nicht mehr mit „page bridge timed out“ ab, wenn ChatGPT langsam ist. AI Exporter wartet jetzt länger und lädt einen sehr langen Chat in kleineren Teilen.", "fix"],
    ],
    es: [
      ["Chats largos de ChatGPT", "Los chats largos de ChatGPT ya no se detienen con «page bridge timed out» cuando ChatGPT va lento. AI Exporter ahora espera más y carga un chat muy largo en partes más pequeñas.", "fix"],
    ],
    fr: [
      ["Longues conversations ChatGPT", "Les longues conversations ChatGPT ne s'arrêtent plus sur « page bridge timed out » quand ChatGPT est lent. AI Exporter attend désormais plus longtemps et charge une très longue conversation en plus petites parties.", "fix"],
    ],
    hi: [
      ["लंबी ChatGPT चैट", "ChatGPT धीमा होने पर लंबी ChatGPT चैट अब \"page bridge timed out\" के साथ नहीं रुकतीं। AI Exporter अब ज़्यादा देर इंतज़ार करता है और बहुत लंबी चैट को छोटे हिस्सों में लोड करता है।", "fix"],
    ],
    id: [
      ["Obrolan ChatGPT yang panjang", "Obrolan ChatGPT yang panjang tidak lagi berhenti dengan \"page bridge timed out\" saat ChatGPT lambat. AI Exporter sekarang menunggu lebih lama dan memuat obrolan yang sangat panjang dalam bagian-bagian yang lebih kecil.", "fix"],
    ],
    it: [
      ["Chat lunghe di ChatGPT", "Le chat lunghe di ChatGPT non si fermano più con «page bridge timed out» quando ChatGPT è lento. AI Exporter ora aspetta di più e carica una chat molto lunga in parti più piccole.", "fix"],
    ],
    ja: [
      ["長い ChatGPT チャット", "ChatGPT の応答が遅いときでも、長い ChatGPT チャットが「page bridge timed out」で止まらなくなりました。AI Exporter は以前より長く待ち、とても長いチャットは小さく分けて読み込みます。", "fix"],
    ],
    ko: [
      ["긴 ChatGPT 채팅", "ChatGPT가 느릴 때 긴 ChatGPT 채팅이 더 이상 \"page bridge timed out\"으로 멈추지 않습니다. 이제 AI Exporter가 더 오래 기다리고, 아주 긴 채팅은 작은 부분으로 나눠 불러옵니다.", "fix"],
    ],
    pt: [
      ["Chats longos do ChatGPT", "Chats longos do ChatGPT não param mais com \"page bridge timed out\" quando o ChatGPT está lento. O AI Exporter agora espera mais e carrega um chat muito longo em partes menores.", "fix"],
    ],
    ru: [
      ["Длинные чаты ChatGPT", "Длинные чаты ChatGPT больше не обрываются с ошибкой «page bridge timed out», когда ChatGPT работает медленно. AI Exporter теперь ждёт дольше и загружает очень длинный чат небольшими частями.", "fix"],
    ],
    tr: [
      ["Uzun ChatGPT sohbetleri", "Uzun ChatGPT sohbetleri, ChatGPT yavaş olduğunda artık \"page bridge timed out\" hatasıyla durmuyor. AI Exporter artık daha uzun bekliyor ve çok uzun bir sohbeti daha küçük parçalar hâlinde yüklüyor.", "fix"],
    ],
    zh: [
      ["较长的 ChatGPT 聊天", "ChatGPT 响应较慢时，较长的 ChatGPT 聊天不再因“page bridge timed out”而中断。AI Exporter 现在会等待更久，并把很长的聊天分成更小的部分加载。", "fix"],
    ],
  },
  "3.3.0": {
    en: [
      ["Google Drive", "Save a chat into your Google Drive as a Google Doc you can edit, or as a file. Saving the same chat again updates its Doc, and shared drives work too. Connect your Google account in Settings > Google Drive."],
      ["Backup to Google Drive", "Automatic backup can keep each chat as a Google Doc in your Drive, updated when the chat goes on: all your chats, or only the ones you choose in the popup."],
    ],
    de: [
      ["Google Drive", "Speichere einen Chat als bearbeitbares Google-Dokument oder als Datei in deinem Google Drive. Speicherst du denselben Chat erneut, wird sein Dokument aktualisiert, auch in geteilten Ablagen. Verbinde dein Google-Konto unter Einstellungen > Google Drive."],
      ["Sicherung in Google Drive", "Die automatische Sicherung kann jeden Chat als Google-Dokument in deinem Drive ablegen und aktualisiert es, wenn der Chat weitergeht: alle Chats oder nur die, die du im Popup auswählst."],
    ],
    es: [
      ["Google Drive", "Guarda un chat en tu Google Drive como un documento de Google editable o como archivo. Si guardas el mismo chat otra vez, se actualiza su documento, también en unidades compartidas. Conecta tu cuenta de Google en Ajustes > Google Drive."],
      ["Copia de seguridad en Google Drive", "La copia de seguridad automática puede guardar cada chat como un documento de Google en tu Drive y lo actualiza cuando el chat continúa: todos tus chats o solo los que elijas en la ventana emergente."],
    ],
    fr: [
      ["Google Drive", "Enregistrez une conversation dans votre Google Drive sous forme de document Google modifiable ou de fichier. Enregistrer de nouveau la même conversation met à jour son document, y compris dans un Drive partagé. Connectez votre compte Google dans Paramètres > Google Drive."],
      ["Sauvegarde dans Google Drive", "La sauvegarde automatique peut garder chaque conversation dans un document Google de votre Drive, mis à jour quand la conversation continue : toutes vos conversations, ou seulement celles que vous choisissez dans la fenêtre d'AI Exporter."],
    ],
    hi: [
      ["Google Drive", "किसी चैट को अपने Google Drive में बदलने लायक Google Doc या फ़ाइल के रूप में सेव करें। उसी चैट को फिर से सेव करने पर उसका Doc अपडेट होता है, शेयर की गई ड्राइव में भी। सेटिंग्स > Google Drive में अपना Google खाता जोड़ें।"],
      ["Google Drive में बैकअप", "अपने-आप बैकअप हर चैट को आपके Drive में एक Google Doc के रूप में रख सकता है और चैट आगे बढ़ने पर उसे अपडेट करता है: सभी चैट, या सिर्फ़ वे जो आप पॉपअप में चुनें।"],
    ],
    id: [
      ["Google Drive", "Simpan obrolan ke Google Drive Anda sebagai Google Dokumen yang bisa diedit, atau sebagai file. Menyimpan obrolan yang sama lagi memperbarui dokumennya, juga di drive bersama. Hubungkan akun Google Anda di Pengaturan > Google Drive."],
      ["Cadangan ke Google Drive", "Pencadangan otomatis dapat menyimpan setiap obrolan sebagai Google Dokumen di Drive Anda dan memperbaruinya saat obrolan berlanjut: semua obrolan, atau hanya yang Anda pilih di popup."],
    ],
    it: [
      ["Google Drive", "Salva una chat nel tuo Google Drive come documento Google modificabile o come file. Se salvi di nuovo la stessa chat, il suo documento viene aggiornato, anche nei Drive condivisi. Collega il tuo account Google in Impostazioni > Google Drive."],
      ["Backup su Google Drive", "Il backup automatico può tenere ogni chat come documento Google nel tuo Drive e lo aggiorna quando la chat continua: tutte le chat o solo quelle che scegli nel popup."],
    ],
    ja: [
      ["Google ドライブ", "チャットを編集できる Google ドキュメントまたはファイルとして Google ドライブに保存できます。同じチャットをもう一度保存すると、そのドキュメントが更新されます。共有ドライブにも対応しています。設定 > Google ドライブで Google アカウントを接続してください。"],
      ["Google ドライブへのバックアップ", "自動バックアップで各チャットを Google ドライブの Google ドキュメントとして保存し、チャットが続くと更新します。すべてのチャット、またはポップアップで選んだチャットだけを対象にできます。"],
    ],
    ko: [
      ["Google 드라이브", "채팅을 편집할 수 있는 Google 문서나 파일로 Google 드라이브에 저장하세요. 같은 채팅을 다시 저장하면 그 문서가 업데이트되며, 공유 드라이브에서도 됩니다. 설정 > Google 드라이브에서 Google 계정을 연결하세요."],
      ["Google 드라이브에 백업", "자동 백업이 각 채팅을 드라이브의 Google 문서로 보관하고, 채팅이 이어지면 업데이트합니다. 모든 채팅 또는 팝업에서 고른 채팅만 백업할 수 있습니다."],
    ],
    pt: [
      ["Google Drive", "Salve um chat no seu Google Drive como um documento Google editável ou como arquivo. Salvar o mesmo chat de novo atualiza o documento dele, também em drives compartilhados. Conecte sua conta Google em Configurações > Google Drive."],
      ["Backup no Google Drive", "O backup automático pode manter cada chat como um documento Google no seu Drive e o atualiza quando o chat continua: todos os chats ou só os que você escolher no popup."],
    ],
    ru: [
      ["Google Диск", "Сохраняйте чат на свой Google Диск как редактируемый Google Документ или как файл. Повторное сохранение того же чата обновляет его документ, в том числе на общих дисках. Подключите аккаунт Google в разделе Настройки > Google Диск."],
      ["Резервное копирование на Google Диск", "Автоматическое резервное копирование может хранить каждый чат как Google Документ на вашем Диске и обновляет его, когда чат продолжается: все чаты или только выбранные во всплывающем окне."],
    ],
    tr: [
      ["Google Drive", "Bir sohbeti Google Drive'ınıza düzenlenebilir bir Google Dokümanı ya da dosya olarak kaydedin. Aynı sohbeti tekrar kaydetmek dokümanını günceller; ortak drive'larda da çalışır. Google hesabınızı Ayarlar > Google Drive'da bağlayın."],
      ["Google Drive'a yedekleme", "Otomatik yedekleme her sohbeti Drive'ınızda bir Google Dokümanı olarak tutabilir ve sohbet devam ettiğinde günceller: tüm sohbetler ya da yalnızca açılır pencerede seçtikleriniz."],
    ],
    zh: [
      ["Google 云端硬盘", "把聊天保存到你的 Google 云端硬盘，作为可编辑的 Google 文档或文件。再次保存同一个聊天会更新它的文档，共享云端硬盘也可以使用。在 设置 > Google 云端硬盘 中连接你的 Google 账号。"],
      ["备份到 Google 云端硬盘", "自动备份可以把每个聊天保存为云端硬盘中的 Google 文档，聊天继续时会更新它：所有聊天，或只备份你在弹出窗口中选择的聊天。"],
    ],
  },
  "3.2.0": {
    en: [
      ["Files you uploaded", "Files you uploaded to ChatGPT (any file) or Claude (PDF and text files) are saved with the export, in an “attachments” folder, and the chat links to them. Turn on Settings > Include pictures."],
      ["Collection", "Press “Add to collection” in chats from any AI, then save them all as one PDF, Word or Markdown file with a table of contents."],
      ["Deep research", "Deep research reports from ChatGPT and Research reports from Claude are exported in full, with their sources."],
      ["Clickable links", "Links, email addresses and citation numbers are clickable in Word and PDF files."],
      ["Drime Cloud", "Connect your Drime Cloud account in Settings and every file you save is uploaded there too."],
      ["What's new window", "After each update, a small window shows what changed in that version. You can turn it off there."],
      ["Gemini pictures", "Pictures you uploaded to Gemini are saved again. Settings > Include pictures asks once for access to Google's image server.", "fix"],
      ["Many small fixes", "A ChatGPT export no longer stops on an empty message, CSV cells that start like a formula stay text, numbered lists keep their numbers, and wide tables fit in picture exports.", "fix"],
    ],
    de: [
      ["Hochgeladene Dateien", "Dateien, die du in ChatGPT (jede Datei) oder Claude (PDF- und Textdateien) hochgeladen hast, werden mit dem Export in einem Ordner „attachments“ gespeichert, und der Chat verlinkt sie. Schalte Einstellungen > Bilder einschließen ein."],
      ["Sammlung", "Drücke in Chats beliebiger KIs auf „Zur Sammlung hinzufügen“ und speichere sie dann zusammen als eine PDF-, Word- oder Markdown-Datei mit Inhaltsverzeichnis."],
      ["Deep Research", "Deep-Research-Berichte aus ChatGPT und Research-Berichte aus Claude werden vollständig exportiert, mit ihren Quellen."],
      ["Klickbare Links", "Links, E-Mail-Adressen und Quellennummern sind in Word- und PDF-Dateien anklickbar."],
      ["Drime Cloud", "Verbinde dein Drime-Cloud-Konto in den Einstellungen, und jede gespeicherte Datei wird auch dorthin hochgeladen."],
      ["Fenster „Neu in AI Exporter“", "Nach jedem Update zeigt ein kleines Fenster, was sich in dieser Version geändert hat. Du kannst es dort ausschalten."],
      ["Gemini-Bilder", "Bilder, die du in Gemini hochgeladen hast, werden wieder gespeichert. Einstellungen > Bilder einschließen fragt einmal nach Zugriff auf Googles Bildserver.", "fix"],
      ["Viele kleine Korrekturen", "Ein ChatGPT-Export bricht bei einer leeren Nachricht nicht mehr ab, CSV-Zellen, die wie eine Formel beginnen, bleiben Text, nummerierte Listen behalten ihre Nummern, und breite Tabellen passen in Bild-Exporte.", "fix"],
    ],
    es: [
      ["Archivos que subiste", "Los archivos que subiste a ChatGPT (cualquier archivo) o a Claude (PDF y archivos de texto) se guardan con la exportación, en una carpeta «attachments», y el chat enlaza a ellos. Activa Ajustes > Incluir imágenes."],
      ["Colección", "Pulsa «Añadir a la colección» en chats de cualquier IA y después guárdalos todos como un solo archivo PDF, Word o Markdown con índice."],
      ["Deep research", "Los informes de Deep research de ChatGPT y los informes de Research de Claude se exportan completos, con sus fuentes."],
      ["Enlaces clicables", "Los enlaces, las direcciones de correo y los números de cita se pueden pulsar en los archivos Word y PDF."],
      ["Drime Cloud", "Conecta tu cuenta de Drime Cloud en Ajustes y cada archivo que guardes también se subirá allí."],
      ["Ventana de novedades", "Después de cada actualización, una pequeña ventana muestra qué cambió en esa versión. Puedes desactivarla ahí mismo."],
      ["Imágenes de Gemini", "Las imágenes que subiste a Gemini se vuelven a guardar. Ajustes > Incluir imágenes pide una vez acceso al servidor de imágenes de Google.", "fix"],
      ["Muchas pequeñas correcciones", "Una exportación de ChatGPT ya no se detiene en un mensaje vacío, las celdas CSV que empiezan como una fórmula siguen siendo texto, las listas numeradas conservan sus números y las tablas anchas caben en las exportaciones de imagen.", "fix"],
    ],
    fr: [
      ["Fichiers envoyés", "Les fichiers envoyés à ChatGPT (tout fichier) ou à Claude (PDF et fichiers texte) sont enregistrés avec l'export, dans un dossier « attachments », et la conversation renvoie vers eux. Activez Paramètres > Inclure les images."],
      ["Collection", "Cliquez sur « Ajouter à la collection » dans des conversations de n'importe quelle IA, puis enregistrez-les ensemble dans un seul fichier PDF, Word ou Markdown avec table des matières."],
      ["Deep research", "Les rapports Deep research de ChatGPT et les rapports Research de Claude sont exportés en entier, avec leurs sources."],
      ["Liens cliquables", "Les liens, les adresses e-mail et les numéros de citation sont cliquables dans les fichiers Word et PDF."],
      ["Drime Cloud", "Connectez votre compte Drime Cloud dans les Paramètres et chaque fichier enregistré y est aussi envoyé."],
      ["Fenêtre des nouveautés", "Après chaque mise à jour, une petite fenêtre montre ce qui a changé dans cette version. Vous pouvez la désactiver depuis cette fenêtre."],
      ["Images de Gemini", "Les images envoyées à Gemini sont de nouveau enregistrées. Paramètres > Inclure les images demande une fois l'accès au serveur d'images de Google.", "fix"],
      ["Nombreuses petites corrections", "Un export ChatGPT ne s'arrête plus sur un message vide, les cellules CSV qui commencent comme une formule restent du texte, les listes numérotées gardent leurs numéros et les tableaux larges tiennent dans les exports en image.", "fix"],
    ],
    hi: [
      ["आपकी अपलोड की गई फ़ाइलें", "ChatGPT (कोई भी फ़ाइल) या Claude (PDF और टेक्स्ट फ़ाइलें) में अपलोड की गई फ़ाइलें एक्सपोर्ट के साथ “attachments” फ़ोल्डर में सेव होती हैं, और चैट में उनके लिंक होते हैं। सेटिंग्स > तस्वीरें शामिल करें चालू करें।"],
      ["संग्रह", "किसी भी AI की चैट में “संग्रह में जोड़ें” दबाएँ, फिर उन सबको विषय-सूची के साथ एक PDF, Word या Markdown फ़ाइल में सेव करें।"],
      ["Deep research", "ChatGPT की Deep research रिपोर्ट और Claude की Research रिपोर्ट अपने स्रोतों के साथ पूरी एक्सपोर्ट होती हैं।"],
      ["क्लिक करने लायक लिंक", "Word और PDF फ़ाइलों में लिंक, ईमेल पते और उद्धरण संख्याएँ क्लिक की जा सकती हैं।"],
      ["Drime Cloud", "सेटिंग्स में अपना Drime Cloud खाता जोड़ें, फिर आपकी सेव की गई हर फ़ाइल वहाँ भी अपलोड होगी।"],
      ["नया क्या है विंडो", "हर अपडेट के बाद एक छोटी विंडो बताती है कि उस वर्ज़न में क्या बदला। आप उसे वहीं बंद कर सकते हैं।"],
      ["Gemini की तस्वीरें", "Gemini में अपलोड की गई तस्वीरें फिर से सेव होती हैं। सेटिंग्स > तस्वीरें शामिल करें एक बार Google के इमेज सर्वर की अनुमति माँगता है।", "fix"],
      ["कई छोटे सुधार", "ChatGPT एक्सपोर्ट अब किसी खाली मैसेज पर नहीं रुकता, फ़ॉर्मूले की तरह शुरू होने वाली CSV सेल टेक्स्ट ही रहती हैं, क्रमांकित सूचियाँ अपने नंबर रखती हैं, और चौड़ी टेबल तस्वीर एक्सपोर्ट में पूरी आती हैं।", "fix"],
    ],
    id: [
      ["File yang Anda unggah", "File yang Anda unggah ke ChatGPT (file apa pun) atau Claude (PDF dan file teks) disimpan bersama ekspor, di folder “attachments”, dan obrolan menautkannya. Aktifkan Pengaturan > Sertakan gambar."],
      ["Koleksi", "Tekan “Tambahkan ke koleksi” di obrolan dari AI mana pun, lalu simpan semuanya sebagai satu file PDF, Word, atau Markdown dengan daftar isi."],
      ["Deep research", "Laporan Deep research dari ChatGPT dan laporan Research dari Claude diekspor lengkap, beserta sumbernya."],
      ["Tautan yang bisa diklik", "Tautan, alamat email, dan nomor kutipan bisa diklik di file Word dan PDF."],
      ["Drime Cloud", "Hubungkan akun Drime Cloud Anda di Pengaturan, dan setiap file yang Anda simpan juga diunggah ke sana."],
      ["Jendela Yang baru", "Setelah setiap pembaruan, jendela kecil menunjukkan apa yang berubah di versi itu. Anda bisa mematikannya di sana."],
      ["Gambar Gemini", "Gambar yang Anda unggah ke Gemini kembali tersimpan. Pengaturan > Sertakan gambar meminta akses ke server gambar Google satu kali.", "fix"],
      ["Banyak perbaikan kecil", "Ekspor ChatGPT tidak lagi berhenti di pesan kosong, sel CSV yang diawali seperti rumus tetap berupa teks, daftar bernomor tetap memiliki nomornya, dan tabel lebar muat dalam ekspor gambar.", "fix"],
    ],
    it: [
      ["File caricati", "I file caricati in ChatGPT (qualsiasi file) o in Claude (PDF e file di testo) vengono salvati con l'esportazione, in una cartella “attachments”, e la chat li collega. Attiva Impostazioni > Includi le immagini."],
      ["Raccolta", "Premi “Aggiungi alla raccolta” in chat di qualsiasi IA, poi salvale tutte in un unico file PDF, Word o Markdown con indice."],
      ["Deep research", "I report Deep research di ChatGPT e i report Research di Claude vengono esportati per intero, con le loro fonti."],
      ["Link cliccabili", "Link, indirizzi email e numeri delle citazioni sono cliccabili nei file Word e PDF."],
      ["Drime Cloud", "Collega il tuo account Drime Cloud nelle Impostazioni e ogni file che salvi viene caricato anche lì."],
      ["Finestra delle novità", "Dopo ogni aggiornamento, una piccola finestra mostra cosa è cambiato in quella versione. Puoi disattivarla lì."],
      ["Immagini di Gemini", "Le immagini caricate in Gemini vengono di nuovo salvate. Impostazioni > Includi le immagini chiede una volta l'accesso al server delle immagini di Google.", "fix"],
      ["Molte piccole correzioni", "Un'esportazione di ChatGPT non si ferma più su un messaggio vuoto, le celle CSV che iniziano come una formula restano testo, gli elenchi numerati mantengono i numeri e le tabelle larghe entrano nelle esportazioni come immagine.", "fix"],
    ],
    ja: [
      ["アップロードしたファイル", "ChatGPT（どのファイルでも）や Claude（PDF とテキストファイル）にアップロードしたファイルが、エクスポートと一緒に「attachments」フォルダに保存され、チャットからリンクされます。設定 > 画像を含める をオンにしてください。"],
      ["コレクション", "どの AI のチャットでも「コレクションに追加」を押し、目次付きの 1 つの PDF、Word、Markdown ファイルにまとめて保存できます。"],
      ["Deep research", "ChatGPT の Deep research レポートと Claude の Research レポートが、出典付きで全文エクスポートされます。"],
      ["クリックできるリンク", "Word と PDF ファイルで、リンク、メールアドレス、引用番号をクリックできます。"],
      ["Drime Cloud", "設定で Drime Cloud アカウントを接続すると、保存したファイルがすべてそこにもアップロードされます。"],
      ["新機能のお知らせ", "更新のたびに、そのバージョンの変更点を小さなウィンドウでお知らせします。そのウィンドウでオフにできます。"],
      ["Gemini の画像", "Gemini にアップロードした画像が再び保存されます。設定 > 画像を含める で、Google の画像サーバーへのアクセスを一度だけ求められます。", "fix"],
      ["細かな修正", "ChatGPT のエクスポートが空のメッセージで止まらなくなりました。数式のように始まる CSV のセルはテキストのまま保存され、番号付きリストは番号を保ち、幅の広い表も画像エクスポートに収まります。", "fix"],
    ],
    ko: [
      ["올린 파일", "ChatGPT(모든 파일)나 Claude(PDF와 텍스트 파일)에 올린 파일이 내보내기와 함께 “attachments” 폴더에 저장되고, 채팅에서 링크로 연결됩니다. 설정 > 그림 포함을 켜세요."],
      ["컬렉션", "어떤 AI의 채팅에서든 “컬렉션에 추가”를 누른 다음, 모두 목차가 있는 PDF, Word 또는 Markdown 파일 하나로 저장하세요."],
      ["Deep research", "ChatGPT의 Deep research 보고서와 Claude의 Research 보고서가 출처와 함께 전부 내보내집니다."],
      ["클릭할 수 있는 링크", "Word와 PDF 파일에서 링크, 이메일 주소, 인용 번호를 클릭할 수 있습니다."],
      ["Drime Cloud", "설정에서 Drime Cloud 계정을 연결하면 저장하는 모든 파일이 그곳에도 올라갑니다."],
      ["새로운 기능 창", "업데이트할 때마다 작은 창에 그 버전에서 바뀐 점이 표시됩니다. 그 창에서 끌 수 있습니다."],
      ["Gemini 그림", "Gemini에 올린 그림이 다시 저장됩니다. 설정 > 그림 포함에서 Google 이미지 서버 접근 권한을 한 번 요청합니다.", "fix"],
      ["여러 작은 수정", "ChatGPT 내보내기가 빈 메시지에서 더 이상 멈추지 않고, 수식처럼 시작하는 CSV 셀은 텍스트로 유지되며, 번호 목록은 번호를 유지하고, 넓은 표도 그림 내보내기에 다 들어갑니다.", "fix"],
    ],
    pt: [
      ["Arquivos que você enviou", "Os arquivos que você enviou ao ChatGPT (qualquer arquivo) ou ao Claude (PDF e arquivos de texto) são salvos com a exportação, em uma pasta “attachments”, e a conversa tem links para eles. Ative Configurações > Incluir imagens."],
      ["Coleção", "Toque em “Adicionar à coleção” em conversas de qualquer IA e depois salve todas como um único arquivo PDF, Word ou Markdown com sumário."],
      ["Deep research", "Os relatórios de Deep research do ChatGPT e os relatórios de Research do Claude são exportados por completo, com suas fontes."],
      ["Links clicáveis", "Links, endereços de e-mail e números de citação são clicáveis nos arquivos Word e PDF."],
      ["Drime Cloud", "Conecte sua conta do Drime Cloud em Configurações e cada arquivo que você salvar também será enviado para lá."],
      ["Janela de novidades", "Depois de cada atualização, uma pequena janela mostra o que mudou nessa versão. Você pode desativá-la nela mesma."],
      ["Imagens do Gemini", "As imagens que você enviou ao Gemini voltam a ser salvas. Configurações > Incluir imagens pede uma vez acesso ao servidor de imagens do Google.", "fix"],
      ["Muitas pequenas correções", "Uma exportação do ChatGPT não para mais em uma mensagem vazia, células CSV que começam como uma fórmula continuam como texto, listas numeradas mantêm seus números e tabelas largas cabem nas exportações de imagem.", "fix"],
    ],
    ru: [
      ["Загруженные файлы", "Файлы, загруженные в ChatGPT (любые) или в Claude (PDF и текстовые), сохраняются вместе с экспортом в папку «attachments», и чат ссылается на них. Включите Настройки > Добавлять изображения."],
      ["Коллекция", "Нажмите «Добавить в коллекцию» в чатах любых ИИ, а затем сохраните их все одним файлом PDF, Word или Markdown с оглавлением."],
      ["Deep research", "Отчёты Deep research из ChatGPT и отчёты Research из Claude экспортируются полностью, вместе с источниками."],
      ["Кликабельные ссылки", "Ссылки, адреса электронной почты и номера цитат кликабельны в файлах Word и PDF."],
      ["Drime Cloud", "Подключите аккаунт Drime Cloud в настройках, и каждый сохранённый файл будет загружаться и туда."],
      ["Окно «Что нового»", "После каждого обновления небольшое окно показывает, что изменилось в этой версии. Его можно отключить прямо там."],
      ["Изображения из Gemini", "Изображения, загруженные в Gemini, снова сохраняются. Настройки > Добавлять изображения один раз запросит доступ к серверу изображений Google.", "fix"],
      ["Много мелких исправлений", "Экспорт ChatGPT больше не останавливается на пустом сообщении, ячейки CSV, начинающиеся как формула, остаются текстом, нумерованные списки сохраняют номера, а широкие таблицы помещаются в экспорт картинкой.", "fix"],
    ],
    tr: [
      ["Yüklediğiniz dosyalar", "ChatGPT'ye (her tür dosya) veya Claude'a (PDF ve metin dosyaları) yüklediğiniz dosyalar dışa aktarmayla birlikte bir “attachments” klasörüne kaydedilir ve sohbet bunlara bağlantı verir. Ayarlar > Görselleri dahil et seçeneğini açın."],
      ["Koleksiyon", "Herhangi bir yapay zekâdaki sohbetlerde “Koleksiyona ekle”ye basın, sonra hepsini içindekiler tablosu olan tek bir PDF, Word veya Markdown dosyası olarak kaydedin."],
      ["Deep research", "ChatGPT'nin Deep research raporları ve Claude'un Research raporları kaynaklarıyla birlikte eksiksiz dışa aktarılır."],
      ["Tıklanabilir bağlantılar", "Word ve PDF dosyalarında bağlantılar, e-posta adresleri ve alıntı numaraları tıklanabilir."],
      ["Drime Cloud", "Ayarlar'da Drime Cloud hesabınızı bağlayın; kaydettiğiniz her dosya oraya da yüklenir."],
      ["Yenilikler penceresi", "Her güncellemeden sonra küçük bir pencere o sürümde nelerin değiştiğini gösterir. Oradan kapatabilirsiniz."],
      ["Gemini görselleri", "Gemini'ye yüklediğiniz görseller yeniden kaydediliyor. Ayarlar > Görselleri dahil et, Google'ın görsel sunucusu için bir kez izin ister.", "fix"],
      ["Birçok küçük düzeltme", "ChatGPT dışa aktarımı artık boş bir mesajda durmuyor, formül gibi başlayan CSV hücreleri metin olarak kalıyor, numaralı listeler numaralarını koruyor ve geniş tablolar görsel dışa aktarımlara sığıyor.", "fix"],
    ],
    zh: [
      ["你上传的文件", "你上传到 ChatGPT（任何文件）或 Claude（PDF 和文本文件）的文件会随导出一起保存在“attachments”文件夹中，聊天中会链接到它们。请打开 设置 > 包含图片。"],
      ["合集", "在任意 AI 的聊天中点“添加到合集”，然后把它们一起保存为一个带目录的 PDF、Word 或 Markdown 文件。"],
      ["Deep research", "ChatGPT 的 Deep research 报告和 Claude 的 Research 报告会完整导出，并附上来源。"],
      ["可点击的链接", "Word 和 PDF 文件中的链接、电子邮件地址和引用编号都可以点击。"],
      ["Drime Cloud", "在设置中连接你的 Drime Cloud 账号，你保存的每个文件也会上传到那里。"],
      ["新功能窗口", "每次更新后，一个小窗口会显示该版本的变化。你可以在窗口中把它关掉。"],
      ["Gemini 图片", "你上传到 Gemini 的图片又能保存了。设置 > 包含图片 会请求一次访问 Google 图片服务器的权限。", "fix"],
      ["多项小修复", "ChatGPT 导出不再因空消息而中断；以公式开头的 CSV 单元格保持为文本；编号列表保留编号；宽表格在图片导出中也能完整显示。", "fix"],
    ],
  },
  "3.1.2": {
    en: [
      ["File names with a download manager", "Files get their real names even with a download manager such as Free Download Manager installed.", "fix"],
      ["Kimi on www.kimi.ai", "Kimi chats can be saved from www.kimi.ai too, for international accounts."],
      ["Chats ending in a question", "A ChatGPT chat that ends in a question with no answer is saved in full, and the answer to a question that is only a picture is kept.", "fix"],
    ],
    de: [
      ["Dateinamen mit Download-Manager", "Dateien bekommen ihren richtigen Namen, auch wenn ein Download-Manager wie Free Download Manager installiert ist.", "fix"],
      ["Kimi auf www.kimi.ai", "Kimi-Chats lassen sich auch von www.kimi.ai speichern, für internationale Konten."],
      ["Chats, die mit einer Frage enden", "Ein ChatGPT-Chat, der mit einer unbeantworteten Frage endet, wird vollständig gespeichert, und die Antwort auf eine Frage, die nur aus einem Bild besteht, bleibt erhalten.", "fix"],
    ],
    es: [
      ["Nombres de archivo con un gestor de descargas", "Los archivos reciben su nombre real aunque tengas instalado un gestor de descargas como Free Download Manager.", "fix"],
      ["Kimi en www.kimi.ai", "Los chats de Kimi también se pueden guardar desde www.kimi.ai, para cuentas internacionales."],
      ["Chats que terminan en una pregunta", "Un chat de ChatGPT que termina en una pregunta sin respuesta se guarda completo, y se conserva la respuesta a una pregunta que es solo una imagen.", "fix"],
    ],
    fr: [
      ["Noms de fichiers avec un gestionnaire de téléchargement", "Les fichiers gardent leur vrai nom, même avec un gestionnaire de téléchargement comme Free Download Manager installé.", "fix"],
      ["Kimi sur www.kimi.ai", "Les conversations Kimi peuvent aussi être enregistrées depuis www.kimi.ai, pour les comptes internationaux."],
      ["Conversations qui finissent par une question", "Une conversation ChatGPT qui se termine par une question sans réponse est enregistrée en entier, et la réponse à une question qui n'est qu'une image est conservée.", "fix"],
    ],
    hi: [
      ["डाउनलोड मैनेजर के साथ फ़ाइलों के नाम", "Free Download Manager जैसा डाउनलोड मैनेजर इंस्टॉल होने पर भी फ़ाइलों को उनका असली नाम मिलता है।", "fix"],
      ["www.kimi.ai पर Kimi", "अंतरराष्ट्रीय खातों के लिए Kimi की चैट www.kimi.ai से भी सेव की जा सकती हैं।"],
      ["सवाल पर ख़त्म होने वाली चैट", "बिना जवाब वाले सवाल पर ख़त्म होने वाली ChatGPT चैट पूरी सेव होती है, और सिर्फ़ तस्वीर वाले सवाल का जवाब भी रहता है।", "fix"],
    ],
    id: [
      ["Nama file dengan pengelola unduhan", "File mendapat nama aslinya meskipun pengelola unduhan seperti Free Download Manager terpasang.", "fix"],
      ["Kimi di www.kimi.ai", "Obrolan Kimi juga bisa disimpan dari www.kimi.ai, untuk akun internasional."],
      ["Obrolan yang berakhir dengan pertanyaan", "Obrolan ChatGPT yang berakhir dengan pertanyaan tanpa jawaban disimpan lengkap, dan jawaban atas pertanyaan yang hanya berupa gambar tetap ada.", "fix"],
    ],
    it: [
      ["Nomi dei file con un download manager", "I file hanno il loro vero nome anche con un download manager come Free Download Manager installato.", "fix"],
      ["Kimi su www.kimi.ai", "Le chat di Kimi si possono salvare anche da www.kimi.ai, per gli account internazionali."],
      ["Chat che finiscono con una domanda", "Una chat di ChatGPT che finisce con una domanda senza risposta viene salvata per intero, e la risposta a una domanda fatta solo di un'immagine viene mantenuta.", "fix"],
    ],
    ja: [
      ["ダウンロードマネージャー使用時のファイル名", "Free Download Manager などのダウンロードマネージャーを入れていても、ファイルに正しい名前が付きます。", "fix"],
      ["www.kimi.ai の Kimi", "海外向けアカウントの www.kimi.ai からも Kimi のチャットを保存できます。"],
      ["質問で終わるチャット", "答えのない質問で終わる ChatGPT のチャットも全体が保存され、画像だけの質問への回答も残ります。", "fix"],
    ],
    ko: [
      ["다운로드 관리자와 파일 이름", "Free Download Manager 같은 다운로드 관리자가 설치되어 있어도 파일에 제 이름이 붙습니다.", "fix"],
      ["www.kimi.ai의 Kimi", "해외 계정용 www.kimi.ai에서도 Kimi 채팅을 저장할 수 있습니다."],
      ["질문으로 끝나는 채팅", "답이 없는 질문으로 끝나는 ChatGPT 채팅도 전부 저장되고, 그림만 있는 질문에 대한 답도 남습니다.", "fix"],
    ],
    pt: [
      ["Nomes de arquivo com gerenciador de downloads", "Os arquivos recebem o nome certo mesmo com um gerenciador de downloads como o Free Download Manager instalado.", "fix"],
      ["Kimi em www.kimi.ai", "As conversas do Kimi também podem ser salvas em www.kimi.ai, para contas internacionais."],
      ["Conversas que terminam com uma pergunta", "Uma conversa do ChatGPT que termina com uma pergunta sem resposta é salva por completo, e a resposta a uma pergunta que é só uma imagem é mantida.", "fix"],
    ],
    ru: [
      ["Имена файлов с менеджером загрузок", "Файлы получают свои настоящие имена, даже если установлен менеджер загрузок вроде Free Download Manager.", "fix"],
      ["Kimi на www.kimi.ai", "Чаты Kimi можно сохранять и с www.kimi.ai, для международных аккаунтов."],
      ["Чаты, которые заканчиваются вопросом", "Чат ChatGPT, который заканчивается вопросом без ответа, сохраняется полностью, а ответ на вопрос, состоящий только из картинки, не теряется.", "fix"],
    ],
    tr: [
      ["İndirme yöneticisiyle dosya adları", "Free Download Manager gibi bir indirme yöneticisi kurulu olsa bile dosyalar gerçek adlarını alır.", "fix"],
      ["www.kimi.ai'de Kimi", "Uluslararası hesaplar için Kimi sohbetleri www.kimi.ai'den de kaydedilebilir."],
      ["Soruyla biten sohbetler", "Yanıtsız bir soruyla biten ChatGPT sohbeti eksiksiz kaydedilir ve yalnızca görselden oluşan bir sorunun yanıtı korunur.", "fix"],
    ],
    zh: [
      ["使用下载管理器时的文件名", "即使安装了 Free Download Manager 等下载管理器，文件也会使用正确的名称。", "fix"],
      ["www.kimi.ai 上的 Kimi", "国际账号也可以从 www.kimi.ai 保存 Kimi 聊天。"],
      ["以提问结尾的聊天", "以未回答的问题结尾的 ChatGPT 聊天会完整保存，只有图片的问题的回答也会保留。", "fix"],
    ],
  },
  "3.1.1": {
    en: [
      ["ChatGPT projects and archived chats", "“Save many chats” and automatic backup include ChatGPT chats in projects and archived chats.", "fix"],
      ["Saving many chats keeps going", "Saving many chats no longer stops after 10 to 15 chats when a site limits requests: it waits and carries on.", "fix"],
    ],
    de: [
      ["ChatGPT-Projekte und archivierte Chats", "„Mehrere Chats speichern“ und die automatische Sicherung umfassen auch ChatGPT-Chats in Projekten und archivierte Chats.", "fix"],
      ["Mehrere Chats speichern läuft weiter", "Das Speichern mehrerer Chats bricht nicht mehr nach 10 bis 15 Chats ab, wenn eine Seite Anfragen begrenzt: Es wartet und macht weiter.", "fix"],
    ],
    es: [
      ["Proyectos y chats archivados de ChatGPT", "«Guardar varios chats» y la copia de seguridad automática incluyen los chats de ChatGPT en proyectos y los chats archivados.", "fix"],
      ["Guardar varios chats sigue adelante", "Guardar varios chats ya no se detiene tras 10 a 15 chats cuando un sitio limita las solicitudes: espera y continúa.", "fix"],
    ],
    fr: [
      ["Projets et conversations archivées ChatGPT", "« Enregistrer plusieurs conversations » et la sauvegarde automatique incluent les conversations ChatGPT des projets et les conversations archivées.", "fix"],
      ["L'enregistrement de plusieurs conversations continue", "L'enregistrement de plusieurs conversations ne s'arrête plus après 10 à 15 conversations quand un site limite les requêtes : il attend et reprend.", "fix"],
    ],
    hi: [
      ["ChatGPT प्रोजेक्ट और आर्काइव की गई चैट", "“कई चैट सेव करें” और अपने-आप बैकअप में प्रोजेक्ट वाली और आर्काइव की गई ChatGPT चैट भी शामिल होती हैं।", "fix"],
      ["कई चैट सेव करना चलता रहता है", "जब कोई साइट अनुरोध सीमित करती है, तो कई चैट सेव करना अब 10 से 15 चैट के बाद नहीं रुकता: यह इंतज़ार करता है और आगे बढ़ता है।", "fix"],
    ],
    id: [
      ["Proyek dan obrolan arsip ChatGPT", "“Simpan banyak obrolan” dan cadangan otomatis menyertakan obrolan ChatGPT di proyek dan obrolan yang diarsipkan.", "fix"],
      ["Menyimpan banyak obrolan terus berjalan", "Menyimpan banyak obrolan tidak lagi berhenti setelah 10 sampai 15 obrolan saat situs membatasi permintaan: prosesnya menunggu lalu berlanjut.", "fix"],
    ],
    it: [
      ["Progetti e chat archiviate di ChatGPT", "“Salva più chat” e il backup automatico includono le chat di ChatGPT nei progetti e quelle archiviate.", "fix"],
      ["Il salvataggio di più chat continua", "Il salvataggio di più chat non si ferma più dopo 10-15 chat quando un sito limita le richieste: aspetta e prosegue.", "fix"],
    ],
    ja: [
      ["ChatGPT のプロジェクトとアーカイブ", "「複数のチャットを保存」と自動バックアップに、プロジェクト内とアーカイブ済みの ChatGPT チャットも含まれます。", "fix"],
      ["複数保存が止まらない", "サイトがリクエストを制限しても、複数のチャットの保存が 10〜15 件で止まらなくなりました。待ってから続けます。", "fix"],
    ],
    ko: [
      ["ChatGPT 프로젝트와 보관된 채팅", "“여러 채팅 저장”과 자동 백업에 프로젝트 안의 ChatGPT 채팅과 보관된 채팅도 포함됩니다.", "fix"],
      ["여러 채팅 저장이 계속됨", "사이트가 요청을 제한해도 여러 채팅 저장이 10~15개 후에 멈추지 않고, 기다렸다가 이어서 저장합니다.", "fix"],
    ],
    pt: [
      ["Projetos e conversas arquivadas do ChatGPT", "“Salvar várias conversas” e o backup automático incluem as conversas do ChatGPT em projetos e as arquivadas.", "fix"],
      ["Salvar várias conversas continua", "Salvar várias conversas não para mais depois de 10 a 15 conversas quando um site limita as solicitações: espera e continua.", "fix"],
    ],
    ru: [
      ["Проекты и архив ChatGPT", "«Сохранить много чатов» и автоматическое резервное копирование включают чаты ChatGPT в проектах и архивные чаты.", "fix"],
      ["Сохранение многих чатов не прерывается", "Сохранение многих чатов больше не останавливается после 10–15 чатов, когда сайт ограничивает запросы: оно ждёт и продолжает.", "fix"],
    ],
    tr: [
      ["ChatGPT projeleri ve arşivlenmiş sohbetler", "“Birden fazla sohbet kaydet” ve otomatik yedekleme, projelerdeki ve arşivlenmiş ChatGPT sohbetlerini de kapsar.", "fix"],
      ["Çoklu kaydetme devam ediyor", "Bir site istekleri sınırladığında birden fazla sohbet kaydetme artık 10-15 sohbetten sonra durmuyor: bekleyip devam ediyor.", "fix"],
    ],
    zh: [
      ["ChatGPT 项目和已归档聊天", "“批量保存对话”和自动备份会包括项目中的 ChatGPT 聊天和已归档的聊天。", "fix"],
      ["批量保存不再中断", "网站限制请求时，批量保存对话不会在 10 到 15 个聊天后停止，而是等待后继续。", "fix"],
    ],
  },
  "3.1.0": {
    en: [
      ["Microsoft Edge", "AI Exporter is in the Microsoft Edge Add-ons store."],
      ["Code", "Colored code for over 20 more programming languages, Zig among them, and the language's name above each code block in PDF and Word."],
      ["Text pasted into Claude", "Long text you pasted into Claude is saved in full.", "fix"],
      ["Lists and code blocks", "Code blocks inside numbered lists, lists that came out numbered 1, 1, 1, and code fenced with ~~~ are saved correctly.", "fix"],
    ],
    de: [
      ["Microsoft Edge", "AI Exporter gibt es im Add-ons-Store von Microsoft Edge."],
      ["Code", "Farbiger Code für über 20 weitere Programmiersprachen, darunter Zig, und der Name der Sprache über jedem Codeblock in PDF und Word."],
      ["In Claude eingefügter Text", "Langer Text, den du in Claude eingefügt hast, wird vollständig gespeichert.", "fix"],
      ["Listen und Codeblöcke", "Codeblöcke in nummerierten Listen, Listen, die als 1, 1, 1 nummeriert wurden, und mit ~~~ eingefasster Code werden richtig gespeichert.", "fix"],
    ],
    es: [
      ["Microsoft Edge", "AI Exporter está en la tienda de complementos de Microsoft Edge."],
      ["Código", "Código en color para más de 20 lenguajes de programación nuevos, entre ellos Zig, y el nombre del lenguaje encima de cada bloque de código en PDF y Word."],
      ["Texto pegado en Claude", "El texto largo que pegaste en Claude se guarda completo.", "fix"],
      ["Listas y bloques de código", "Los bloques de código dentro de listas numeradas, las listas que salían numeradas 1, 1, 1 y el código entre ~~~ se guardan correctamente.", "fix"],
    ],
    fr: [
      ["Microsoft Edge", "AI Exporter est disponible dans la boutique des modules complémentaires de Microsoft Edge."],
      ["Code", "Code en couleur pour plus de 20 nouveaux langages de programmation, dont Zig, et le nom du langage au-dessus de chaque bloc de code en PDF et Word."],
      ["Texte collé dans Claude", "Un long texte collé dans Claude est enregistré en entier.", "fix"],
      ["Listes et blocs de code", "Les blocs de code dans les listes numérotées, les listes numérotées 1, 1, 1 et le code entouré de ~~~ sont enregistrés correctement.", "fix"],
    ],
    hi: [
      ["Microsoft Edge", "AI Exporter अब Microsoft Edge Add-ons स्टोर में है।"],
      ["कोड", "20 से ज़्यादा और प्रोग्रामिंग भाषाओं (Zig सहित) के लिए रंगीन कोड, और PDF व Word में हर कोड ब्लॉक के ऊपर भाषा का नाम।"],
      ["Claude में पेस्ट किया गया टेक्स्ट", "Claude में पेस्ट किया गया लंबा टेक्स्ट पूरा सेव होता है।", "fix"],
      ["सूचियाँ और कोड ब्लॉक", "क्रमांकित सूचियों के अंदर कोड ब्लॉक, 1, 1, 1 नंबर वाली सूचियाँ और ~~~ से घिरा कोड अब सही सेव होते हैं।", "fix"],
    ],
    id: [
      ["Microsoft Edge", "AI Exporter tersedia di toko Add-ons Microsoft Edge."],
      ["Kode", "Kode berwarna untuk lebih dari 20 bahasa pemrograman lagi, termasuk Zig, dan nama bahasanya di atas setiap blok kode di PDF dan Word."],
      ["Teks yang ditempel di Claude", "Teks panjang yang Anda tempel di Claude disimpan lengkap.", "fix"],
      ["Daftar dan blok kode", "Blok kode di dalam daftar bernomor, daftar yang bernomor 1, 1, 1, dan kode yang diapit ~~~ kini tersimpan dengan benar.", "fix"],
    ],
    it: [
      ["Microsoft Edge", "AI Exporter è nello store dei componenti aggiuntivi di Microsoft Edge."],
      ["Codice", "Codice colorato per oltre 20 nuovi linguaggi di programmazione, tra cui Zig, e il nome del linguaggio sopra ogni blocco di codice in PDF e Word."],
      ["Testo incollato in Claude", "Il testo lungo incollato in Claude viene salvato per intero.", "fix"],
      ["Elenchi e blocchi di codice", "I blocchi di codice negli elenchi numerati, gli elenchi numerati 1, 1, 1 e il codice racchiuso tra ~~~ vengono salvati correttamente.", "fix"],
    ],
    ja: [
      ["Microsoft Edge", "AI Exporter が Microsoft Edge アドオン ストアで入手できるようになりました。"],
      ["コード", "Zig を含む 20 以上のプログラミング言語でコードが色分けされ、PDF と Word ではコードブロックの上に言語名が表示されます。"],
      ["Claude に貼り付けたテキスト", "Claude に貼り付けた長いテキストも全文保存されます。", "fix"],
      ["リストとコードブロック", "番号付きリスト内のコードブロック、1, 1, 1 と番号が振られていたリスト、~~~ で囲んだコードが正しく保存されます。", "fix"],
    ],
    ko: [
      ["Microsoft Edge", "AI Exporter를 Microsoft Edge 추가 기능 스토어에서 받을 수 있습니다."],
      ["코드", "Zig를 포함해 20개가 넘는 프로그래밍 언어의 코드에 색이 입혀지고, PDF와 Word에서 코드 블록 위에 언어 이름이 표시됩니다."],
      ["Claude에 붙여넣은 텍스트", "Claude에 붙여넣은 긴 텍스트도 전부 저장됩니다.", "fix"],
      ["목록과 코드 블록", "번호 목록 안의 코드 블록, 1, 1, 1로 번호가 매겨지던 목록, ~~~로 감싼 코드가 제대로 저장됩니다.", "fix"],
    ],
    pt: [
      ["Microsoft Edge", "O AI Exporter está na loja de complementos do Microsoft Edge."],
      ["Código", "Código colorido para mais de 20 novas linguagens de programação, incluindo Zig, e o nome da linguagem acima de cada bloco de código em PDF e Word."],
      ["Texto colado no Claude", "Textos longos colados no Claude são salvos por completo.", "fix"],
      ["Listas e blocos de código", "Blocos de código dentro de listas numeradas, listas que saíam numeradas 1, 1, 1 e código entre ~~~ são salvos corretamente.", "fix"],
    ],
    ru: [
      ["Microsoft Edge", "AI Exporter появился в магазине надстроек Microsoft Edge."],
      ["Код", "Подсветка кода ещё для более чем 20 языков программирования, включая Zig, и название языка над каждым блоком кода в PDF и Word."],
      ["Текст, вставленный в Claude", "Длинный текст, вставленный в Claude, сохраняется полностью.", "fix"],
      ["Списки и блоки кода", "Блоки кода внутри нумерованных списков, списки с нумерацией 1, 1, 1 и код в ~~~ сохраняются правильно.", "fix"],
    ],
    tr: [
      ["Microsoft Edge", "AI Exporter, Microsoft Edge Eklentiler mağazasında."],
      ["Kod", "Zig dahil 20'den fazla yeni programlama dili için renkli kod ve PDF ile Word'de her kod bloğunun üstünde dilin adı."],
      ["Claude'a yapıştırılan metin", "Claude'a yapıştırdığınız uzun metin eksiksiz kaydedilir.", "fix"],
      ["Listeler ve kod blokları", "Numaralı listelerdeki kod blokları, 1, 1, 1 diye numaralanan listeler ve ~~~ ile çevrili kod doğru kaydedilir.", "fix"],
    ],
    zh: [
      ["Microsoft Edge", "AI Exporter 已上架 Microsoft Edge 加载项商店。"],
      ["代码", "新增 20 多种编程语言（包括 Zig）的代码着色，PDF 和 Word 中每个代码块上方显示语言名称。"],
      ["粘贴到 Claude 的文本", "粘贴到 Claude 的长文本会完整保存。", "fix"],
      ["列表和代码块", "编号列表中的代码块、被编号为 1, 1, 1 的列表以及用 ~~~ 包围的代码都能正确保存。", "fix"],
    ],
  },
  "3.0.2": {
    en: [
      ["Store re-release", "The same as 3.0.1, released again because of a problem in the Chrome Web Store.", "fix"],
    ],
    de: [
      ["Erneute Veröffentlichung", "Wie 3.0.1, wegen eines Problems im Chrome Web Store erneut veröffentlicht.", "fix"],
    ],
    es: [
      ["Nueva publicación", "Igual que la 3.0.1, publicada de nuevo por un problema en la Chrome Web Store.", "fix"],
    ],
    fr: [
      ["Nouvelle publication", "Identique à la 3.0.1, publiée de nouveau à cause d'un problème du Chrome Web Store.", "fix"],
    ],
    hi: [
      ["दोबारा जारी", "3.0.1 जैसा ही, Chrome Web Store की एक समस्या के कारण दोबारा जारी किया गया।", "fix"],
    ],
    id: [
      ["Rilis ulang", "Sama seperti 3.0.1, dirilis ulang karena masalah di Chrome Web Store.", "fix"],
    ],
    it: [
      ["Nuova pubblicazione", "Uguale alla 3.0.1, pubblicata di nuovo per un problema del Chrome Web Store.", "fix"],
    ],
    ja: [
      ["再公開", "3.0.1 と同じ内容です。Chrome ウェブストアの問題のため再公開しました。", "fix"],
    ],
    ko: [
      ["다시 출시", "3.0.1과 같으며, Chrome 웹 스토어 문제로 다시 출시했습니다.", "fix"],
    ],
    pt: [
      ["Nova publicação", "Igual à 3.0.1, publicada de novo por causa de um problema na Chrome Web Store.", "fix"],
    ],
    ru: [
      ["Повторная публикация", "То же, что 3.0.1, опубликовано заново из-за проблемы в Chrome Web Store.", "fix"],
    ],
    tr: [
      ["Yeniden yayın", "3.0.1 ile aynı; Chrome Web Store'daki bir sorun nedeniyle yeniden yayımlandı.", "fix"],
    ],
    zh: [
      ["重新发布", "与 3.0.1 相同，因 Chrome 网上应用店的问题重新发布。", "fix"],
    ],
  },
  "3.0.1": {
    en: [
      ["Automatic backup", "AI Exporter can save your chats on a schedule, without you opening them."],
      ["AI names and icons", "Replies are labelled with the AI's name instead of “Assistant”, and the chat sites and file types have icons."],
      ["Citations and Python code", "Citations keep their sources instead of showing only their numbers, and Python code is recognized in PDF.", "fix"],
    ],
    de: [
      ["Automatische Sicherung", "AI Exporter kann deine Chats regelmäßig speichern, ohne dass du sie öffnest."],
      ["KI-Namen und Symbole", "Antworten tragen den Namen der KI statt „Assistent“, und Chat-Seiten und Dateitypen haben Symbole."],
      ["Quellenangaben und Python-Code", "Quellenangaben behalten ihre Quellen statt nur ihrer Nummern, und Python-Code wird im PDF erkannt.", "fix"],
    ],
    es: [
      ["Copia de seguridad automática", "AI Exporter puede guardar tus chats de forma periódica, sin que tengas que abrirlos."],
      ["Nombres e iconos de las IA", "Las respuestas llevan el nombre de la IA en lugar de «Asistente», y los sitios de chat y los tipos de archivo tienen iconos."],
      ["Citas y código Python", "Las citas conservan sus fuentes en lugar de mostrar solo sus números, y el código Python se reconoce en PDF.", "fix"],
    ],
    fr: [
      ["Sauvegarde automatique", "AI Exporter peut enregistrer vos conversations à intervalles réguliers, sans que vous les ouvriez."],
      ["Noms et icônes des IA", "Les réponses portent le nom de l'IA au lieu de « Assistant », et les sites de chat et les types de fichiers ont des icônes."],
      ["Citations et code Python", "Les citations gardent leurs sources au lieu de n'afficher que leurs numéros, et le code Python est reconnu en PDF.", "fix"],
    ],
    hi: [
      ["अपने-आप बैकअप", "AI Exporter आपकी चैट को तय समय पर अपने-आप सेव कर सकता है, उन्हें खोले बिना।"],
      ["AI के नाम और आइकन", "जवाबों पर “Assistant” की जगह AI का नाम होता है, और चैट साइटों व फ़ाइल प्रकारों के आइकन हैं।"],
      ["उद्धरण और Python कोड", "उद्धरणों में अब सिर्फ़ नंबर नहीं, उनके स्रोत भी रहते हैं, और PDF में Python कोड पहचाना जाता है।", "fix"],
    ],
    id: [
      ["Cadangan otomatis", "AI Exporter dapat menyimpan obrolan Anda secara berkala, tanpa perlu membukanya."],
      ["Nama dan ikon AI", "Balasan diberi nama AI-nya, bukan “Asisten”, dan situs chat serta jenis file punya ikon."],
      ["Kutipan dan kode Python", "Kutipan tetap memiliki sumbernya, tidak hanya nomornya, dan kode Python dikenali di PDF.", "fix"],
    ],
    it: [
      ["Backup automatico", "AI Exporter può salvare le tue chat a intervalli regolari, senza che tu debba aprirle."],
      ["Nomi e icone delle IA", "Le risposte riportano il nome dell'IA invece di “Assistente”, e i siti di chat e i tipi di file hanno le loro icone."],
      ["Citazioni e codice Python", "Le citazioni mantengono le loro fonti invece di mostrare solo i numeri, e il codice Python viene riconosciuto nei PDF.", "fix"],
    ],
    ja: [
      ["自動バックアップ", "チャットを開かなくても、AI Exporter が定期的に保存できます。"],
      ["AI の名前とアイコン", "返信に「アシスタント」ではなく AI の名前が付き、チャットサイトとファイル形式にアイコンが付きました。"],
      ["引用と Python コード", "引用が番号だけでなく出典付きで保存され、PDF で Python コードが認識されるようになりました。", "fix"],
    ],
    ko: [
      ["자동 백업", "채팅을 열지 않아도 AI Exporter가 정해진 주기로 저장할 수 있습니다."],
      ["AI 이름과 아이콘", "답변에 “어시스턴트” 대신 AI 이름이 붙고, 채팅 사이트와 파일 형식에 아이콘이 생겼습니다."],
      ["인용과 Python 코드", "인용이 번호만이 아니라 출처와 함께 저장되고, PDF에서 Python 코드를 인식합니다.", "fix"],
    ],
    pt: [
      ["Backup automático", "O AI Exporter pode salvar suas conversas periodicamente, sem que você precise abri-las."],
      ["Nomes e ícones das IAs", "As respostas trazem o nome da IA em vez de “Assistente”, e os sites de chat e tipos de arquivo têm ícones."],
      ["Citações e código Python", "As citações mantêm suas fontes em vez de mostrar só os números, e o código Python é reconhecido em PDF.", "fix"],
    ],
    ru: [
      ["Автоматическое резервное копирование", "AI Exporter может регулярно сохранять ваши чаты, даже не открывая их."],
      ["Имена и значки ИИ", "Ответы подписаны именем ИИ, а не «Ассистент», а у сайтов чатов и типов файлов появились значки."],
      ["Цитаты и код Python", "Цитаты сохраняют свои источники, а не только номера, а код Python распознаётся в PDF.", "fix"],
    ],
    tr: [
      ["Otomatik yedekleme", "AI Exporter sohbetlerinizi siz açmadan düzenli aralıklarla kaydedebilir."],
      ["Yapay zekâ adları ve simgeleri", "Yanıtlar “Asistan” yerine yapay zekânın adıyla etiketlenir; sohbet sitelerinin ve dosya türlerinin simgeleri var."],
      ["Alıntılar ve Python kodu", "Alıntılar yalnızca numaralarını değil kaynaklarını da korur ve PDF'te Python kodu tanınır.", "fix"],
    ],
    zh: [
      ["自动备份", "AI Exporter 可以定期保存你的聊天，无需打开它们。"],
      ["AI 名称和图标", "回复标注为 AI 的名称而不是“助手”，聊天网站和文件类型也有了图标。"],
      ["引用和 Python 代码", "引用会保留来源而不只是编号，PDF 中也能识别 Python 代码。", "fix"],
    ],
  },
  "3.0.0": {
    en: [
      ["15 AI chat sites", "Besides ChatGPT and Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao and Z.ai."],
      ["Save many chats", "Pick chats from your list and get them all in one ZIP file. Next time, only the new or changed ones are saved."],
      ["New ways to save", "Word, Excel, web page (HTML) and picture (PNG) files, Notion, Google Docs, “Continue in…” another AI and “Cite”."],
      ["Richer PDF and Word files", "Math formulas, colored code, right-to-left text (Hebrew, Arabic, Persian), Chinese, Japanese, Korean, Indic and Southeast Asian scripts, and equations you can edit in Word."],
      ["More options", "Save the AI's thinking, message dates and the AI model, name files your way, use keyboard shortcuts, copy with formatting, and add Obsidian note properties."],
      ["Data exports", "Open a ChatGPT or Claude data export and save chats from it."],
      ["New look and more languages", "A redesigned popup and Settings, and the interface also in Japanese, Korean, Hindi, Portuguese, Indonesian, Turkish and Italian."],
      ["Copying in Firefox", "Copying a chat works in Firefox.", "fix"],
    ],
    de: [
      ["15 KI-Chat-Seiten", "Neben ChatGPT und Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao und Z.ai."],
      ["Mehrere Chats speichern", "Wähle Chats aus deiner Liste und erhalte sie alle in einer ZIP-Datei. Beim nächsten Mal werden nur neue oder geänderte gespeichert."],
      ["Neue Speicherwege", "Word-, Excel-, Webseiten- (HTML) und Bilddateien (PNG), Notion, Google Docs, „Weiter in…“ einer anderen KI und „Zitieren“."],
      ["Bessere PDF- und Word-Dateien", "Mathematische Formeln, farbiger Code, Text von rechts nach links (Hebräisch, Arabisch, Persisch), chinesische, japanische, koreanische, indische und südostasiatische Schriften sowie in Word bearbeitbare Gleichungen."],
      ["Mehr Optionen", "Speichere das Denken der KI, Nachrichtendaten und das KI-Modell, benenne Dateien nach deinem Muster, nutze Tastenkürzel, kopiere mit Formatierung und füge Obsidian-Notizeigenschaften hinzu."],
      ["Datenexporte", "Öffne einen Datenexport von ChatGPT oder Claude und speichere Chats daraus."],
      ["Neues Aussehen und mehr Sprachen", "Popup und Einstellungen neu gestaltet, und die Oberfläche auch auf Japanisch, Koreanisch, Hindi, Portugiesisch, Indonesisch, Türkisch und Italienisch."],
      ["Kopieren in Firefox", "Das Kopieren eines Chats funktioniert in Firefox.", "fix"],
    ],
    es: [
      ["15 sitios de chat con IA", "Además de ChatGPT y Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao y Z.ai."],
      ["Guardar varios chats", "Elige chats de tu lista y recíbelos todos en un archivo ZIP. La próxima vez solo se guardan los nuevos o modificados."],
      ["Nuevas formas de guardar", "Archivos Word, Excel, página web (HTML) e imagen (PNG), Notion, Google Docs, «Seguir en…» otra IA y «Citar»."],
      ["PDF y Word más completos", "Fórmulas matemáticas, código en color, texto de derecha a izquierda (hebreo, árabe, persa), escrituras china, japonesa, coreana, índicas y del sudeste asiático, y ecuaciones que puedes editar en Word."],
      ["Más opciones", "Guarda el razonamiento de la IA, las fechas de los mensajes y el modelo de IA, nombra los archivos a tu manera, usa atajos de teclado, copia con formato y añade propiedades de nota de Obsidian."],
      ["Exportaciones de datos", "Abre una exportación de datos de ChatGPT o Claude y guarda chats a partir de ella."],
      ["Nuevo diseño y más idiomas", "La ventana emergente y los Ajustes rediseñados, y la interfaz también en japonés, coreano, hindi, portugués, indonesio, turco e italiano."],
      ["Copiar en Firefox", "Copiar un chat funciona en Firefox.", "fix"],
    ],
    fr: [
      ["15 sites de chat IA", "En plus de ChatGPT et Claude : Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao et Z.ai."],
      ["Enregistrer plusieurs conversations", "Choisissez des conversations dans votre liste et recevez-les toutes dans un fichier ZIP. La fois suivante, seules les nouvelles ou modifiées sont enregistrées."],
      ["Nouvelles façons d'enregistrer", "Fichiers Word, Excel, page web (HTML) et image (PNG), Notion, Google Docs, « Continuer dans… » une autre IA et « Citer »."],
      ["PDF et Word plus complets", "Formules mathématiques, code en couleur, texte de droite à gauche (hébreu, arabe, persan), écritures chinoise, japonaise, coréenne, indiennes et d'Asie du Sud-Est, et équations modifiables dans Word."],
      ["Plus d'options", "Enregistrez la réflexion de l'IA, les dates des messages et le modèle d'IA, nommez les fichiers à votre façon, utilisez des raccourcis clavier, copiez avec la mise en forme et ajoutez les propriétés de note Obsidian."],
      ["Exports de données", "Ouvrez un export de données ChatGPT ou Claude et enregistrez-en des conversations."],
      ["Nouveau look et plus de langues", "La fenêtre et les Paramètres redessinés, et l'interface aussi en japonais, coréen, hindi, portugais, indonésien, turc et italien."],
      ["Copie dans Firefox", "La copie d'une conversation fonctionne dans Firefox.", "fix"],
    ],
    hi: [
      ["15 AI चैट साइटें", "ChatGPT और Claude के अलावा: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao और Z.ai।"],
      ["कई चैट सेव करें", "अपनी सूची से चैट चुनें और सब एक ZIP फ़ाइल में पाएँ। अगली बार सिर्फ़ नई या बदली हुई चैट सेव होती हैं।"],
      ["सेव करने के नए तरीके", "Word, Excel, वेब पेज (HTML) और तस्वीर (PNG) फ़ाइलें, Notion, Google Docs, “दूसरे AI में जारी रखें…” और “साइट करें”।"],
      ["बेहतर PDF और Word फ़ाइलें", "गणित के सूत्र, रंगीन कोड, दाएँ से बाएँ लिखा टेक्स्ट (हिब्रू, अरबी, फ़ारसी), चीनी, जापानी, कोरियाई, भारतीय और दक्षिण-पूर्व एशियाई लिपियाँ, और Word में बदले जा सकने वाले समीकरण।"],
      ["और विकल्प", "AI की सोच, मैसेज की तारीख़ें और AI मॉडल सेव करें, फ़ाइलों के नाम अपने तरीके से रखें, कीबोर्ड शॉर्टकट इस्तेमाल करें, फ़ॉर्मैटिंग के साथ कॉपी करें और Obsidian नोट प्रॉपर्टीज़ जोड़ें।"],
      ["डेटा एक्सपोर्ट", "ChatGPT या Claude का डेटा एक्सपोर्ट खोलें और उसमें से चैट सेव करें।"],
      ["नया रूप और ज़्यादा भाषाएँ", "पॉपअप और सेटिंग्स का नया डिज़ाइन, और इंटरफ़ेस अब जापानी, कोरियाई, हिंदी, पुर्तगाली, इंडोनेशियाई, तुर्की और इतालवी में भी।"],
      ["Firefox में कॉपी करना", "Firefox में चैट कॉपी करना अब काम करता है।", "fix"],
    ],
    id: [
      ["15 situs chat AI", "Selain ChatGPT dan Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao, dan Z.ai."],
      ["Simpan banyak obrolan", "Pilih obrolan dari daftar Anda dan dapatkan semuanya dalam satu file ZIP. Lain kali, hanya yang baru atau berubah yang disimpan."],
      ["Cara baru menyimpan", "File Word, Excel, halaman web (HTML), dan gambar (PNG), Notion, Google Docs, “Lanjutkan di AI lain…”, dan “Kutip”."],
      ["PDF dan Word yang lebih lengkap", "Rumus matematika, kode berwarna, teks kanan ke kiri (Ibrani, Arab, Persia), aksara Tionghoa, Jepang, Korea, India, dan Asia Tenggara, serta persamaan yang bisa diedit di Word."],
      ["Lebih banyak opsi", "Simpan proses berpikir AI, tanggal pesan, dan model AI, beri nama file sesuai keinginan, gunakan pintasan keyboard, salin dengan format, dan tambahkan properti catatan Obsidian."],
      ["Ekspor data", "Buka ekspor data ChatGPT atau Claude dan simpan obrolan darinya."],
      ["Tampilan baru dan lebih banyak bahasa", "Popup dan Pengaturan dirancang ulang, dan antarmuka juga dalam bahasa Jepang, Korea, Hindi, Portugis, Indonesia, Turki, dan Italia."],
      ["Menyalin di Firefox", "Menyalin obrolan berfungsi di Firefox.", "fix"],
    ],
    it: [
      ["15 siti di chat IA", "Oltre a ChatGPT e Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao e Z.ai."],
      ["Salva più chat", "Scegli le chat dal tuo elenco e ricevile tutte in un unico file ZIP. La volta successiva vengono salvate solo quelle nuove o modificate."],
      ["Nuovi modi di salvare", "File Word, Excel, pagina web (HTML) e immagine (PNG), Notion, Google Docs, “Continua in un'altra IA…” e “Cita”."],
      ["PDF e Word più completi", "Formule matematiche, codice colorato, testo da destra a sinistra (ebraico, arabo, persiano), scritture cinese, giapponese, coreana, indiane e del Sud-est asiatico, ed equazioni modificabili in Word."],
      ["Più opzioni", "Salva il ragionamento dell'IA, le date dei messaggi e il modello di IA, dai ai file i nomi che vuoi, usa le scorciatoie da tastiera, copia con la formattazione e aggiungi le proprietà delle note di Obsidian."],
      ["Esportazioni dei dati", "Apri un'esportazione dei dati di ChatGPT o Claude e salva le chat che contiene."],
      ["Nuovo aspetto e più lingue", "Popup e Impostazioni ridisegnati, e l'interfaccia anche in giapponese, coreano, hindi, portoghese, indonesiano, turco e italiano."],
      ["Copia in Firefox", "La copia di una chat funziona in Firefox.", "fix"],
    ],
    ja: [
      ["15 の AI チャットサイト", "ChatGPT と Claude に加えて、Gemini、Perplexity、Grok、DeepSeek、Copilot、Mistral、Meta AI、Kimi、Doubao、Qwen、Qianwen、Yuanbao、Z.ai に対応しました。"],
      ["複数のチャットを保存", "一覧からチャットを選び、まとめて 1 つの ZIP ファイルで保存できます。次回からは新しいチャットと変更されたチャットだけを保存します。"],
      ["新しい保存方法", "Word、Excel、Web ページ（HTML）、画像（PNG）ファイル、Notion、Google ドキュメント、「別の AI で続ける…」、「引用」。"],
      ["PDF と Word の強化", "数式、色付きのコード、右から左に書く文字（ヘブライ語、アラビア語、ペルシア語）、中国語・日本語・韓国語・インドと東南アジアの文字、Word で編集できる数式に対応しました。"],
      ["その他のオプション", "AI の思考過程、メッセージの日時と AI モデルの保存、ファイル名の指定、キーボードショートカット、書式付きコピー、Obsidian のノートプロパティに対応しました。"],
      ["データエクスポート", "ChatGPT や Claude のデータエクスポートを開いて、そこからチャットを保存できます。"],
      ["新しいデザインと対応言語の追加", "ポップアップと設定のデザインを一新し、日本語、韓国語、ヒンディー語、ポルトガル語、インドネシア語、トルコ語、イタリア語の表示に対応しました。"],
      ["Firefox でのコピー", "Firefox でもチャットをコピーできるようになりました。", "fix"],
    ],
    ko: [
      ["AI 채팅 사이트 15곳", "ChatGPT와 Claude에 더해 Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao, Z.ai를 지원합니다."],
      ["여러 채팅 저장", "목록에서 채팅을 골라 ZIP 파일 하나로 모두 받으세요. 다음부터는 새 채팅이나 바뀐 채팅만 저장됩니다."],
      ["새로운 저장 방법", "Word, Excel, 웹 페이지(HTML), 그림(PNG) 파일, Notion, Google 문서, “다른 AI에서 계속…”, “인용”."],
      ["더 풍부한 PDF와 Word", "수식, 색이 입혀진 코드, 오른쪽에서 왼쪽으로 쓰는 글(히브리어, 아랍어, 페르시아어), 중국어·일본어·한국어·인도와 동남아시아 문자, Word에서 편집할 수 있는 수식을 지원합니다."],
      ["더 많은 옵션", "AI의 생각 과정, 메시지 날짜와 AI 모델 저장, 원하는 파일 이름, 키보드 단축키, 서식 있는 복사, Obsidian 노트 속성을 지원합니다."],
      ["데이터 내보내기", "ChatGPT나 Claude의 데이터 내보내기 파일을 열고 거기서 채팅을 저장하세요."],
      ["새 디자인과 더 많은 언어", "팝업과 설정을 새로 디자인했고, 인터페이스가 일본어, 한국어, 힌디어, 포르투갈어, 인도네시아어, 튀르키예어, 이탈리아어로도 제공됩니다."],
      ["Firefox에서 복사", "Firefox에서도 채팅 복사가 됩니다.", "fix"],
    ],
    pt: [
      ["15 sites de chat com IA", "Além do ChatGPT e do Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao e Z.ai."],
      ["Salvar várias conversas", "Escolha conversas da sua lista e receba todas em um único arquivo ZIP. Da próxima vez, só as novas ou alteradas são salvas."],
      ["Novas formas de salvar", "Arquivos Word, Excel, página da web (HTML) e imagem (PNG), Notion, Google Docs, “Continuar em outra IA…” e “Citar”."],
      ["PDF e Word mais completos", "Fórmulas matemáticas, código colorido, texto da direita para a esquerda (hebraico, árabe, persa), escritas chinesa, japonesa, coreana, indianas e do Sudeste Asiático, e equações editáveis no Word."],
      ["Mais opções", "Salve o raciocínio da IA, as datas das mensagens e o modelo de IA, dê aos arquivos os nomes que quiser, use atalhos de teclado, copie com formatação e adicione propriedades de nota do Obsidian."],
      ["Exportações de dados", "Abra uma exportação de dados do ChatGPT ou do Claude e salve conversas a partir dela."],
      ["Novo visual e mais idiomas", "Popup e Configurações redesenhados, e a interface também em japonês, coreano, hindi, português, indonésio, turco e italiano."],
      ["Copiar no Firefox", "Copiar uma conversa funciona no Firefox.", "fix"],
    ],
    ru: [
      ["15 сайтов с ИИ-чатами", "Помимо ChatGPT и Claude: Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao и Z.ai."],
      ["Сохранить много чатов", "Выберите чаты из списка и получите их все в одном ZIP-файле. В следующий раз сохраняются только новые или изменённые."],
      ["Новые способы сохранения", "Файлы Word, Excel, веб-страница (HTML) и картинка (PNG), Notion, Google Документы, «Продолжить в…» другом ИИ и «Цитировать»."],
      ["Более богатые PDF и Word", "Математические формулы, подсветка кода, текст справа налево (иврит, арабский, персидский), китайская, японская, корейская, индийские и юго-восточноазиатские письменности, а также формулы, которые можно править в Word."],
      ["Больше настроек", "Сохраняйте рассуждения ИИ, даты сообщений и модель ИИ, задавайте свои имена файлов, используйте сочетания клавиш, копируйте с форматированием и добавляйте свойства заметок Obsidian."],
      ["Выгрузки данных", "Откройте выгрузку данных ChatGPT или Claude и сохраните чаты из неё."],
      ["Новый вид и больше языков", "Обновлённые всплывающее окно и настройки, а интерфейс теперь и на японском, корейском, хинди, португальском, индонезийском, турецком и итальянском."],
      ["Копирование в Firefox", "Копирование чата работает в Firefox.", "fix"],
    ],
    tr: [
      ["15 yapay zekâ sohbet sitesi", "ChatGPT ve Claude'a ek olarak Gemini, Perplexity, Grok, DeepSeek, Copilot, Mistral, Meta AI, Kimi, Doubao, Qwen, Qianwen, Yuanbao ve Z.ai."],
      ["Birden fazla sohbet kaydet", "Listenizden sohbetleri seçin ve hepsini tek bir ZIP dosyasında alın. Bir dahaki sefere yalnızca yeni ya da değişenler kaydedilir."],
      ["Yeni kaydetme yolları", "Word, Excel, web sayfası (HTML) ve görsel (PNG) dosyaları, Notion, Google Dokümanlar, “Başka bir yapay zekâda sürdür…” ve “Kaynak göster”."],
      ["Daha zengin PDF ve Word", "Matematik formülleri, renkli kod, sağdan sola metin (İbranice, Arapça, Farsça), Çince, Japonca, Korece, Hint ve Güneydoğu Asya yazıları ve Word'de düzenlenebilen denklemler."],
      ["Daha fazla seçenek", "Yapay zekânın düşünme sürecini, mesaj tarihlerini ve modeli kaydedin, dosyaları istediğiniz gibi adlandırın, klavye kısayollarını kullanın, biçimlendirmeyle kopyalayın ve Obsidian not özellikleri ekleyin."],
      ["Veri dışa aktarımları", "Bir ChatGPT ya da Claude veri dışa aktarımını açın ve içindeki sohbetleri kaydedin."],
      ["Yeni görünüm ve daha fazla dil", "Yeniden tasarlanan açılır pencere ve Ayarlar; arayüz artık Japonca, Korece, Hintçe, Portekizce, Endonezce, Türkçe ve İtalyanca da."],
      ["Firefox'ta kopyalama", "Firefox'ta sohbet kopyalama çalışıyor.", "fix"],
    ],
    zh: [
      ["15 个 AI 聊天网站", "除 ChatGPT 和 Claude 外，还支持 Gemini、Perplexity、Grok、DeepSeek、Copilot、Mistral、Meta AI、Kimi、Doubao、Qwen、Qianwen、Yuanbao 和 Z.ai。"],
      ["批量保存对话", "从列表中选择聊天，全部打包成一个 ZIP 文件。下次只保存新的或有变化的聊天。"],
      ["新的保存方式", "Word、Excel、网页（HTML）和图片（PNG）文件，Notion，Google 文档，“在…中继续”其他 AI，以及“引用”。"],
      ["更丰富的 PDF 和 Word", "数学公式、彩色代码、从右到左的文字（希伯来语、阿拉伯语、波斯语）、中文、日文、韩文、印度和东南亚文字，以及可在 Word 中编辑的公式。"],
      ["更多选项", "保存 AI 的思考过程、消息日期和 AI 模型，自定义文件名，使用键盘快捷键，带格式复制，以及添加 Obsidian 笔记属性。"],
      ["数据导出", "打开 ChatGPT 或 Claude 的数据导出，并从中保存聊天。"],
      ["全新外观和更多语言", "重新设计了弹出窗口和设置，界面新增日语、韩语、印地语、葡萄牙语、印度尼西亚语、土耳其语和意大利语。"],
      ["在 Firefox 中复制", "在 Firefox 中复制聊天现在可以正常使用。", "fix"],
    ],
  },
  "2.3.0": {
    en: [
      ["Claude", "Save your chats from Claude too."],
      ["Faster ChatGPT exports", "Long ChatGPT chats load in fewer, bigger steps."],
      ["Firefox", "Chats can be exported in Firefox again.", "fix"],
    ],
    de: [
      ["Claude", "Speichere auch deine Chats aus Claude."],
      ["Schnellere ChatGPT-Exporte", "Lange ChatGPT-Chats werden in weniger, größeren Schritten geladen."],
      ["Firefox", "Chats lassen sich in Firefox wieder exportieren.", "fix"],
    ],
    es: [
      ["Claude", "Guarda también tus chats de Claude."],
      ["Exportaciones de ChatGPT más rápidas", "Los chats largos de ChatGPT se cargan en menos pasos y más grandes."],
      ["Firefox", "Los chats se pueden volver a exportar en Firefox.", "fix"],
    ],
    fr: [
      ["Claude", "Enregistrez aussi vos conversations Claude."],
      ["Exports ChatGPT plus rapides", "Les longues conversations ChatGPT se chargent en moins d'étapes, plus grandes."],
      ["Firefox", "Les conversations peuvent de nouveau être exportées dans Firefox.", "fix"],
    ],
    hi: [
      ["Claude", "अब Claude की चैट भी सेव करें।"],
      ["तेज़ ChatGPT एक्सपोर्ट", "लंबी ChatGPT चैट कम और बड़े हिस्सों में लोड होती हैं।"],
      ["Firefox", "Firefox में चैट फिर से एक्सपोर्ट की जा सकती हैं।", "fix"],
    ],
    id: [
      ["Claude", "Simpan juga obrolan Anda dari Claude."],
      ["Ekspor ChatGPT lebih cepat", "Obrolan ChatGPT yang panjang dimuat dalam lebih sedikit langkah yang lebih besar."],
      ["Firefox", "Obrolan bisa diekspor lagi di Firefox.", "fix"],
    ],
    it: [
      ["Claude", "Salva anche le tue chat di Claude."],
      ["Esportazioni di ChatGPT più veloci", "Le chat lunghe di ChatGPT si caricano in meno passaggi, più grandi."],
      ["Firefox", "Le chat si possono di nuovo esportare in Firefox.", "fix"],
    ],
    ja: [
      ["Claude", "Claude のチャットも保存できるようになりました。"],
      ["ChatGPT のエクスポートを高速化", "長い ChatGPT チャットを、より少なく大きな単位で読み込みます。"],
      ["Firefox", "Firefox で再びチャットをエクスポートできるようになりました。", "fix"],
    ],
    ko: [
      ["Claude", "이제 Claude 채팅도 저장할 수 있습니다."],
      ["더 빠른 ChatGPT 내보내기", "긴 ChatGPT 채팅을 더 적고 큰 단위로 불러옵니다."],
      ["Firefox", "Firefox에서 다시 채팅을 내보낼 수 있습니다.", "fix"],
    ],
    pt: [
      ["Claude", "Salve também suas conversas do Claude."],
      ["Exportações do ChatGPT mais rápidas", "Conversas longas do ChatGPT carregam em menos etapas, maiores."],
      ["Firefox", "As conversas podem ser exportadas de novo no Firefox.", "fix"],
    ],
    ru: [
      ["Claude", "Сохраняйте и чаты из Claude."],
      ["Более быстрый экспорт ChatGPT", "Длинные чаты ChatGPT загружаются меньшим числом более крупных частей."],
      ["Firefox", "Чаты снова экспортируются в Firefox.", "fix"],
    ],
    tr: [
      ["Claude", "Claude sohbetlerinizi de kaydedin."],
      ["Daha hızlı ChatGPT dışa aktarımı", "Uzun ChatGPT sohbetleri daha az ve daha büyük adımlarla yüklenir."],
      ["Firefox", "Sohbetler Firefox'ta yeniden dışa aktarılabiliyor.", "fix"],
    ],
    zh: [
      ["Claude", "现在也可以保存 Claude 的聊天。"],
      ["更快的 ChatGPT 导出", "较长的 ChatGPT 聊天以更少、更大的部分加载。"],
      ["Firefox", "在 Firefox 中又可以导出聊天了。", "fix"],
    ],
  },
  "2.2.0": {
    en: [
      ["PDF", "Save chats as PDF, with your own page size, orientation, margins, font size, page numbers and table of contents."],
    ],
    de: [
      ["PDF", "Speichere Chats als PDF, mit eigener Seitengröße, Ausrichtung, Rändern, Schriftgröße, Seitenzahlen und Inhaltsverzeichnis."],
    ],
    es: [
      ["PDF", "Guarda chats como PDF, con tu propio tamaño de página, orientación, márgenes, tamaño de letra, números de página e índice."],
    ],
    fr: [
      ["PDF", "Enregistrez les conversations en PDF, avec votre format de page, orientation, marges, taille de police, numéros de page et table des matières."],
    ],
    hi: [
      ["PDF", "चैट को PDF के रूप में सेव करें, अपने पेज साइज़, दिशा, मार्जिन, फ़ॉन्ट साइज़, पेज नंबर और विषय-सूची के साथ।"],
    ],
    id: [
      ["PDF", "Simpan obrolan sebagai PDF, dengan ukuran halaman, orientasi, margin, ukuran font, nomor halaman, dan daftar isi pilihan Anda."],
    ],
    it: [
      ["PDF", "Salva le chat in PDF, con formato pagina, orientamento, margini, dimensione del carattere, numeri di pagina e indice a tua scelta."],
    ],
    ja: [
      ["PDF", "チャットを PDF で保存できます。用紙サイズ、向き、余白、文字サイズ、ページ番号、目次を指定できます。"],
    ],
    ko: [
      ["PDF", "채팅을 PDF로 저장하세요. 용지 크기, 방향, 여백, 글자 크기, 쪽 번호, 목차를 직접 정할 수 있습니다."],
    ],
    pt: [
      ["PDF", "Salve conversas em PDF, com tamanho de página, orientação, margens, tamanho da fonte, números de página e sumário à sua escolha."],
    ],
    ru: [
      ["PDF", "Сохраняйте чаты в PDF со своим размером страницы, ориентацией, полями, размером шрифта, номерами страниц и оглавлением."],
    ],
    tr: [
      ["PDF", "Sohbetleri kendi sayfa boyutunuz, yönünüz, kenar boşluklarınız, yazı boyutunuz, sayfa numaralarınız ve içindekiler tablonuzla PDF olarak kaydedin."],
    ],
    zh: [
      ["PDF", "将聊天保存为 PDF，可自定义页面大小、方向、页边距、字号、页码和目录。"],
    ],
  },
  "2.1.0": {
    en: [
      ["Pictures in a ZIP", "Choose to save a chat's pictures with it, together in one ZIP file."],
    ],
    de: [
      ["Bilder in einer ZIP-Datei", "Wähle, ob die Bilder eines Chats mitgespeichert werden, zusammen in einer ZIP-Datei."],
    ],
    es: [
      ["Imágenes en un ZIP", "Elige guardar las imágenes de un chat junto con él, en un solo archivo ZIP."],
    ],
    fr: [
      ["Images dans un ZIP", "Choisissez d'enregistrer les images d'une conversation avec elle, dans un seul fichier ZIP."],
    ],
    hi: [
      ["ZIP में तस्वीरें", "चाहें तो चैट की तस्वीरें भी उसके साथ एक ZIP फ़ाइल में सेव करें।"],
    ],
    id: [
      ["Gambar dalam ZIP", "Pilih untuk menyimpan gambar obrolan bersamanya, dalam satu file ZIP."],
    ],
    it: [
      ["Immagini in uno ZIP", "Scegli di salvare le immagini di una chat insieme a lei, in un unico file ZIP."],
    ],
    ja: [
      ["画像を ZIP で", "チャットの画像も一緒に 1 つの ZIP ファイルで保存できます（任意）。"],
    ],
    ko: [
      ["ZIP에 그림 포함", "원하면 채팅의 그림도 함께 ZIP 파일 하나로 저장할 수 있습니다."],
    ],
    pt: [
      ["Imagens em um ZIP", "Escolha salvar as imagens de uma conversa junto com ela, em um único arquivo ZIP."],
    ],
    ru: [
      ["Картинки в ZIP", "По желанию картинки из чата сохраняются вместе с ним в одном ZIP-файле."],
    ],
    tr: [
      ["ZIP içinde görseller", "Bir sohbetin görsellerini onunla birlikte tek bir ZIP dosyasında kaydetmeyi seçin."],
    ],
    zh: [
      ["图片打包为 ZIP", "可选择把聊天中的图片与聊天一起保存到一个 ZIP 文件中。"],
    ],
  },
  "2.0.1": {
    en: [
      ["New name: AI Exporter", "GPTChatDownloader is now called AI Exporter."],
    ],
    de: [
      ["Neuer Name: AI Exporter", "GPTChatDownloader heißt jetzt AI Exporter."],
    ],
    es: [
      ["Nuevo nombre: AI Exporter", "GPTChatDownloader ahora se llama AI Exporter."],
    ],
    fr: [
      ["Nouveau nom : AI Exporter", "GPTChatDownloader s'appelle désormais AI Exporter."],
    ],
    hi: [
      ["नया नाम: AI Exporter", "GPTChatDownloader का नाम अब AI Exporter है।"],
    ],
    id: [
      ["Nama baru: AI Exporter", "GPTChatDownloader kini bernama AI Exporter."],
    ],
    it: [
      ["Nuovo nome: AI Exporter", "GPTChatDownloader ora si chiama AI Exporter."],
    ],
    ja: [
      ["新しい名前: AI Exporter", "GPTChatDownloader は AI Exporter という名前になりました。"],
    ],
    ko: [
      ["새 이름: AI Exporter", "GPTChatDownloader의 이름이 AI Exporter로 바뀌었습니다."],
    ],
    pt: [
      ["Novo nome: AI Exporter", "O GPTChatDownloader agora se chama AI Exporter."],
    ],
    ru: [
      ["Новое название: AI Exporter", "GPTChatDownloader теперь называется AI Exporter."],
    ],
    tr: [
      ["Yeni ad: AI Exporter", "GPTChatDownloader'ın adı artık AI Exporter."],
    ],
    zh: [
      ["新名称：AI Exporter", "GPTChatDownloader 现已更名为 AI Exporter。"],
    ],
  },
  "2.0.0": {
    en: [
      ["CSV and JSON", "Save chats as CSV and JSON files too."],
      ["Pick messages", "Choose which messages of a chat to save."],
      ["Themes and languages", "Light, dark or system theme, and the interface in English, German, Spanish, French, Russian and Chinese."],
    ],
    de: [
      ["CSV und JSON", "Speichere Chats auch als CSV- und JSON-Dateien."],
      ["Nachrichten auswählen", "Wähle aus, welche Nachrichten eines Chats gespeichert werden."],
      ["Designs und Sprachen", "Helles, dunkles oder Systemdesign, und die Oberfläche auf Englisch, Deutsch, Spanisch, Französisch, Russisch und Chinesisch."],
    ],
    es: [
      ["CSV y JSON", "Guarda chats también como archivos CSV y JSON."],
      ["Elegir mensajes", "Elige qué mensajes de un chat guardar."],
      ["Temas e idiomas", "Tema claro, oscuro o del sistema, y la interfaz en inglés, alemán, español, francés, ruso y chino."],
    ],
    fr: [
      ["CSV et JSON", "Enregistrez aussi les conversations en fichiers CSV et JSON."],
      ["Choisir les messages", "Choisissez les messages d'une conversation à enregistrer."],
      ["Thèmes et langues", "Thème clair, sombre ou du système, et l'interface en anglais, allemand, espagnol, français, russe et chinois."],
    ],
    hi: [
      ["CSV और JSON", "चैट को CSV और JSON फ़ाइलों के रूप में भी सेव करें।"],
      ["मैसेज चुनें", "चुनें कि चैट के कौन-से मैसेज सेव हों।"],
      ["थीम और भाषाएँ", "लाइट, डार्क या सिस्टम थीम, और इंटरफ़ेस अंग्रेज़ी, जर्मन, स्पेनिश, फ़्रेंच, रूसी और चीनी में।"],
    ],
    id: [
      ["CSV dan JSON", "Simpan obrolan juga sebagai file CSV dan JSON."],
      ["Pilih pesan", "Pilih pesan mana dari obrolan yang disimpan."],
      ["Tema dan bahasa", "Tema terang, gelap, atau sistem, dan antarmuka dalam bahasa Inggris, Jerman, Spanyol, Prancis, Rusia, dan Tionghoa."],
    ],
    it: [
      ["CSV e JSON", "Salva le chat anche come file CSV e JSON."],
      ["Scegli i messaggi", "Scegli quali messaggi di una chat salvare."],
      ["Temi e lingue", "Tema chiaro, scuro o di sistema, e l'interfaccia in inglese, tedesco, spagnolo, francese, russo e cinese."],
    ],
    ja: [
      ["CSV と JSON", "チャットを CSV と JSON ファイルでも保存できます。"],
      ["メッセージを選択", "チャットのどのメッセージを保存するか選べます。"],
      ["テーマと言語", "ライト・ダーク・システムのテーマと、英語、ドイツ語、スペイン語、フランス語、ロシア語、中国語の表示に対応しました。"],
    ],
    ko: [
      ["CSV와 JSON", "채팅을 CSV와 JSON 파일로도 저장하세요."],
      ["메시지 고르기", "채팅에서 저장할 메시지를 고르세요."],
      ["테마와 언어", "밝은 테마, 어두운 테마, 시스템 테마와 영어, 독일어, 스페인어, 프랑스어, 러시아어, 중국어 인터페이스를 지원합니다."],
    ],
    pt: [
      ["CSV e JSON", "Salve conversas também como arquivos CSV e JSON."],
      ["Escolher mensagens", "Escolha quais mensagens de uma conversa salvar."],
      ["Temas e idiomas", "Tema claro, escuro ou do sistema, e a interface em inglês, alemão, espanhol, francês, russo e chinês."],
    ],
    ru: [
      ["CSV и JSON", "Сохраняйте чаты также в файлах CSV и JSON."],
      ["Выбор сообщений", "Выбирайте, какие сообщения чата сохранить."],
      ["Темы и языки", "Светлая, тёмная или системная тема и интерфейс на английском, немецком, испанском, французском, русском и китайском."],
    ],
    tr: [
      ["CSV ve JSON", "Sohbetleri CSV ve JSON dosyası olarak da kaydedin."],
      ["Mesaj seçme", "Bir sohbetin hangi mesajlarının kaydedileceğini seçin."],
      ["Temalar ve diller", "Açık, koyu ya da sistem teması ve İngilizce, Almanca, İspanyolca, Fransızca, Rusça ve Çince arayüz."],
    ],
    zh: [
      ["CSV 和 JSON", "还可以将聊天保存为 CSV 和 JSON 文件。"],
      ["选择消息", "选择要保存聊天中的哪些消息。"],
      ["主题和语言", "浅色、深色或跟随系统主题，界面支持英语、德语、西班牙语、法语、俄语和中文。"],
    ],
  },
  "1.1.0": {
    en: [
      ["Firefox", "The extension runs in Firefox too."],
      ["Choose where to save", "The extension can ask where to save each file. It's on unless you turn it off."],
      ["Export menu", "The export menu no longer gets cut off at the edge of the popup.", "fix"],
    ],
    de: [
      ["Firefox", "Die Erweiterung läuft jetzt auch in Firefox."],
      ["Speicherort wählen", "Die Erweiterung kann bei jeder Datei fragen, wo sie gespeichert werden soll. Das ist eingeschaltet, bis du es ausschaltest."],
      ["Exportmenü", "Das Exportmenü wird am Rand des Popups nicht mehr abgeschnitten.", "fix"],
    ],
    es: [
      ["Firefox", "La extensión también funciona en Firefox."],
      ["Elegir dónde guardar", "La extensión puede preguntar dónde guardar cada archivo. Está activado salvo que lo desactives."],
      ["Menú de exportación", "El menú de exportación ya no se corta en el borde de la ventana emergente.", "fix"],
    ],
    fr: [
      ["Firefox", "L'extension fonctionne aussi dans Firefox."],
      ["Choisir l'emplacement", "L'extension peut demander où enregistrer chaque fichier. C'est activé tant que vous ne le désactivez pas."],
      ["Menu d'export", "Le menu d'export n'est plus coupé au bord de la fenêtre.", "fix"],
    ],
    hi: [
      ["Firefox", "एक्सटेंशन अब Firefox में भी चलता है।"],
      ["सेव करने की जगह चुनें", "एक्सटेंशन हर फ़ाइल के लिए पूछ सकता है कि उसे कहाँ सेव करना है। यह तब तक चालू रहता है जब तक आप इसे बंद न करें।"],
      ["एक्सपोर्ट मेन्यू", "एक्सपोर्ट मेन्यू अब पॉपअप के किनारे पर कटता नहीं है।", "fix"],
    ],
    id: [
      ["Firefox", "Ekstensi ini juga berjalan di Firefox."],
      ["Pilih tempat menyimpan", "Ekstensi dapat menanyakan tempat menyimpan setiap file. Fitur ini aktif kecuali Anda mematikannya."],
      ["Menu ekspor", "Menu ekspor tidak lagi terpotong di tepi popup.", "fix"],
    ],
    it: [
      ["Firefox", "L'estensione funziona anche in Firefox."],
      ["Scegli dove salvare", "L'estensione può chiedere dove salvare ogni file. È attivo finché non lo disattivi."],
      ["Menu di esportazione", "Il menu di esportazione non viene più tagliato sul bordo del popup.", "fix"],
    ],
    ja: [
      ["Firefox", "拡張機能が Firefox でも動くようになりました。"],
      ["保存先の選択", "ファイルごとに保存先を確認できます。オフにしない限りオンです。"],
      ["エクスポートメニュー", "エクスポートメニューがポップアップの端で切れなくなりました。", "fix"],
    ],
    ko: [
      ["Firefox", "확장 프로그램이 Firefox에서도 작동합니다."],
      ["저장 위치 선택", "파일마다 저장 위치를 물어볼 수 있습니다. 끄지 않는 한 켜져 있습니다."],
      ["내보내기 메뉴", "내보내기 메뉴가 더 이상 팝업 가장자리에서 잘리지 않습니다.", "fix"],
    ],
    pt: [
      ["Firefox", "A extensão também funciona no Firefox."],
      ["Escolher onde salvar", "A extensão pode perguntar onde salvar cada arquivo. Fica ativado, a menos que você desative."],
      ["Menu de exportação", "O menu de exportação não é mais cortado na borda do popup.", "fix"],
    ],
    ru: [
      ["Firefox", "Расширение работает и в Firefox."],
      ["Выбор места сохранения", "Расширение может спрашивать, куда сохранить каждый файл. Это включено, пока вы не отключите."],
      ["Меню экспорта", "Меню экспорта больше не обрезается у края всплывающего окна.", "fix"],
    ],
    tr: [
      ["Firefox", "Uzantı Firefox'ta da çalışıyor."],
      ["Kaydetme yerini seçin", "Uzantı her dosya için nereye kaydedileceğini sorabilir. Siz kapatmadıkça açıktır."],
      ["Dışa aktarma menüsü", "Dışa aktarma menüsü artık açılır pencerenin kenarında kesilmiyor.", "fix"],
    ],
    zh: [
      ["Firefox", "扩展现在也可以在 Firefox 中运行。"],
      ["选择保存位置", "扩展可以在保存每个文件时询问位置。除非你关闭，此功能默认开启。"],
      ["导出菜单", "导出菜单不再被弹出窗口边缘截断。", "fix"],
    ],
  },
  "1.0.0": {
    en: [
      ["Save to GitHub", "Connect your GitHub account in Settings and save a chat straight into one of your repositories."],
      ["Faster, even in the background", "Chats are read from ChatGPT directly instead of by scrolling, so long chats save quickly and the tab can stay in the background."],
    ],
    de: [
      ["In GitHub speichern", "Verbinde dein GitHub-Konto in den Einstellungen und speichere einen Chat direkt in eines deiner Repositories."],
      ["Schneller, auch im Hintergrund", "Chats werden direkt von ChatGPT gelesen statt durch Scrollen, sodass lange Chats schnell gespeichert werden und der Tab im Hintergrund bleiben kann."],
    ],
    es: [
      ["Guardar en GitHub", "Conecta tu cuenta de GitHub en Ajustes y guarda un chat directamente en uno de tus repositorios."],
      ["Más rápido, incluso en segundo plano", "Los chats se leen directamente de ChatGPT en lugar de desplazándose, así que los chats largos se guardan rápido y la pestaña puede quedarse en segundo plano."],
    ],
    fr: [
      ["Enregistrer dans GitHub", "Connectez votre compte GitHub dans les Paramètres et enregistrez une conversation directement dans l'un de vos dépôts."],
      ["Plus rapide, même en arrière-plan", "Les conversations sont lues directement depuis ChatGPT au lieu de défiler, donc les longues conversations s'enregistrent vite et l'onglet peut rester en arrière-plan."],
    ],
    hi: [
      ["GitHub में सेव करें", "सेटिंग्स में अपना GitHub खाता जोड़ें और चैट को सीधे अपनी किसी रिपॉज़िटरी में सेव करें।"],
      ["तेज़, बैकग्राउंड में भी", "चैट स्क्रॉल करने के बजाय सीधे ChatGPT से पढ़ी जाती हैं, इसलिए लंबी चैट जल्दी सेव होती हैं और टैब बैकग्राउंड में रह सकता है।"],
    ],
    id: [
      ["Simpan ke GitHub", "Hubungkan akun GitHub Anda di Pengaturan dan simpan obrolan langsung ke salah satu repositori Anda."],
      ["Lebih cepat, bahkan di latar belakang", "Obrolan dibaca langsung dari ChatGPT, bukan dengan menggulir, jadi obrolan panjang tersimpan cepat dan tab bisa tetap di latar belakang."],
    ],
    it: [
      ["Salva su GitHub", "Collega il tuo account GitHub nelle Impostazioni e salva una chat direttamente in uno dei tuoi repository."],
      ["Più veloce, anche in background", "Le chat vengono lette direttamente da ChatGPT invece che scorrendo, così le chat lunghe si salvano in fretta e la scheda può restare in background."],
    ],
    ja: [
      ["GitHub に保存", "設定で GitHub アカウントを接続すると、チャットを自分のリポジトリに直接保存できます。"],
      ["高速化、バックグラウンドでも", "スクロールせずに ChatGPT から直接チャットを読み込むので、長いチャットもすぐ保存でき、タブはバックグラウンドのままで大丈夫です。"],
    ],
    ko: [
      ["GitHub에 저장", "설정에서 GitHub 계정을 연결하고 채팅을 내 저장소에 바로 저장하세요."],
      ["더 빠르게, 백그라운드에서도", "스크롤하지 않고 ChatGPT에서 채팅을 바로 읽어 오므로, 긴 채팅도 빨리 저장되고 탭을 백그라운드에 둬도 됩니다."],
    ],
    pt: [
      ["Salvar no GitHub", "Conecte sua conta do GitHub em Configurações e salve uma conversa direto em um dos seus repositórios."],
      ["Mais rápido, até em segundo plano", "As conversas são lidas direto do ChatGPT em vez de rolando a página, então conversas longas são salvas rápido e a aba pode ficar em segundo plano."],
    ],
    ru: [
      ["Сохранение в GitHub", "Подключите аккаунт GitHub в настройках и сохраняйте чат прямо в свой репозиторий."],
      ["Быстрее, даже в фоне", "Чаты читаются напрямую из ChatGPT, а не прокруткой, поэтому длинные чаты сохраняются быстро, а вкладка может оставаться в фоне."],
    ],
    tr: [
      ["GitHub'a kaydet", "Ayarlar'da GitHub hesabınızı bağlayın ve bir sohbeti doğrudan depolarınızdan birine kaydedin."],
      ["Daha hızlı, arka planda bile", "Sohbetler kaydırarak değil doğrudan ChatGPT'den okunur; böylece uzun sohbetler hızla kaydedilir ve sekme arka planda kalabilir."],
    ],
    zh: [
      ["保存到 GitHub", "在设置中连接你的 GitHub 账号，即可把聊天直接保存到你的仓库。"],
      ["更快，后台也可以", "直接从 ChatGPT 读取聊天而不是滚动页面，长聊天保存更快，标签页也可以留在后台。"],
    ],
  },
  "0.2.0": {
    en: [
      ["Save as a file", "Download a chat as a Markdown (.md) or text (.txt) file, named after the chat and the date."],
      ["Settings", "A settings page for the heading style, the space between messages and a time stamp."],
      ["Message order", "Messages of long chats are saved in the right order.", "fix"],
    ],
    de: [
      ["Als Datei speichern", "Lade einen Chat als Markdown- (.md) oder Textdatei (.txt) herunter, benannt nach dem Chat und dem Datum."],
      ["Einstellungen", "Eine Einstellungsseite für den Überschriftenstil, den Abstand zwischen Nachrichten und einen Zeitstempel."],
      ["Nachrichtenreihenfolge", "Nachrichten langer Chats werden in der richtigen Reihenfolge gespeichert.", "fix"],
    ],
    es: [
      ["Guardar como archivo", "Descarga un chat como archivo Markdown (.md) o de texto (.txt), con el nombre del chat y la fecha."],
      ["Ajustes", "Una página de ajustes para el estilo de los títulos, el espacio entre mensajes y una marca de tiempo."],
      ["Orden de los mensajes", "Los mensajes de los chats largos se guardan en el orden correcto.", "fix"],
    ],
    fr: [
      ["Enregistrer dans un fichier", "Téléchargez une conversation en fichier Markdown (.md) ou texte (.txt), nommé d'après la conversation et la date."],
      ["Paramètres", "Une page de paramètres pour le style des titres, l'espace entre les messages et un horodatage."],
      ["Ordre des messages", "Les messages des longues conversations sont enregistrés dans le bon ordre.", "fix"],
    ],
    hi: [
      ["फ़ाइल के रूप में सेव करें", "चैट को Markdown (.md) या टेक्स्ट (.txt) फ़ाइल के रूप में डाउनलोड करें, जिसका नाम चैट और तारीख़ पर होता है।"],
      ["सेटिंग्स", "हेडिंग की शैली, मैसेज के बीच की जगह और समय-मुहर के लिए एक सेटिंग्स पेज।"],
      ["मैसेज का क्रम", "लंबी चैट के मैसेज सही क्रम में सेव होते हैं।", "fix"],
    ],
    id: [
      ["Simpan sebagai file", "Unduh obrolan sebagai file Markdown (.md) atau teks (.txt), dinamai sesuai obrolan dan tanggalnya."],
      ["Pengaturan", "Halaman pengaturan untuk gaya judul, jarak antarpesan, dan cap waktu."],
      ["Urutan pesan", "Pesan dalam obrolan panjang disimpan dalam urutan yang benar.", "fix"],
    ],
    it: [
      ["Salva come file", "Scarica una chat come file Markdown (.md) o di testo (.txt), con il nome della chat e la data."],
      ["Impostazioni", "Una pagina di impostazioni per lo stile dei titoli, lo spazio tra i messaggi e la data e ora dell'esportazione."],
      ["Ordine dei messaggi", "I messaggi delle chat lunghe vengono salvati nell'ordine giusto.", "fix"],
    ],
    ja: [
      ["ファイルとして保存", "チャットを Markdown（.md）またはテキスト（.txt）ファイルとしてダウンロードできます。ファイル名はチャット名と日付になります。"],
      ["設定", "見出しのスタイル、メッセージ間の余白、タイムスタンプを変更できる設定ページ。"],
      ["メッセージの順序", "長いチャットのメッセージが正しい順序で保存されます。", "fix"],
    ],
    ko: [
      ["파일로 저장", "채팅을 Markdown(.md)이나 텍스트(.txt) 파일로 내려받으세요. 파일 이름은 채팅 제목과 날짜로 정해집니다."],
      ["설정", "제목 스타일, 메시지 사이 간격, 시간 표시를 바꿀 수 있는 설정 페이지."],
      ["메시지 순서", "긴 채팅의 메시지가 올바른 순서로 저장됩니다.", "fix"],
    ],
    pt: [
      ["Salvar como arquivo", "Baixe uma conversa como arquivo Markdown (.md) ou de texto (.txt), com o nome da conversa e a data."],
      ["Configurações", "Uma página de configurações para o estilo dos títulos, o espaço entre mensagens e a data e hora."],
      ["Ordem das mensagens", "As mensagens de conversas longas são salvas na ordem certa.", "fix"],
    ],
    ru: [
      ["Сохранение в файл", "Скачивайте чат в файл Markdown (.md) или текстовый (.txt) с названием чата и датой."],
      ["Настройки", "Страница настроек для стиля заголовков, отступов между сообщениями и отметки времени."],
      ["Порядок сообщений", "Сообщения длинных чатов сохраняются в правильном порядке.", "fix"],
    ],
    tr: [
      ["Dosya olarak kaydet", "Bir sohbeti, sohbetin adı ve tarihle adlandırılan Markdown (.md) ya da metin (.txt) dosyası olarak indirin."],
      ["Ayarlar", "Başlık stili, mesajlar arasındaki boşluk ve zaman damgası için bir ayarlar sayfası."],
      ["Mesaj sırası", "Uzun sohbetlerin mesajları doğru sırayla kaydedilir.", "fix"],
    ],
    zh: [
      ["另存为文件", "将聊天下载为 Markdown（.md）或文本（.txt）文件，文件名包含聊天标题和日期。"],
      ["设置", "设置页面可调整标题样式、消息间距和时间戳。"],
      ["消息顺序", "长聊天中的消息会按正确顺序保存。", "fix"],
    ],
  },
  "0.1.0": {
    en: [
      ["The first version", "Copy a ChatGPT chat to the clipboard as Markdown, with its code blocks, lists and links."],
    ],
    de: [
      ["Die erste Version", "Kopiere einen ChatGPT-Chat als Markdown in die Zwischenablage, mit Codeblöcken, Listen und Links."],
    ],
    es: [
      ["La primera versión", "Copia un chat de ChatGPT al portapapeles como Markdown, con sus bloques de código, listas y enlaces."],
    ],
    fr: [
      ["La première version", "Copiez une conversation ChatGPT dans le presse-papiers en Markdown, avec ses blocs de code, listes et liens."],
    ],
    hi: [
      ["पहला वर्ज़न", "ChatGPT चैट को Markdown के रूप में क्लिपबोर्ड पर कॉपी करें, उसके कोड ब्लॉक, सूचियों और लिंक के साथ।"],
    ],
    id: [
      ["Versi pertama", "Salin obrolan ChatGPT ke papan klip sebagai Markdown, lengkap dengan blok kode, daftar, dan tautannya."],
    ],
    it: [
      ["La prima versione", "Copia una chat di ChatGPT negli appunti in Markdown, con i suoi blocchi di codice, elenchi e link."],
    ],
    ja: [
      ["最初のバージョン", "ChatGPT のチャットを、コードブロック、リスト、リンクを含めて Markdown でクリップボードにコピーできます。"],
    ],
    ko: [
      ["첫 버전", "ChatGPT 채팅을 코드 블록, 목록, 링크와 함께 Markdown으로 클립보드에 복사합니다."],
    ],
    pt: [
      ["A primeira versão", "Copie uma conversa do ChatGPT para a área de transferência em Markdown, com blocos de código, listas e links."],
    ],
    ru: [
      ["Первая версия", "Копирование чата ChatGPT в буфер обмена в формате Markdown, с блоками кода, списками и ссылками."],
    ],
    tr: [
      ["İlk sürüm", "Bir ChatGPT sohbetini kod blokları, listeleri ve bağlantılarıyla Markdown olarak panoya kopyalayın."],
    ],
    zh: [
      ["第一个版本", "将 ChatGPT 聊天以 Markdown 格式复制到剪贴板，保留代码块、列表和链接。"],
    ],
  },
};

/*
 * The day each version came out (YYYY-MM-DD), for the Patch notes
 * in Settings. Every version in RELEASE_NOTES has one.
 */
export const RELEASE_DATES: Record<string, string> = {
  "3.5.0": "2026-12-23",
  "3.4.0": "2026-12-17",
  "3.3.1": "2026-12-17",
  "3.3.0": "2026-12-16",
  "3.2.0": "2026-12-07",
  "3.1.2": "2026-12-02",
  "3.1.1": "2026-11-25",
  "3.1.0": "2026-11-09",
  "3.0.2": "2026-10-11",
  "3.0.1": "2026-10-11",
  "3.0.0": "2026-10-08",
  "2.3.0": "2026-10-02",
  "2.2.0": "2026-09-30",
  "2.1.0": "2026-09-29",
  "2.0.1": "2026-09-27",
  "2.0.0": "2026-09-24",
  "1.1.0": "2026-09-17",
  "1.0.0": "2026-09-09",
  "0.2.0": "2026-08-31",
  "0.1.0": "2026-08-29",
};

/* chrome.storage.local: true once the person turned the window off */
export const WHATS_NEW_OFF_KEY = "whatsNewOff";
