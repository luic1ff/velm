// Every word of the interface. The Russian text is the key: say('Закрыть') gives it in the current language.
// Shared by the main process (require) and the UI (<script>). To add a language: a name here and a column below.
(function (root) {
  const LANGUAGES = { ru: 'Русский', uk: 'Українська', en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', pl: 'Polski', ro: 'Română' };
  const TABLE = `
Новая вкладка|Нова вкладка|New tab|Neuer Tab|Nueva pestaña|Nouvel onglet|Nowa karta|Filă nouă
Новая вкладка (Ctrl + T)|Нова вкладка (Ctrl + T)|New tab (Ctrl + T)|Neuer Tab (Strg + T)|Nueva pestaña (Ctrl + T)|Nouvel onglet (Ctrl + T)|Nowa karta (Ctrl + T)|Filă nouă (Ctrl + T)
Новая|Нова|New|Neu|Nueva|Nouveau|Nowa|Nouă
Вкладки|Вкладки|Tabs|Tabs|Pestañas|Onglets|Karty|File
Закрыть вкладку|Закрити вкладку|Close tab|Tab schließen|Cerrar pestaña|Fermer l’onglet|Zamknij kartę|Închide fila
Спит|Спить|Asleep|Schläft|En reposo|En veille|Uśpiona|Doarme
открыта|відкрита|open|geöffnet|abierta|ouvert|otwarta|deschisă
Открыть|Відкрити|Open|Öffnen|Abrir|Ouvrir|Otwórz|Deschide
Назад|Назад|Back|Zurück|Atrás|Retour|Wstecz|Înapoi
Назад (Alt + ←)|Назад (Alt + ←)|Back (Alt + ←)|Zurück (Alt + ←)|Atrás (Alt + ←)|Retour (Alt + ←)|Wstecz (Alt + ←)|Înapoi (Alt + ←)
Вперёд|Вперед|Forward|Vorwärts|Adelante|Suivant|Dalej|Înainte
Обновить|Оновити|Reload|Neu laden|Recargar|Actualiser|Odśwież|Reîncarcă
Меню|Меню|Menu|Menü|Menú|Menu|Menu|Meniu
Поиск или адрес|Пошук або адреса|Search or address|Suche oder Adresse|Buscar o escribir dirección|Recherche ou adresse|Szukaj lub wpisz adres|Căutare sau adresă
Поиск и команды|Пошук і команди|Search and commands|Suche und Befehle|Búsqueda y comandos|Recherche et commandes|Szukanie i polecenia|Căutare și comenzi
Адрес, поиск или команда|Адреса, пошук або команда|Address, search or command|Adresse, Suche oder Befehl|Dirección, búsqueda o comando|Adresse, recherche ou commande|Adres, wyszukiwanie lub polecenie|Adresă, căutare sau comandă
Адрес, поиск и команды (Ctrl + K)|Адреса, пошук і команди (Ctrl + K)|Address, search and commands (Ctrl + K)|Adresse, Suche und Befehle (Strg + K)|Dirección, búsqueda y comandos (Ctrl + K)|Adresse, recherche et commandes (Ctrl + K)|Adres, szukanie i polecenia (Ctrl + K)|Adresă, căutare și comenzi (Ctrl + K)
Адрес, поиск и команды (Ctrl + K). Колёсико листает вкладки.|Адреса, пошук і команди (Ctrl + K). Коліщатко гортає вкладки.|Address, search and commands (Ctrl + K). The wheel flips through tabs.|Adresse, Suche und Befehle (Strg + K). Das Mausrad wechselt die Tabs.|Dirección, búsqueda y comandos (Ctrl + K). La rueda cambia de pestaña.|Adresse, recherche et commandes (Ctrl + K). La molette fait défiler les onglets.|Adres, szukanie i polecenia (Ctrl + K). Kółko myszy przełącza karty.|Adresă, căutare și comenzi (Ctrl + K). Rotița schimbă filele.
Свернуть|Згорнути|Minimize|Minimieren|Minimizar|Réduire|Minimalizuj|Minimizează
Развернуть|Розгорнути|Maximize|Maximieren|Maximizar|Agrandir|Maksymalizuj|Maximizează
Закрыть Velm|Закрити Velm|Close Velm|Velm schließen|Cerrar Velm|Fermer Velm|Zamknij Velm|Închide Velm
Закрыть|Закрити|Close|Schließen|Cerrar|Fermer|Zamknij|Închide
Закрыть (Esc)|Закрити (Esc)|Close (Esc)|Schließen (Esc)|Cerrar (Esc)|Fermer (Échap)|Zamknij (Esc)|Închide (Esc)
Два экрана|Два екрани|Split view|Geteilte Ansicht|Pantalla dividida|Écran partagé|Dwa ekrany|Două ecrane
Убрать второй экран|Прибрати другий екран|Close split view|Geteilte Ansicht beenden|Quitar pantalla dividida|Quitter l’écran partagé|Zamknij drugi ekran|Închide al doilea ecran
Усыпить остальные|Приспати інші|Put others to sleep|Andere schlafen legen|Suspender las demás|Mettre les autres en veille|Uśpij pozostałe|Adoarme celelalte
Усыпить остальные вкладки|Приспати інші вкладки|Put other tabs to sleep|Andere Tabs schlafen legen|Suspender las demás pestañas|Mettre les autres onglets en veille|Uśpij pozostałe karty|Adoarme celelalte file
Вернуть закрытую вкладку|Повернути закриту вкладку|Reopen closed tab|Geschlossenen Tab öffnen|Reabrir pestaña cerrada|Rouvrir l’onglet fermé|Przywróć zamkniętą kartę|Redeschide fila închisă
Расположение вкладок|Розташування вкладок|Tab position|Position der Tabs|Posición de las pestañas|Position des onglets|Położenie kart|Poziția filelor
Вкладки сбоку|Вкладки збоку|Tabs on the side|Tabs an der Seite|Pestañas al lado|Onglets sur le côté|Karty z boku|File în lateral
Вкладки сверху|Вкладки зверху|Tabs on top|Tabs oben|Pestañas arriba|Onglets en haut|Karty u góry|File sus
Без панелей|Без панелей|No panels|Ohne Leisten|Sin barras|Sans barres|Bez paneli|Fără panouri
Сбоку|Збоку|Side|Seitlich|Al lado|Côté|Z boku|Lateral
Сверху|Зверху|Top|Oben|Arriba|Haut|U góry|Sus
Закладки|Закладки|Bookmarks|Lesezeichen|Marcadores|Favoris|Zakładki|Marcaje
История|Історія|History|Verlauf|Historial|Historique|Historia|Istoric
Загрузки|Завантаження|Downloads|Downloads|Descargas|Téléchargements|Pobrane|Descărcări
Загрузки (Ctrl + J)|Завантаження (Ctrl + J)|Downloads (Ctrl + J)|Downloads (Strg + J)|Descargas (Ctrl + J)|Téléchargements (Ctrl + J)|Pobrane (Ctrl + J)|Descărcări (Ctrl + J)
Настройки|Налаштування|Settings|Einstellungen|Ajustes|Réglages|Ustawienia|Setări
Библиотека|Бібліотека|Library|Bibliothek|Biblioteca|Bibliothèque|Biblioteka|Bibliotecă
Добавить в закладки|Додати до закладок|Add bookmark|Lesezeichen setzen|Añadir a marcadores|Ajouter aux favoris|Dodaj do zakładek|Adaugă la marcaje
Убрать из закладок|Прибрати із закладок|Remove bookmark|Lesezeichen entfernen|Quitar de marcadores|Retirer des favoris|Usuń z zakładek|Elimină din marcaje
Закладок пока нет. Откройте сайт и нажмите Ctrl + D.|Закладок ще немає. Відкрийте сайт і натисніть Ctrl + D.|No bookmarks yet. Open a site and press Ctrl + D.|Noch keine Lesezeichen. Öffnen Sie eine Seite und drücken Sie Strg + D.|Aún no hay marcadores. Abre un sitio y pulsa Ctrl + D.|Pas encore de favoris. Ouvrez un site et appuyez sur Ctrl + D.|Nie ma jeszcze zakładek. Otwórz stronę i naciśnij Ctrl + D.|Încă nu există marcaje. Deschideți un site și apăsați Ctrl + D.
История пуста.|Історія порожня.|History is empty.|Der Verlauf ist leer.|El historial está vacío.|L’historique est vide.|Historia jest pusta.|Istoricul este gol.
Скачанные файлы появятся здесь.|Завантажені файли з’являться тут.|Downloaded files will appear here.|Heruntergeladene Dateien erscheinen hier.|Los archivos descargados aparecerán aquí.|Les fichiers téléchargés apparaîtront ici.|Tutaj pojawią się pobrane pliki.|Fișierele descărcate vor apărea aici.
Найти в истории|Знайти в історії|Search history|Verlauf durchsuchen|Buscar en el historial|Rechercher dans l’historique|Szukaj w historii|Caută în istoric
Найти в закладках|Знайти в закладках|Search bookmarks|Lesezeichen durchsuchen|Buscar en marcadores|Rechercher dans les favoris|Szukaj w zakładkach|Caută în marcaje
Ничего не нашлось.|Нічого не знайдено.|Nothing found.|Nichts gefunden.|No se encontró nada.|Aucun résultat.|Nic nie znaleziono.|Nu s-a găsit nimic.
Очистить историю|Очистити історію|Clear history|Verlauf löschen|Borrar historial|Effacer l’historique|Wyczyść historię|Șterge istoricul
Удалить всю историю?|Видалити всю історію?|Delete all history?|Gesamten Verlauf löschen?|¿Borrar todo el historial?|Effacer tout l’historique ?|Usunąć całą historię?|Ștergeți tot istoricul?
Удалить из истории|Видалити з історії|Remove from history|Aus dem Verlauf entfernen|Quitar del historial|Retirer de l’historique|Usuń z historii|Elimină din istoric
Сегодня|Сьогодні|Today|Heute|Hoy|Aujourd’hui|Dzisiaj|Astăzi
Вчера|Вчора|Yesterday|Gestern|Ayer|Hier|Wczoraj|Ieri
КБ|КБ|KB|KB|KB|Ko|KB|KB
МБ|МБ|MB|MB|MB|Mo|MB|MB
ГБ|ГБ|GB|GB|GB|Go|GB|GB
{got} из {total}|{got} з {total}|{got} of {total}|{got} von {total}|{got} de {total}|{got} sur {total}|{got} z {total}|{got} din {total}
Пауза|Пауза|Pause|Pause|Pausa|Pause|Wstrzymaj|Pauză
На паузе|На паузі|Paused|Pausiert|En pausa|En pause|Wstrzymano|În pauză
Продолжить|Продовжити|Resume|Fortsetzen|Reanudar|Reprendre|Wznów|Continuă
Отменить|Скасувати|Cancel|Abbrechen|Cancelar|Annuler|Anuluj|Anulează
Отменено|Скасовано|Cancelled|Abgebrochen|Cancelada|Annulé|Anulowano|Anulată
Не скачалось|Не завантажилося|Failed|Fehlgeschlagen|Error|Échec|Nie pobrano|Descărcarea a eșuat
Показать в папке|Показати в папці|Show in folder|Im Ordner anzeigen|Mostrar en la carpeta|Afficher dans le dossier|Pokaż w folderze|Arată în dosar
Убрать из списка|Прибрати зі списку|Remove from list|Aus der Liste entfernen|Quitar de la lista|Retirer de la liste|Usuń z listy|Elimină din listă
файл|файл|file|Datei|archivo|fichier|plik|fișier
Страница перестала работать|Сторінка перестала працювати|The page stopped working|Die Seite reagiert nicht mehr|La página dejó de funcionar|La page a cessé de fonctionner|Strona przestała działać|Pagina a încetat să funcționeze
Сайт не открылся|Сайт не відкрився|The site didn’t open|Die Seite wurde nicht geöffnet|El sitio no se abrió|Le site ne s’est pas ouvert|Strona się nie otworzyła|Site-ul nu s-a deschis
Попробовать ещё раз|Спробувати ще раз|Try again|Erneut versuchen|Reintentar|Réessayer|Spróbuj ponownie|Încearcă din nou
Обычно помогает открыть её заново.|Зазвичай допомагає відкрити її знову.|Opening it again usually helps.|Meist hilft es, sie neu zu öffnen.|Suele bastar con abrirla de nuevo.|La rouvrir suffit généralement.|Zwykle pomaga otwarcie jej ponownie.|De obicei ajută să o deschideți din nou.
Нет подключения к интернету.|Немає підключення до інтернету.|No internet connection.|Keine Internetverbindung.|No hay conexión a internet.|Pas de connexion à Internet.|Brak połączenia z internetem.|Nu există conexiune la internet.
Адрес {host} не найден. Проверьте, нет ли опечатки.|Адресу {host} не знайдено. Перевірте, чи немає помилки.|The address {host} wasn’t found. Check it for typos.|Die Adresse {host} wurde nicht gefunden. Prüfen Sie sie auf Tippfehler.|No se encontró la dirección {host}. Comprueba que esté bien escrita.|L’adresse {host} est introuvable. Vérifiez l’orthographe.|Nie znaleziono adresu {host}. Sprawdź, czy nie ma literówki.|Adresa {host} nu a fost găsită. Verificați dacă este scrisă corect.
{host} слишком долго не отвечает.|{host} надто довго не відповідає.|{host} is taking too long to respond.|{host} antwortet nicht rechtzeitig.|{host} tarda demasiado en responder.|{host} met trop de temps à répondre.|{host} zbyt długo nie odpowiada.|{host} răspunde prea greu.
У {host} не в порядке сертификат. Соединение может быть небезопасным, поэтому Velm его не открыл.|У {host} проблема із сертифікатом. З’єднання може бути небезпечним, тому Velm його не відкрив.|{host} has a certificate problem. The connection may be unsafe, so Velm didn’t open it.|Mit dem Zertifikat von {host} stimmt etwas nicht. Die Verbindung ist möglicherweise unsicher, daher hat Velm sie nicht geöffnet.|Hay un problema con el certificado de {host}. La conexión puede no ser segura, por eso Velm no la abrió.|Le certificat de {host} pose problème. La connexion n’est peut-être pas sûre, Velm ne l’a donc pas ouverte.|Certyfikat {host} budzi wątpliwości. Połączenie może być niebezpieczne, dlatego Velm go nie otworzył.|{host} are o problemă cu certificatul. Conexiunea poate fi nesigură, așa că Velm nu l-a deschis.
{host} не отвечает. Код: {code}.|{host} не відповідає. Код: {code}.|{host} isn’t responding. Code: {code}.|{host} antwortet nicht. Code: {code}.|{host} no responde. Código: {code}.|{host} ne répond pas. Code : {code}.|{host} nie odpowiada. Kod: {code}.|{host} nu răspunde. Cod: {code}.
Не защищено|Не захищено|Not secure|Nicht sicher|No es seguro|Non sécurisé|Niezabezpieczona|Nesecurizat
Защита|Захист|Protection|Schutz|Protección|Protection|Ochrona|Protecție
Не удалось загрузить фильтры. Проверьте интернет и перезапустите Velm.|Не вдалося завантажити фільтри. Перевірте інтернет і перезапустіть Velm.|Couldn’t load the filters. Check your connection and restart Velm.|Filter konnten nicht geladen werden. Prüfen Sie die Verbindung und starten Sie Velm neu.|No se pudieron cargar los filtros. Comprueba la conexión y reinicia Velm.|Impossible de charger les filtres. Vérifiez la connexion et relancez Velm.|Nie udało się wczytać filtrów. Sprawdź internet i uruchom Velm ponownie.|Filtrele nu s-au încărcat. Verificați conexiunea și reporniți Velm.
Реклама и трекеры разрешены.|Рекламу й трекери дозволено.|Ads and trackers are allowed.|Werbung und Tracker sind erlaubt.|Se permiten anuncios y rastreadores.|Publicités et traqueurs autorisés.|Reklamy i skrypty śledzące są dozwolone.|Reclamele și elementele de urmărire sunt permise.
Фильтры загружаются…|Фільтри завантажуються…|Loading filters…|Filter werden geladen…|Cargando filtros…|Chargement des filtres…|Wczytywanie filtrów…|Se încarcă filtrele…
Скрыто на этой странице: {n}|Приховано на цій сторінці: {n}|Hidden on this page: {n}|Auf dieser Seite ausgeblendet: {n}|Ocultos en esta página: {n}|Masqués sur cette page : {n}|Ukryto na tej stronie: {n}|Ascunse pe această pagină: {n}
Реклама и трекеры блокируются.|Реклама й трекери блокуються.|Ads and trackers are blocked.|Werbung und Tracker werden blockiert.|Se bloquean anuncios y rastreadores.|Publicités et traqueurs bloqués.|Reklamy i skrypty śledzące są blokowane.|Reclamele și elementele de urmărire sunt blocate.
Светлая тема|Світла тема|Light theme|Helles Design|Tema claro|Thème clair|Jasny motyw|Temă deschisă
Тёмная тема|Темна тема|Dark theme|Dunkles Design|Tema oscuro|Thème sombre|Ciemny motyw|Temă întunecată
Затемнять сайты|Затемнювати сайти|Darken sites|Seiten abdunkeln|Oscurecer sitios|Assombrir les sites|Przyciemniaj strony|Întunecă site-urile
Не затемнять сайты|Не затемнювати сайти|Don’t darken sites|Seiten nicht abdunkeln|No oscurecer sitios|Ne pas assombrir les sites|Nie przyciemniaj stron|Nu întuneca site-urile
Для сайтов, у которых нет своей тёмной темы|Для сайтів, що не мають своєї темної теми|For sites without a dark theme of their own|Für Seiten ohne eigenes dunkles Design|Para sitios sin tema oscuro propio|Pour les sites sans thème sombre|Dla stron bez własnego ciemnego motywu|Pentru site-urile fără temă întunecată proprie
Тема|Тема|Theme|Design|Tema|Thème|Motyw|Temă
Как в системе|Як у системі|System|System|Sistema|Système|Systemowy|Ca în sistem
Светлая|Світла|Light|Hell|Claro|Clair|Jasny|Deschisă
Тёмная|Темна|Dark|Dunkel|Oscuro|Sombre|Ciemny|Întunecată
Цвет светлой темы|Колір світлої теми|Light theme colour|Farbe des hellen Designs|Color del tema claro|Couleur du thème clair|Kolor jasnego motywu|Culoarea temei deschise
Цвет тёмной темы|Колір темної теми|Dark theme colour|Farbe des dunklen Designs|Color del tema oscuro|Couleur du thème sombre|Kolor ciemnego motywu|Culoarea temei întunecate
Под цвет сайта|Під колір сайту|Match the site|Wie die Seite|Según el sitio|Selon le site|Jak strona|După site
Мята|М’ята|Mint|Minze|Menta|Menthe|Mięta|Mentă
Море|Море|Sea|Meer|Mar|Mer|Morze|Mare
Небо|Небо|Sky|Himmel|Cielo|Ciel|Niebo|Cer
Лаванда|Лаванда|Lavender|Lavendel|Lavanda|Lavande|Lawenda|Lavandă
Роза|Троянда|Rose|Rose|Rosa|Rose|Róża|Trandafir
Персик|Персик|Peach|Pfirsich|Melocotón|Pêche|Brzoskwinia|Piersică
Песок|Пісок|Sand|Sand|Arena|Sable|Piasek|Nisip
Графит|Графіт|Graphite|Graphit|Grafito|Graphite|Grafit|Grafit
Язык|Мова|Language|Sprache|Idioma|Langue|Język|Limbă
Поисковик|Пошуковик|Search engine|Suchmaschine|Buscador|Moteur de recherche|Wyszukiwarka|Motor de căutare
Анимации|Анімації|Animations|Animationen|Animaciones|Animations|Animacje|Animații
Без них всё открывается мгновенно|Без них усе відкривається миттєво|Without them everything opens instantly|Ohne sie öffnet sich alles sofort|Sin ellas todo se abre al instante|Sans elles, tout s’ouvre instantanément|Bez nich wszystko otwiera się od razu|Fără ele, totul se deschide instantaneu
Сервисы Google|Сервіси Google|Google services|Google-Dienste|Servicios de Google|Services Google|Usługi Google|Servicii Google
Кнопка вверху: Почта, Диск и другие|Кнопка вгорі: Пошта, Диск та інші|Button at the top: Mail, Drive and more|Schaltfläche oben: Mail, Drive und mehr|Botón arriba: correo, Drive y más|Bouton en haut : messagerie, Drive, etc.|Przycisk u góry: Poczta, Dysk i inne|Buton sus: Gmail, Drive și altele
ИИ-помощники|ШІ-помічники|AI assistants|KI-Assistenten|Asistentes de IA|Assistants IA|Asystenci AI|Asistenți AI
Кнопка вверху: ChatGPT, Claude и другие|Кнопка вгорі: ChatGPT, Claude та інші|Button at the top: ChatGPT, Claude and more|Schaltfläche oben: ChatGPT, Claude und mehr|Botón arriba: ChatGPT, Claude y más|Bouton en haut : ChatGPT, Claude, etc.|Przycisk u góry: ChatGPT, Claude i inne|Buton sus: ChatGPT, Claude și alții
Подсказки поисковика|Підказки пошуковика|Search suggestions|Suchvorschläge|Sugerencias de búsqueda|Suggestions de recherche|Podpowiedzi wyszukiwania|Sugestii de căutare
Он получает буквы, которые вы вводите в поиск|Він отримує літери, які ви вводите в пошук|The search engine receives the letters you type|Die Suchmaschine erhält die eingegebenen Buchstaben|El buscador recibe las letras que escribes|Le moteur reçoit les lettres que vous tapez|Wyszukiwarka otrzymuje wpisywane litery|Motorul de căutare primește literele pe care le tastați
Прячет рекламу и трекеры|Ховає рекламу й трекери|Hides ads and trackers|Blendet Werbung und Tracker aus|Oculta anuncios y rastreadores|Masque publicités et traqueurs|Ukrywa reklamy i skrypty śledzące|Ascunde reclamele și elementele de urmărire
Спрашивать, куда сохранять файл|Запитувати, куди зберігати файл|Ask where to save files|Nach dem Speicherort fragen|Preguntar dónde guardar los archivos|Demander où enregistrer les fichiers|Pytaj, gdzie zapisać plik|Întreabă unde se salvează fișierele
Иначе всё попадает в папку «Загрузки»|Інакше все потрапляє до папки «Завантаження»|Otherwise they go to the Downloads folder|Sonst landet alles im Ordner „Downloads“|Si no, van a la carpeta Descargas|Sinon, tout va dans le dossier Téléchargements|W przeciwnym razie trafiają do folderu Pobrane|Altfel ajung în dosarul Descărcări
Избранное|Обране|Favourites|Favoriten|Favoritos|Favoris|Ulubione|Favorite
Изменить избранное|Змінити обране|Edit favourites|Favoriten bearbeiten|Editar favoritos|Modifier les favoris|Edytuj ulubione|Modifică favoritele
Готово|Готово|Done|Fertig|Listo|Terminé|Gotowe|Gata
Нажмите на сервис ниже, и он окажется здесь.|Натисніть на сервіс нижче, і він з’явиться тут.|Click a service below and it will appear here.|Klicken Sie unten auf einen Dienst, dann erscheint er hier.|Haz clic en un servicio de abajo y aparecerá aquí.|Cliquez sur un service ci-dessous pour l’ajouter ici.|Kliknij usługę poniżej, a pojawi się tutaj.|Apăsați un serviciu de mai jos și va apărea aici.
Аккаунт|Акаунт|Account|Konto|Cuenta|Compte|Konto|Cont
Поиск|Пошук|Search|Suche|Búsqueda|Recherche|Szukaj|Căutare
Карты|Карти|Maps|Maps|Maps|Maps|Mapy|Hărți
Почта|Пошта|Gmail|Gmail|Gmail|Gmail|Gmail|Gmail
Контакты|Контакти|Contacts|Kontakte|Contactos|Contacts|Kontakty|Contacte
Диск|Диск|Drive|Drive|Drive|Drive|Dysk|Drive
Календарь|Календар|Calendar|Kalender|Calendar|Agenda|Kalendarz|Calendar
Фото|Фото|Photos|Fotos|Fotos|Photos|Zdjęcia|Fotografii
Документы|Документи|Docs|Docs|Documentos|Docs|Dokumenty|Documente
Таблицы|Таблиці|Sheets|Tabellen|Hojas|Sheets|Arkusze|Foi de calcul
Презентации|Презентації|Slides|Präsentationen|Presentaciones|Slides|Prezentacje|Prezentări
Переводчик|Перекладач|Translate|Übersetzer|Traductor|Traduction|Tłumacz|Traducere
Заметки|Нотатки|Keep|Notizen|Keep|Keep|Keep|Keep
Новости|Новини|News|News|Noticias|Actualités|Wiadomości|Știri
Google Переводчик|Google Перекладач|Google Translate|Google Übersetzer|Traductor de Google|Google Traduction|Tłumacz Google|Google Traducere
Google Диск|Google Диск|Google Drive|Google Drive|Google Drive|Google Drive|Dysk Google|Google Drive
Google Документы|Google Документи|Google Docs|Google Docs|Documentos de Google|Google Docs|Dokumenty Google|Google Docs
Google Календарь|Google Календар|Google Calendar|Google Kalender|Google Calendar|Google Agenda|Kalendarz Google|Google Calendar
Google Фото|Google Фото|Google Photos|Google Fotos|Google Fotos|Google Photos|Zdjęcia Google|Google Photos
Загрузка ещё не закончена|Завантаження ще не завершено|A download is still in progress|Ein Download läuft noch|Hay una descarga en curso|Un téléchargement est en cours|Pobieranie jeszcze trwa|O descărcare este încă în curs
Если закрыть Velm, она прервётся.|Якщо закрити Velm, воно перерветься.|Closing Velm will stop it.|Wenn Sie Velm schließen, wird er abgebrochen.|Si cierras Velm, se interrumpirá.|Fermer Velm l’interrompra.|Zamknięcie Velm je przerwie.|Închiderea Velm o va opri.
Остаться|Залишитися|Stay|Bleiben|Quedarse|Rester|Zostań|Rămâi
Уйти|Піти|Leave|Verlassen|Salir|Quitter|Opuść|Ieși
Уйти с этой страницы?|Піти з цієї сторінки?|Leave this page?|Diese Seite verlassen?|¿Salir de esta página?|Quitter cette page ?|Opuścić tę stronę?|Părăsiți pagina?
Несохранённые изменения пропадут.|Незбережені зміни буде втрачено.|Unsaved changes will be lost.|Nicht gespeicherte Änderungen gehen verloren.|Se perderán los cambios sin guardar.|Les modifications non enregistrées seront perdues.|Niezapisane zmiany zostaną utracone.|Modificările nesalvate se vor pierde.
Открыть в новой вкладке|Відкрити в новій вкладці|Open in new tab|In neuem Tab öffnen|Abrir en una pestaña nueva|Ouvrir dans un nouvel onglet|Otwórz w nowej karcie|Deschide în filă nouă
Скопировать ссылку|Скопіювати посилання|Copy link|Link kopieren|Copiar enlace|Copier le lien|Kopiuj link|Copiază linkul
Сохранить картинку|Зберегти зображення|Save image|Bild speichern|Guardar imagen|Enregistrer l’image|Zapisz obraz|Salvează imaginea
Скопировать картинку|Скопіювати зображення|Copy image|Bild kopieren|Copiar imagen|Copier l’image|Kopiuj obraz|Copiază imaginea
Вырезать|Вирізати|Cut|Ausschneiden|Cortar|Couper|Wytnij|Decupează
Копировать|Копіювати|Copy|Kopieren|Copiar|Copier|Kopiuj|Copiază
Вставить|Вставити|Paste|Einfügen|Pegar|Coller|Wklej|Lipește
Выделить всё|Виділити все|Select all|Alles auswählen|Seleccionar todo|Tout sélectionner|Zaznacz wszystko|Selectează tot
Найти «{text}»|Знайти «{text}»|Search for “{text}”|Nach „{text}“ suchen|Buscar «{text}»|Rechercher « {text} »|Szukaj „{text}”|Caută „{text}”
Посмотреть код|Переглянути код|Inspect|Untersuchen|Inspeccionar|Inspecter|Zbadaj|Inspectează
Файла больше нет|Файлу більше немає|The file is gone|Die Datei ist nicht mehr da|El archivo ya no existe|Le fichier n’existe plus|Pliku już nie ma|Fișierul nu mai există
Его удалили или переместили.|Його видалили або перемістили.|It was deleted or moved.|Sie wurde gelöscht oder verschoben.|Se eliminó o se movió.|Il a été supprimé ou déplacé.|Został usunięty lub przeniesiony.|A fost șters sau mutat.
Понятно|Зрозуміло|OK|OK|Entendido|OK|OK|OK
Запустить «{name}»?|Запустити «{name}»?|Run “{name}”?|„{name}“ ausführen?|¿Ejecutar «{name}»?|Lancer « {name} » ?|Uruchomić „{name}”?|Rulați „{name}”?
Это программа. Запускайте её, только если доверяете сайту, с которого она скачана.|Це програма. Запускайте її, лише якщо довіряєте сайту, з якого її завантажено.|This is a program. Run it only if you trust the site it came from.|Das ist ein Programm. Führen Sie es nur aus, wenn Sie der Herkunftsseite vertrauen.|Es un programa. Ejecútalo solo si confías en el sitio del que procede.|C’est un programme. Ne le lancez que si vous faites confiance au site d’origine.|To program. Uruchom go tylko wtedy, gdy ufasz stronie, z której pochodzi.|Acesta este un program. Rulați-l doar dacă aveți încredere în site-ul de pe care provine.
Не запускать|Не запускати|Don’t run|Nicht ausführen|No ejecutar|Ne pas lancer|Nie uruchamiaj|Nu rula
Запустить|Запустити|Run|Ausführen|Ejecutar|Lancer|Uruchom|Rulează
{host} хочет {what}|{host} хоче {what}|{host} wants to {what}|{host} möchte {what}|{host} quiere {what}|{host} souhaite {what}|{host} chce {what}|{host} vrea {what}
использовать камеру или микрофон|використовувати камеру або мікрофон|use your camera or microphone|Kamera oder Mikrofon verwenden|usar la cámara o el micrófono|utiliser la caméra ou le micro|używać kamery lub mikrofonu|să folosească microfonul sau camera
узнать, где вы находитесь|дізнатися, де ви перебуваєте|know where you are|Ihren Standort erfahren|saber dónde estás|connaître votre position|poznać Twoją lokalizację|să știe unde vă aflați
узнать ваше примерное местоположение|дізнатися ваше приблизне місцеперебування|know your approximate location|Ihren ungefähren Standort erfahren|saber tu ubicación aproximada|connaître votre position approximative|poznać Twoją przybliżoną lokalizację|să știe aproximativ unde vă aflați
показывать уведомления|показувати сповіщення|show notifications|Benachrichtigungen anzeigen|mostrar notificaciones|afficher des notifications|wyświetlać powiadomienia|să afișeze notificări
читать буфер обмена|читати буфер обміну|read the clipboard|die Zwischenablage lesen|leer el portapapeles|lire le presse-papiers|odczytywać schowek|să citească clipboardul
подключаться к MIDI-устройствам|підключатися до MIDI-пристроїв|connect to MIDI devices|auf MIDI-Geräte zugreifen|conectarse a dispositivos MIDI|se connecter à des appareils MIDI|łączyć się z urządzeniami MIDI|să se conecteze la dispozitive MIDI
работать с выбранными файлами|працювати з вибраними файлами|work with the files you chose|mit den ausgewählten Dateien arbeiten|trabajar con los archivos elegidos|travailler avec les fichiers choisis|pracować z wybranymi plikami|să lucreze cu fișierele alese
открыть другую программу|відкрити іншу програму|open another program|ein anderes Programm öffnen|abrir otro programa|ouvrir un autre programme|otworzyć inny program|să deschidă alt program
обращаться к устройствам в вашей сети|звертатися до пристроїв у вашій мережі|access devices on your network|auf Geräte in Ihrem Netzwerk zugreifen|acceder a los dispositivos de tu red|accéder aux appareils de votre réseau|łączyć się z urządzeniami w Twojej sieci|să acceseze dispozitivele din rețeaua dvs.
обращаться к программам на этом компьютере|звертатися до програм на цьому комп’ютері|access programs on this computer|auf Programme auf diesem Computer zugreifen|acceder a programas de este equipo|accéder à des programmes de cet ordinateur|łączyć się z programami na tym komputerze|să acceseze programele de pe acest computer
Ответ действует, пока Velm открыт.|Відповідь діє, поки Velm відкритий.|Your answer lasts until Velm is closed.|Die Antwort gilt, bis Velm geschlossen wird.|La respuesta vale hasta cerrar Velm.|La réponse vaut jusqu’à la fermeture de Velm.|Odpowiedź obowiązuje do zamknięcia Velm.|Răspunsul este valabil până la închiderea Velm.
Запретить|Заборонити|Block|Blockieren|Bloquear|Bloquer|Zablokuj|Blochează
Разрешить|Дозволити|Allow|Zulassen|Permitir|Autoriser|Zezwól|Permite
О Velm|Про Velm|About Velm|Über Velm|Acerca de Velm|À propos de Velm|O Velm|Despre Velm
Версия {n}|Версія {n}|Version {n}|Version {n}|Versión {n}|Version {n}|Wersja {n}|Versiunea {n}
Приватность|Приватність|Privacy|Datenschutz|Privacidad|Confidentialité|Prywatność|Confidențialitate
Лицензии|Ліцензії|Licences|Lizenzen|Licencias|Licences|Licencje|Licențe
У Velm нет своих серверов, аккаунтов и сбора статистики. Те, кто делает Velm, не получают данных о вас.|Velm не має власних серверів, акаунтів і збору статистики. Ті, хто робить Velm, не отримують даних про вас.|Velm has no servers, accounts or analytics of its own. The people who make Velm receive no data about you.|Velm hat keine eigenen Server, Konten oder Statistiken. Die Entwickler von Velm erhalten keine Daten über Sie.|Velm no tiene servidores, cuentas ni estadísticas propias. Quienes hacen Velm no reciben datos sobre ti.|Velm n’a ni serveurs, ni comptes, ni statistiques. Les créateurs de Velm ne reçoivent aucune donnée sur vous.|Velm nie ma własnych serwerów, kont ani statystyk. Twórcy Velm nie otrzymują danych o Tobie.|Velm nu are servere, conturi sau analize proprii. Creatorii Velm nu primesc nicio informație despre dvs.
История, закладки, вкладки, список загрузок и настройки хранятся только на этом компьютере.|Історія, закладки, вкладки, список завантажень і налаштування зберігаються лише на цьому комп’ютері.|History, bookmarks, tabs, the download list and settings are kept only on this computer.|Verlauf, Lesezeichen, Tabs, Downloadliste und Einstellungen bleiben nur auf diesem Computer.|El historial, los marcadores, las pestañas, la lista de descargas y los ajustes se guardan solo en este equipo.|L’historique, les favoris, les onglets, la liste des téléchargements et les réglages restent sur cet ordinateur.|Historia, zakładki, karty, lista pobranych plików i ustawienia są przechowywane tylko na tym komputerze.|Istoricul, marcajele, filele, lista de descărcări și setările se păstrează numai pe acest computer.
Сайты, которые вы открываете, видят ваш IP-адрес и могут сохранять cookie, как в любом браузере. У них свои правила.|Сайти, які ви відкриваєте, бачать вашу IP-адресу й можуть зберігати cookie, як у будь-якому браузері. У них свої правила.|Sites you open see your IP address and may store cookies, as in any browser. They have their own rules.|Geöffnete Seiten sehen Ihre IP-Adresse und können Cookies speichern, wie in jedem Browser. Für sie gelten eigene Regeln.|Los sitios que abres ven tu dirección IP y pueden guardar cookies, como en cualquier navegador. Tienen sus propias normas.|Les sites que vous ouvrez voient votre adresse IP et peuvent enregistrer des cookies, comme dans tout navigateur. Ils ont leurs propres règles.|Otwierane strony widzą Twój adres IP i mogą zapisywać pliki cookie, jak w każdej przeglądarce. Mają własne zasady.|Site-urile deschise văd adresa dvs. IP și pot stoca cookie-uri, ca în orice browser. Ele au propriile reguli.
Поисковые запросы получает выбранный поисковик. Если подсказки включены, он получает и буквы по мере ввода, но без cookie.|Пошукові запити отримує вибраний пошуковик. Якщо підказки ввімкнено, він отримує й літери під час введення, але без cookie.|Searches go to the search engine you chose. With suggestions on, it also receives letters as you type, without cookies.|Suchanfragen gehen an die gewählte Suchmaschine. Sind Vorschläge aktiv, erhält sie auch die Buchstaben beim Tippen, jedoch ohne Cookies.|Las búsquedas van al buscador elegido. Con las sugerencias activadas, también recibe las letras mientras escribes, sin cookies.|Les recherches vont au moteur choisi. Si les suggestions sont activées, il reçoit aussi les lettres tapées, sans cookies.|Zapytania trafiają do wybranej wyszukiwarki. Przy włączonych podpowiedziach otrzymuje ona też litery w trakcie pisania, bez plików cookie.|Căutările ajung la motorul de căutare ales. Cu sugestiile pornite, acesta primește și literele tastate, fără cookie-uri.
Фильтры рекламы Velm скачивает с GitHub, а словарь для проверки правописания — с сервера Google. Эти серверы видят ваш IP-адрес.|Фільтри реклами Velm завантажує з GitHub, а словник для перевірки правопису — із сервера Google. Ці сервери бачать вашу IP-адресу.|Velm downloads ad filters from GitHub and the spelling dictionary from a Google server. These servers see your IP address.|Velm lädt Werbefilter von GitHub und das Wörterbuch für die Rechtschreibprüfung von einem Google-Server. Diese Server sehen Ihre IP-Adresse.|Velm descarga los filtros de anuncios de GitHub y el diccionario ortográfico de un servidor de Google. Esos servidores ven tu dirección IP.|Velm télécharge les filtres publicitaires depuis GitHub et le dictionnaire orthographique depuis un serveur Google. Ces serveurs voient votre adresse IP.|Velm pobiera filtry reklam z GitHuba, a słownik do sprawdzania pisowni z serwera Google. Te serwery widzą Twój adres IP.|Velm descarcă filtrele de reclame de pe GitHub, iar dicționarul ortografic de pe un server Google. Aceste servere văd adresa dvs. IP.
Удалить данные сайтов|Видалити дані сайтів|Delete site data|Websitedaten löschen|Borrar datos de los sitios|Effacer les données des sites|Usuń dane stron|Șterge datele site-urilor
Удалить cookie и данные всех сайтов?|Видалити cookie й дані всіх сайтів?|Delete cookies and data of all sites?|Cookies und Daten aller Seiten löschen?|¿Borrar las cookies y los datos de todos los sitios?|Effacer les cookies et les données de tous les sites ?|Usunąć pliki cookie i dane wszystkich stron?|Ștergeți cookie-urile și datele tuturor site-urilor?
Вы выйдете из аккаунтов на сайтах. История и закладки останутся.|Ви вийдете з акаунтів на сайтах. Історія й закладки залишаться.|You will be signed out of sites. History and bookmarks will stay.|Sie werden auf Seiten abgemeldet. Verlauf und Lesezeichen bleiben.|Se cerrará tu sesión en los sitios. El historial y los marcadores se conservan.|Vous serez déconnecté des sites. L’historique et les favoris seront conservés.|Nastąpi wylogowanie ze stron. Historia i zakładki zostaną.|Veți fi deconectat de pe site-uri. Istoricul și marcajele rămân.
Ctrl|Ctrl|Ctrl|Strg|Ctrl|Ctrl|Ctrl|Ctrl
Shift|Shift|Shift|Umschalt|Mayús|Maj|Shift|Shift
Пробел|Пробіл|Space|Leertaste|Espacio|Espace|Spacja|Spațiu
Горячие клавиши|Гарячі клавіші|Keyboard shortcuts|Tastenkürzel|Atajos de teclado|Raccourcis clavier|Skróty klawiszowe|Comenzi rapide
Страница|Сторінка|Page|Seite|Página|Page|Strona|Pagină
Окно|Вікно|Window|Fenster|Ventana|Fenêtre|Okno|Fereastră
Адрес страницы|Адреса сторінки|Page address|Seitenadresse|Dirección de la página|Adresse de la page|Adres strony|Adresa paginii
Следующая вкладка|Наступна вкладка|Next tab|Nächster Tab|Pestaña siguiente|Onglet suivant|Następna karta|Fila următoare
Предыдущая вкладка|Попередня вкладка|Previous tab|Vorheriger Tab|Pestaña anterior|Onglet précédent|Poprzednia karta|Fila precedentă
Вкладка по номеру|Вкладка за номером|Tab by number|Tab nach Nummer|Pestaña por número|Onglet par numéro|Karta według numeru|Fila după număr
Крупнее|Більше|Zoom in|Vergrößern|Ampliar|Agrandir|Powiększ|Mai mare
Мельче|Менше|Zoom out|Verkleinern|Reducir|Réduire|Pomniejsz|Mai mic
Обычный размер|Звичайний розмір|Actual size|Originalgröße|Tamaño normal|Taille normale|Normalny rozmiar|Dimensiune reală
Во весь экран|На весь екран|Full screen|Vollbild|Pantalla completa|Plein écran|Pełny ekran|Ecran complet
Инструменты разработчика|Інструменти розробника|Developer tools|Entwicklertools|Herramientas de desarrollo|Outils de développement|Narzędzia deweloperskie|Instrumente pentru dezvoltatori
Голосовой ввод (Ctrl + Shift + Пробел)|Голосове введення (Ctrl + Shift + Пробіл)|Voice input (Ctrl + Shift + Space)|Spracheingabe (Strg + Umschalt + Leertaste)|Entrada por voz (Ctrl + Mayús + Espacio)|Saisie vocale (Ctrl + Maj + Espace)|Wprowadzanie głosowe (Ctrl + Shift + Spacja)|Introducere vocală (Ctrl + Shift + Spațiu)
Голосовой ввод|Голосове введення|Voice input|Spracheingabe|Entrada por voz|Saisie vocale|Wprowadzanie głosowe|Introducere vocală
Когда вы нажимаете на микрофон в поиске, вас слушает Windows, а речь распознаёт Microsoft. Velm получает только готовый текст.|Коли ви натискаєте на мікрофон у пошуку, вас слухає Windows, а мовлення розпізнає Microsoft. Velm отримує лише готовий текст.|When you press the microphone in search, Windows listens and Microsoft recognizes the speech. Velm only gets the finished text.|Wenn Sie in der Suche auf das Mikrofon klicken, hört Windows zu und Microsoft erkennt die Sprache. Velm erhält nur den fertigen Text.|Al pulsar el micrófono en la búsqueda, Windows escucha y Microsoft reconoce la voz. Velm solo recibe el texto final.|Quand vous cliquez sur le micro dans la recherche, Windows écoute et Microsoft reconnaît la parole. Velm ne reçoit que le texte final.|Po kliknięciu mikrofonu w wyszukiwaniu słucha Windows, a mowę rozpoznaje Microsoft. Velm otrzymuje tylko gotowy tekst.|Când apăsați microfonul din căutare, Windows ascultă, iar Microsoft recunoaște vorbirea. Velm primește doar textul final.
Найти на странице|Знайти на сторінці|Find on page|Auf der Seite suchen|Buscar en la página|Rechercher dans la page|Znajdź na stronie|Caută în pagină
Предыдущее|Попереднє|Previous|Vorheriger Treffer|Anterior|Précédent|Poprzednie|Precedentul
Предыдущее (Shift + Enter)|Попереднє (Shift + Enter)|Previous (Shift + Enter)|Vorheriger Treffer (Umschalt + Enter)|Anterior (Mayús + Intro)|Précédent (Maj + Entrée)|Poprzednie (Shift + Enter)|Precedentul (Shift + Enter)
Следующее|Наступне|Next|Nächster Treffer|Siguiente|Suivant|Następne|Următorul
Следующее (Enter)|Наступне (Enter)|Next (Enter)|Nächster Treffer (Enter)|Siguiente (Intro)|Suivant (Entrée)|Następne (Enter)|Următorul (Enter)
Видео поверх окон|Відео поверх вікон|Picture in picture|Bild im Bild|Imagen en imagen|Image dans l’image|Obraz w obrazie|Video deasupra ferestrelor
Приватное окно|Приватне вікно|Private window|Privates Fenster|Ventana privada|Fenêtre privée|Okno prywatne|Fereastră privată
Открыть в приватном окне|Відкрити в приватному вікні|Open in private window|In privatem Fenster öffnen|Abrir en una ventana privada|Ouvrir dans une fenêtre privée|Otwórz w oknie prywatnym|Deschide în fereastră privată
История, cookie и набранный текст исчезнут, когда вы закроете это окно. Скачанные файлы останутся. Сайты и провайдер по-прежнему видят, что вы открываете.|Історія, cookie та введений текст зникнуть, коли ви закриєте це вікно. Завантажені файли залишаться. Сайти й провайдер і далі бачать, що ви відкриваєте.|History, cookies and typed text disappear when you close this window. Downloaded files stay. Sites and your provider can still see what you open.|Verlauf, Cookies und eingegebener Text verschwinden, wenn Sie dieses Fenster schließen. Heruntergeladene Dateien bleiben. Websites und Ihr Anbieter sehen weiterhin, was Sie öffnen.|El historial, las cookies y el texto escrito desaparecen al cerrar esta ventana. Los archivos descargados se conservan. Los sitios y tu proveedor siguen viendo lo que abres.|L’historique, les cookies et le texte saisi disparaissent à la fermeture de cette fenêtre. Les fichiers téléchargés restent. Les sites et votre fournisseur voient toujours ce que vous ouvrez.|Historia, pliki cookie i wpisany tekst znikną po zamknięciu tego okna. Pobrane pliki zostaną. Strony i dostawca internetu nadal widzą, co otwierasz.|Istoricul, cookie-urile și textul tastat dispar când închideți această fereastră. Fișierele descărcate rămân. Site-urile și furnizorul de internet pot vedea în continuare ce deschideți.
Перенести закладки|Перенести закладки|Import bookmarks|Lesezeichen importieren|Importar marcadores|Importer les favoris|Importuj zakładki|Importă marcaje
Перенести из другого браузера|Перенести з іншого браузера|Import from another browser|Aus einem anderen Browser importieren|Importar de otro navegador|Importer depuis un autre navigateur|Importuj z innej przeglądarki|Importă din alt browser
Других браузеров с закладками не нашлось.|Інших браузерів із закладками не знайдено.|No other browsers with bookmarks were found.|Keine anderen Browser mit Lesezeichen gefunden.|No se encontraron otros navegadores con marcadores.|Aucun autre navigateur avec des favoris n’a été trouvé.|Nie znaleziono innych przeglądarek z zakładkami.|Nu s-au găsit alte browsere cu marcaje.
Velm скопирует закладки к себе. В другом браузере ничего не изменится.|Velm скопіює закладки до себе. В іншому браузері нічого не зміниться.|Velm will copy the bookmarks. Nothing changes in the other browser.|Velm kopiert die Lesezeichen. Im anderen Browser ändert sich nichts.|Velm copiará los marcadores. En el otro navegador no cambia nada.|Velm copiera les favoris. Rien ne change dans l’autre navigateur.|Velm skopiuje zakładki. W drugiej przeglądarce nic się nie zmieni.|Velm va copia marcajele. În celălalt browser nu se schimbă nimic.
Закладок: {n}|Закладок: {n}|Bookmarks: {n}|Lesezeichen: {n}|Marcadores: {n}|Favoris : {n}|Zakładki: {n}|Marcaje: {n}
Добавлено: {n}|Додано: {n}|Added: {n}|Hinzugefügt: {n}|Añadidos: {n}|Ajoutés : {n}|Dodano: {n}|Adăugate: {n}
Все уже есть в Velm|Усі вже є у Velm|All already in Velm|Alle schon in Velm|Ya están todos en Velm|Tous déjà dans Velm|Wszystkie są już w Velm|Toate sunt deja în Velm
Живой островок|Живий острівець|Live island|Lebendige Insel|Isla viva|Îlot vivant|Żywa wyspa|Insulă vie
Музыка из других вкладок и загрузки внизу окна|Музика з інших вкладок і завантаження внизу вікна|Music from other tabs and downloads at the bottom of the window|Musik aus anderen Tabs und Downloads unten im Fenster|Música de otras pestañas y descargas abajo en la ventana|Musique des autres onglets et téléchargements en bas de la fenêtre|Muzyka z innych kart i pobieranie na dole okna|Muzica din alte file și descărcările, în partea de jos a ferestrei
Перейти к вкладке|Перейти до вкладки|Go to tab|Zum Tab wechseln|Ir a la pestaña|Aller à l’onglet|Przejdź do karty|Mergi la filă
Доступ к микрофону|Доступ до мікрофона|Microphone access|Zugriff auf das Mikrofon|Acceso al micrófono|Accès au micro|Dostęp do mikrofonu|Acces la microfon
Доступ к камере|Доступ до камери|Camera access|Zugriff auf die Kamera|Acceso a la cámara|Accès à la caméra|Dostęp do kamery|Acces la cameră
Доступ к камере и микрофону|Доступ до камери й мікрофона|Camera and microphone access|Zugriff auf Kamera und Mikrofon|Acceso a la cámara y al micrófono|Accès à la caméra et au micro|Dostęp do kamery i mikrofonu|Acces la cameră și microfon
Закрыть доступ|Закрити доступ|End access|Zugriff beenden|Quitar el acceso|Couper l’accès|Odbierz dostęp|Oprește accesul
Таймер|Таймер|Timer|Timer|Temporizador|Minuteur|Minutnik|Cronometru
Начать|Почати|Start|Starten|Iniciar|Démarrer|Start|Pornește
Остановить|Зупинити|Stop|Stoppen|Detener|Arrêter|Zatrzymaj|Oprește
Время вышло|Час вийшов|Time’s up|Zeit abgelaufen|Se acabó el tiempo|Temps écoulé|Czas minął|Timpul a expirat
Скрыть|Сховати|Hide|Ausblenden|Ocultar|Masquer|Ukryj|Ascunde
Открыть. Файл можно перетащить отсюда.|Відкрити. Файл можна перетягнути звідси.|Open. You can drag the file from here.|Öffnen. Die Datei lässt sich von hier ziehen.|Abrir. Puedes arrastrar el archivo desde aquí.|Ouvrir. Vous pouvez faire glisser le fichier d’ici.|Otwórz. Plik można stąd przeciągnąć.|Deschide. Fișierul poate fi tras de aici.
Отмена|Скасувати|Cancel|Abbrechen|Cancelar|Annuler|Anuluj|Anulează
Удалить|Видалити|Delete|Löschen|Borrar|Effacer|Usuń|Șterge
Velm собран из свободных компонентов. Нажмите, чтобы прочитать лицензии целиком.|Velm зібрано з вільних компонентів. Натисніть, щоб прочитати ліцензії повністю.|Velm is built from open components. Click to read the full licences.|Velm besteht aus freien Komponenten. Klicken Sie, um die vollständigen Lizenzen zu lesen.|Velm está hecho con componentes libres. Haz clic para leer las licencias completas.|Velm est construit avec des composants libres. Cliquez pour lire les licences complètes.|Velm zbudowano z wolnych komponentów. Kliknij, aby przeczytać pełne licencje.|Velm este construit din componente libere. Apăsați pentru a citi licențele complete.
Названия и логотипы сервисов принадлежат их владельцам. Velm с ними не связан и ими не одобрен.|Назви й логотипи сервісів належать їхнім власникам. Velm не пов’язаний із ними й не схвалений ними.|Service names and logos belong to their owners. Velm is not affiliated with or endorsed by them.|Namen und Logos der Dienste gehören ihren Inhabern. Velm ist nicht mit ihnen verbunden und wird nicht von ihnen unterstützt.|Los nombres y logotipos de los servicios pertenecen a sus dueños. Velm no está afiliado a ellos ni cuenta con su respaldo.|Les noms et logos des services appartiennent à leurs propriétaires. Velm n’est ni affilié à eux ni approuvé par eux.|Nazwy i logo usług należą do ich właścicieli. Velm nie jest z nimi powiązany ani przez nich wspierany.|Numele și logourile serviciilor aparțin proprietarilor lor. Velm nu este afiliat cu aceștia și nici aprobat de ei.
`;
  const codes = Object.keys(LANGUAGES), words = new Map();
  for (const line of TABLE.trim().split('\n')) {
    const row = line.split('|');
    words.set(row[0], row);
  }
  let current = 'ru', column = 0;

  // Returns true when the language has really changed.
  function use(code) {
    if (code === current || !LANGUAGES[code]) return false;
    current = code;
    column = codes.indexOf(code);
    return true;
  }

  function say(text, values) {
    const found = words.get(text)?.[column] || text;
    return values ? found.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) : found;
  }

  // The first system language Velm knows, otherwise English.
  const best = (wanted) => wanted.map((l) => l.toLowerCase().split('-')[0]).find((l) => LANGUAGES[l]) || 'en';

  const api = { LANGUAGES, words, use, say, best, get current() { return current; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VelmLang = api;
})(typeof window === 'undefined' ? globalThis : window);
