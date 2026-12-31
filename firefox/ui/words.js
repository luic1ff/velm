/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Words only this Velm needs, in the order of lang.js: Russian (the key), Ukrainian, English, German, Spanish, French, Polish.
for (const line of `
Защита на этом сайте|Захист на цьому сайті|Protection on this site|Schutz auf dieser Seite|Protección en este sitio|Protection sur ce site|Ochrona na tej stronie
Защита на всех сайтах|Захист на всіх сайтах|Protection on all sites|Schutz auf allen Seiten|Protección en todos los sitios|Protection sur tous les sites|Ochrona na wszystkich stronach
Вы под защитой|Ви під захистом|You are protected|Sie sind geschützt|Estás protegido|Vous êtes protégé|Jesteś pod ochroną
Защита выключена|Захист вимкнено|Protection is off|Schutz ist aus|La protección está desactivada|La protection est désactivée|Ochrona jest wyłączona
Защита выключена на этом сайте|Захист вимкнено на цьому сайті|Protection is off on this site|Schutz ist auf dieser Seite aus|Protección desactivada en este sitio|Protection désactivée sur ce site|Ochrona wyłączona na tej stronie
Не вводите здесь пароли|Не вводьте тут паролі|Do not enter passwords here|Geben Sie hier keine Passwörter ein|No escribas contraseñas aquí|Ne saisissez pas de mot de passe ici|Nie wpisuj tu haseł
Уже открыто|Уже відкрито|Already open|Schon geöffnet|Ya abiertas|Déjà ouverts|Już otwarte
Сайты|Сайти|Sites|Websites|Sitios|Sites|Strony
Закладки и история|Закладки та історія|Bookmarks and history|Lesezeichen und Verlauf|Marcadores e historial|Favoris et historique|Zakładki i historia
Команды|Команди|Commands|Befehle|Comandos|Commandes|Polecenia
Найти в {name}|Знайти в {name}|Search with {name}|Mit {name} suchen|Buscar con {name}|Rechercher avec {name}|Szukaj w {name}
Перейти|Перейти|Go|Wechseln|Ir|Aller|Przejdź
Найти|Знайти|Search|Suchen|Buscar|Rechercher|Szukaj
За последний час|За останню годину|In the last hour|In der letzten Stunde|En la última hora|Dans la dernière heure|W ostatniej godzinie
Сегодня ночью|Сьогодні вночі|Last night|Heute Nacht|Esta madrugada|Cette nuit|Dziś w nocy
Сегодня утром|Сьогодні вранці|This morning|Heute Morgen|Esta mañana|Ce matin|Dziś rano
Сегодня днём|Сьогодні вдень|This afternoon|Heute Nachmittag|Esta tarde|Cet après-midi|Dziś po południu
Сегодня вечером|Сьогодні ввечері|This evening|Heute Abend|Esta noche|Ce soir|Dziś wieczorem
В закладках|У закладках|Bookmarked|Als Lesezeichen gespeichert|En marcadores|Dans les favoris|W zakładkach
Убрано из закладок|Прибрано із закладок|Bookmark removed|Lesezeichen entfernt|Marcador eliminado|Favori supprimé|Usunięto z zakładek
Убрать|Прибрати|Remove|Entfernen|Quitar|Retirer|Usuń
Ждём ответа от {name}|Чекаємо відповіді від {name}|Waiting for {name}|Warten auf {name}|Esperando a {name}|En attente de {name}|Czekamy na {name}
Velm попробует ещё раз через {n} с и откроет сайт сам|Velm спробує ще раз через {n} с і відкриє сайт сам|Velm will try again in {n} s and open the site by itself|Velm versucht es in {n} s erneut und öffnet die Seite selbst|Velm lo intentará de nuevo en {n} s y abrirá el sitio solo|Velm réessaiera dans {n} s et ouvrira le site tout seul|Velm spróbuje ponownie za {n} s i sam otworzy stronę
Пробуем ещё раз…|Пробуємо ще раз…|Trying again…|Neuer Versuch…|Intentándolo de nuevo…|Nouvelle tentative…|Próbujemy ponownie…
Нет интернета|Немає інтернету|No internet|Kein Internet|Sin internet|Pas d’internet|Brak internetu
Velm откроет сайт сам, как только связь появится|Velm відкриє сайт сам, щойно з’явиться зв’язок|Velm will open the site as soon as you are back online|Velm öffnet die Seite, sobald die Verbindung wieder da ist|Velm abrirá el sitio en cuanto vuelva la conexión|Velm ouvrira le site dès le retour de la connexion|Velm otworzy stronę, gdy tylko wróci połączenie
Сайт {name} не отвечает|Сайт {name} не відповідає|{name} is not responding|{name} antwortet nicht|{name} no responde|{name} ne répond pas|{name} nie odpowiada
Возможно, он сейчас не работает. Попробуйте позже.|Можливо, він зараз не працює. Спробуйте пізніше.|It may be down right now. Try again later.|Vielleicht ist die Seite gerade nicht erreichbar. Versuchen Sie es später.|Puede que ahora no funcione. Inténtalo más tarde.|Il est peut-être en panne. Réessayez plus tard.|Być może teraz nie działa. Spróbuj później.
Сайт {name} не нашёлся|Сайт {name} не знайдено|{name} was not found|{name} wurde nicht gefunden|No se encontró {name}|{name} est introuvable|Nie znaleziono {name}
Проверьте, нет ли в адресе ошибки|Перевірте, чи немає в адресі помилки|Check the address for a mistake|Prüfen Sie die Adresse auf Tippfehler|Comprueba si hay un error en la dirección|Vérifiez que l’adresse est correcte|Sprawdź, czy w adresie nie ma błędu
Страница не открылась|Сторінка не відкрилася|The page did not open|Die Seite wurde nicht geöffnet|La página no se abrió|La page ne s’est pas ouverte|Strona się nie otworzyła
Попробовать сейчас|Спробувати зараз|Try now|Jetzt versuchen|Probar ahora|Essayer maintenant|Spróbuj teraz
Подробности|Подробиці|Details|Details|Detalles|Détails|Szczegóły
Эта страница|Ця сторінка|This page|Diese Seite|Esta página|Cette page|Ta strona
Кнопки|Кнопки|Buttons|Knöpfe|Botones|Boutons|Przyciski
Защита и пароли|Захист і паролі|Protection and passwords|Schutz und Passwörter|Protección y contraseñas|Protection et mots de passe|Ochrona i hasła
Назад к настройкам|Назад до налаштувань|Back to settings|Zurück zu den Einstellungen|Volver a los ajustes|Retour aux réglages|Wróć do ustawień
Ниже ещё вкладки: {n}|Нижче ще вкладки: {n}|More tabs below: {n}|Weitere Tabs unten: {n}|Más pestañas abajo: {n}|Autres onglets plus bas : {n}|Więcej kart poniżej: {n}
Velm обновлён: {n}|Velm оновлено: {n}|Velm updated: {n}|Velm aktualisiert: {n}|Velm actualizado: {n}|Velm mis à jour : {n}|Velm zaktualizowany: {n}
Установить сейчас|Встановити зараз|Install now|Jetzt installieren|Instalar ahora|Installer maintenant|Zainstaluj teraz
У вас последняя версия: {n}|У вас остання версія: {n}|You have the latest version: {n}|Sie haben die neueste Version: {n}|Tienes la última versión: {n}|Vous avez la dernière version : {n}|Masz najnowszą wersję: {n}
Закрепить|Закріпити|Pin|Anheften|Fijar|Épingler|Przypnij
Открепить|Відкріпити|Unpin|Lösen|Desfijar|Désépingler|Odepnij
Дублировать|Дублювати|Duplicate|Duplizieren|Duplicar|Dupliquer|Duplikuj
Выключить звук|Вимкнути звук|Mute|Stummschalten|Silenciar|Couper le son|Wycisz
Включить звук|Увімкнути звук|Unmute|Ton einschalten|Activar sonido|Rétablir le son|Włącz dźwięk
Закрыть остальные|Закрити інші|Close others|Andere schließen|Cerrar las demás|Fermer les autres|Zamknij pozostałe
Снимок страницы|Знімок сторінки|Picture of the page|Bildschirmfoto der Seite|Captura de la página|Capture de la page|Zrzut strony
Выделите мышью нужную часть|Виділіть мишею потрібну частину|Select a part with the mouse|Bereich mit der Maus auswählen|Selecciona una parte con el ratón|Sélectionnez une partie à la souris|Zaznacz myszą fragment
Видимая часть|Видима частина|What is seen|Sichtbarer Teil|Parte visible|Partie visible|Widoczna część
Вся страница|Уся сторінка|Whole page|Ganze Seite|Página completa|Page entière|Cała strona
Снимаю…|Знімаю…|Taking the picture…|Wird aufgenommen…|Capturando…|Capture en cours…|Robię zrzut…
Снимок скопирован|Знімок скопійовано|Picture copied|Bild kopiert|Captura copiada|Capture copiée|Zrzut skopiowany
Снимок сохранён|Знімок збережено|Picture saved|Bild gespeichert|Captura guardada|Capture enregistrée|Zrzut zapisany
Сохранить снимок|Зберегти знімок|Save the picture|Bild speichern|Guardar la captura|Enregistrer la capture|Zapisz zrzut
Не получилось сделать снимок|Не вдалося зробити знімок|The picture could not be taken|Das Bild konnte nicht aufgenommen werden|No se pudo hacer la captura|La capture a échoué|Nie udało się zrobić zrzutu
Сделать основным|Зробити основним|Make default|Als Standard festlegen|Hacer predeterminado|Définir par défaut|Ustaw jako domyślną
Основной браузер|Основний браузер|Default browser|Standardbrowser|Navegador predeterminado|Navigateur par défaut|Domyślna przeglądarka
Windows откроет свои настройки, выберите в них Velm|Windows відкриє свої налаштування, виберіть у них Velm|Windows will open its settings, choose Velm there|Windows öffnet seine Einstellungen, wählen Sie dort Velm|Windows abrirá sus ajustes, elige Velm allí|Windows ouvrira ses paramètres, choisissez-y Velm|Windows otworzy swoje ustawienia, wybierz w nich Velm
Ссылки из других программ открываются здесь|Посилання з інших програм відкриваються тут|Links from other programs open here|Links aus anderen Programmen öffnen sich hier|Los enlaces de otros programas se abren aquí|Les liens des autres programmes s’ouvrent ici|Odnośniki z innych programów otwierają się tutaj
Вперёд (Alt + →)|Вперед (Alt + →)|Forward (Alt + →)|Vorwärts (Alt + →)|Adelante (Alt + →)|Suivant (Alt + →)|Dalej (Alt + →)
Полка «Потом» на новой вкладке|Полиця «Потім» на новій вкладці|Later shelf on the new tab|Ablage „Später“ auf dem neuen Tab|Estante «Luego» en la pestaña nueva|Étagère « Plus tard » sur le nouvel onglet|Półka „Później” na nowej karcie
Без неё отложенные сайты остаются в библиотеке|Без неї відкладені сайти залишаються в бібліотеці|Without it, saved sites stay in the library|Ohne sie bleiben gemerkte Seiten in der Bibliothek|Sin él, los sitios guardados siguen en la biblioteca|Sans elle, les sites gardés restent dans la bibliothèque|Bez niej odłożone strony zostają w bibliotece
Росток на новой вкладке|Паросток на новій вкладці|Sprout on the new tab|Keimling auf dem neuen Tab|Brote en la pestaña nueva|Petite pousse sur le nouvel onglet|Kiełek na nowej karcie
Малыш на строке поиска: читает, играет, слушает с вами музыку. Его можно пересадить мышью|Малюк на рядку пошуку: читає, грає, слухає з вами музику. Його можна пересадити мишею|A little one on the search field: reads, plays, listens to music with you. You can move him with the mouse|Ein Kleiner auf dem Suchfeld: liest, spielt, hört mit Ihnen Musik. Sie können ihn mit der Maus umsetzen|Un pequeño en el campo de búsqueda: lee, juega y escucha música contigo. Puedes moverlo con el ratón|Un petit sur le champ de recherche : il lit, joue, écoute la musique avec vous. Vous pouvez le déplacer à la souris|Maluch na polu wyszukiwania: czyta, gra, słucha z tobą muzyki. Możesz go przesadzić myszą
Наряд Ростка|Вбрання Паростка|What Sprout wears|Kleidung des Keimlings|Ropa de Brote|Tenue de la petite pousse|Strój Kiełka
По сезону: на Новый год он сам надевает шапку и шарф|За сезоном: на Новий рік він сам надягає шапку й шарф|By season: for New Year he puts on a hat and a scarf himself|Nach Saison: Zu Neujahr zieht er selbst Mütze und Schal an|Según la temporada: en Año Nuevo se pone solo gorro y bufanda|Selon la saison : au Nouvel An, il met lui-même bonnet et écharpe|Według pory roku: na Nowy Rok sam zakłada czapkę i szalik
По сезону|За сезоном|By season|Nach Saison|Según la temporada|Selon la saison|Według pory roku
Без всего|Без нічого|Nothing|Ohne alles|Nada|Rien|Bez niczego
Очки|Окуляри|Glasses|Brille|Gafas|Lunettes|Okulary
Бант|Бант|Bow|Schleife|Lazo|Nœud|Kokarda
Кепка|Кепка|Cap|Kappe|Gorra|Casquette|Czapka z daszkiem
Шарф|Шарф|Scarf|Schal|Bufanda|Écharpe|Szalik
Открывать прошлые вкладки|Відкривати минулі вкладки|Open the tabs of the last time|Tabs vom letzten Mal öffnen|Abrir las pestañas de la última vez|Rouvrir les onglets de la dernière fois|Otwieraj karty z ostatniego razu
При запуске Velm. Иначе он начинает с чистой новой вкладки|Під час запуску Velm. Інакше він починає з чистої нової вкладки|When Velm starts. Otherwise it begins with a clean new tab|Beim Start von Velm. Sonst beginnt er mit einem leeren neuen Tab|Al iniciar Velm. Si no, empieza con una pestaña nueva limpia|Au démarrage de Velm. Sinon, il commence par un nouvel onglet vide|Po uruchomieniu Velm. W przeciwnym razie zaczyna od czystej nowej karty
Все расширения|Усі розширення|All extensions|Alle Erweiterungen|Todas las extensiones|Toutes les extensions|Wszystkie rozszerzenia
Найти новые|Знайти нові|Find new ones|Neue finden|Buscar nuevas|En trouver|Znajdź nowe
Работает на этой странице|Працює на цій сторінці|Works on this page|Aktiv auf dieser Seite|Funciona en esta página|Actif sur cette page|Działa na tej stronie
Включится по нажатию|Увімкнеться після натискання|Turns on when pressed|Startet beim Anklicken|Se activa al pulsar|S’active d’un clic|Włączy się po kliknięciu
Разрешено до закрытия страницы|Дозволено до закриття сторінки|Allowed until the page is closed|Erlaubt, bis die Seite geschlossen wird|Permitido hasta cerrar la página|Autorisé jusqu’à la fermeture de la page|Dozwolone do zamknięcia strony
На этой странице не нужно|На цій сторінці не потрібне|Not needed on this page|Auf dieser Seite nicht nötig|No hace falta en esta página|Inutile sur cette page|Na tej stronie niepotrzebne
Запрещено на этом сайте|Заборонено на цьому сайті|Not allowed on this site|Auf dieser Website nicht erlaubt|No permitido en este sitio|Interdit sur ce site|Niedozwolone na tej stronie
Сейчас выключено|Зараз вимкнено|Off at the moment|Gerade ausgeschaltet|Ahora está desactivada|Désactivée pour l’instant|Teraz wyłączone
Действия|Дії|Actions|Aktionen|Acciones|Actions|Działania
На этом сайте только по нажатию|На цьому сайті лише після натискання|On this site only when pressed|Auf dieser Website nur beim Anklicken|En este sitio solo al pulsar|Sur ce site, seulement d’un clic|Na tej stronie tylko po kliknięciu
Всегда разрешать на этом сайте|Завжди дозволяти на цьому сайті|Always allow on this site|Auf dieser Website immer erlauben|Permitir siempre en este sitio|Toujours autoriser sur ce site|Zawsze zezwalaj na tej stronie
Настройки расширения|Налаштування розширення|Settings of the extension|Einstellungen der Erweiterung|Ajustes de la extensión|Réglages de l’extension|Ustawienia rozszerzenia
Подробнее о расширении|Докладніше про розширення|More about the extension|Mehr über die Erweiterung|Más sobre la extensión|En savoir plus sur l’extension|Więcej o rozszerzeniu
Удалить расширение|Видалити розширення|Remove the extension|Erweiterung entfernen|Quitar la extensión|Supprimer l’extension|Usuń rozszerzenie
Расширения|Розширення|Extensions|Erweiterungen|Extensiones|Extensions|Rozszerzenia
Дополнительные настройки|Додаткові налаштування|More settings|Weitere Einstellungen|Más ajustes|Autres réglages|Więcej ustawień
Пароли, разрешения сайтов, прокси|Паролі, дозволи сайтів, проксі|Passwords, site permissions, proxy|Passwörter, Website-Berechtigungen, Proxy|Contraseñas, permisos de sitios, proxy|Mots de passe, autorisations des sites, proxy|Hasła, uprawnienia stron, proxy
Сведения о сайте|Відомості про сайт|Site information|Informationen zur Website|Información del sitio|Informations sur le site|Informacje o stronie
Соединение защищено|З’єднання захищене|Connection is secure|Verbindung ist sicher|Conexión segura|Connexion sécurisée|Połączenie jest bezpieczne
Соединение не защищено|З’єднання не захищене|Connection is not secure|Verbindung ist nicht sicher|Conexión no segura|Connexion non sécurisée|Połączenie nie jest bezpieczne
Подтверждено: {name}|Підтверджено: {name}|Verified by {name}|Bestätigt von {name}|Verificado por {name}|Vérifié par {name}|Potwierdza: {name}
Разрешено|Дозволено|Allowed|Erlaubt|Permitido|Autorisé|Dozwolone
Запрещено|Заборонено|Blocked|Blockiert|Bloqueado|Bloqué|Zablokowane
Забыть решение|Забути рішення|Forget this choice|Entscheidung vergessen|Olvidar esta decisión|Oublier ce choix|Zapomnij wybór
Удалить данные этого сайта|Видалити дані цього сайту|Delete this site’s data|Daten dieser Website löschen|Borrar los datos de este sitio|Supprimer les données de ce site|Usuń dane tej strony
Это завершит вход на сайте. Удалить?|Це завершить сеанс на сайті. Видалити?|This signs you out of the site. Delete?|Sie werden dabei abgemeldet. Löschen?|Se cerrará tu sesión en el sitio. ¿Borrar?|Cela vous déconnectera du site. Supprimer ?|Nastąpi wylogowanie ze strony. Usunąć?
Не даёт трекерам следить за вами на сайтах|Не дає трекерам стежити за вами на сайтах|Keeps trackers from following you across sites|Hindert Tracker daran, Ihnen auf Websites zu folgen|Impide que los rastreadores te sigan por los sitios|Empêche les traqueurs de vous suivre sur les sites|Nie pozwala śledzić Cię na stronach
Плавный переход между страницами|Плавний перехід між сторінками|Smooth change of pages|Sanfter Seitenwechsel|Cambio suave de página|Transition douce entre les pages|Płynne przejście między stronami
Пока медленная страница загружается, старая мягко размывается|Поки повільна сторінка завантажується, стара м’яко розмивається|While a slow page loads, the old one softly blurs|Während eine langsame Seite lädt, verschwimmt die alte sanft|Mientras carga una página lenta, la anterior se difumina|Pendant le chargement d’une page lente, l’ancienne devient floue|Gdy wolna strona się wczytuje, stara delikatnie się rozmywa
Экран приветствия|Екран привітання|Welcome screen|Willkommensbildschirm|Pantalla de bienvenida|Écran de bienvenue|Ekran powitalny
Добро пожаловать в Velm|Ласкаво просимо до Velm|Welcome to Velm|Willkommen bei Velm|Te damos la bienvenida a Velm|Bienvenue dans Velm|Witamy w Velm
Настройте его под себя за минуту. Всё можно изменить потом.|Налаштуйте його під себе за хвилину. Усе можна змінити потім.|Make it yours in a minute. You can change everything later.|In einer Minute eingerichtet. Alles lässt sich später ändern.|Hazlo tuyo en un minuto. Todo se puede cambiar después.|Adaptez-le à vos goûts en une minute. Tout peut être changé plus tard.|Dostosuj go w minutę. Wszystko można później zmienić.
Как вам удобнее?|Як вам зручніше?|What suits you best?|Wie ist es Ihnen am liebsten?|¿Qué te resulta más cómodo?|Qu’est-ce qui vous convient ?|Jak Ci wygodniej?
Окно за этой карточкой сразу покажет, что получится.|Вікно за цією карткою одразу покаже, що вийде.|The window behind this card shows the result at once.|Das Fenster hinter dieser Karte zeigt sofort das Ergebnis.|La ventana detrás de esta tarjeta muestra el resultado al instante.|La fenêtre derrière cette carte montre aussitôt le résultat.|Okno za tą kartą od razu pokaże efekt.
Перенести|Перенести|Import|Importieren|Importar|Importer|Importuj
Пропустить|Пропустити|Skip|Überspringen|Omitir|Passer|Pomiń
Далее|Далі|Next|Weiter|Siguiente|Suivant|Dalej
Быстрая настройка и перенос из других браузеров|Швидке налаштування і перенесення з інших браузерів|Quick setup and import from other browsers|Schnelle Einrichtung und Import aus anderen Browsern|Ajustes rápidos e importación desde otros navegadores|Réglages rapides et import depuis d’autres navigateurs|Szybka konfiguracja i import z innych przeglądarek
Возьмите всё с собой|Візьміть усе із собою|Bring everything along|Nehmen Sie alles mit|Trae todo contigo|Emportez tout avec vous|Zabierz wszystko ze sobą
Velm скопирует выбранное к себе. В другом браузере ничего не изменится.|Velm скопіює вибране до себе. В іншому браузері нічого не зміниться.|Velm copies what you choose. Nothing changes in the other browser.|Velm kopiert, was Sie auswählen. Im anderen Browser ändert sich nichts.|Velm copia lo que elijas. En el otro navegador no cambia nada.|Velm copie ce que vous choisissez. Rien ne change dans l’autre navigateur.|Velm skopiuje to, co wybierzesz. W drugiej przeglądarce nic się nie zmieni.
Других браузеров не нашлось.|Інших браузерів не знайдено.|No other browsers were found.|Keine anderen Browser gefunden.|No se han encontrado otros navegadores.|Aucun autre navigateur trouvé.|Nie znaleziono innych przeglądarek.
Пароли|Паролі|Passwords|Passwörter|Contraseñas|Mots de passe|Hasła
Вход на сайтах|Вхід на сайтах|Site sign-ins|Anmeldungen|Sesiones iniciadas|Connexions aux sites|Logowania
Переношу…|Переношу…|Importing…|Wird importiert…|Importando…|Importation…|Importowanie…
Перенесено: {what}|Перенесено: {what}|Imported: {what}|Importiert: {what}|Importado: {what}|Importé : {what}|Zaimportowano: {what}
Не удалось: {what}|Не вдалося: {what}|Failed: {what}|Fehlgeschlagen: {what}|Error: {what}|Échec : {what}|Nie udało się: {what}
Введите основной пароль Firefox, чтобы перенести сохранённые пароли.|Введіть основний пароль Firefox, щоб перенести збережені паролі.|Enter the primary password of Firefox to import saved passwords.|Geben Sie das Hauptpasswort von Firefox ein, um gespeicherte Passwörter zu importieren.|Introduce la contraseña maestra de Firefox para importar las contraseñas guardadas.|Saisissez le mot de passe principal de Firefox pour importer les mots de passe enregistrés.|Podaj hasło główne Firefoksa, aby zaimportować zapisane hasła.
Пароль не подошёл. Попробуйте ещё раз.|Пароль не підійшов. Спробуйте ще раз.|That password did not work. Try again.|Das Passwort stimmt nicht. Versuchen Sie es noch einmal.|La contraseña no es correcta. Inténtalo de nuevo.|Ce mot de passe ne convient pas. Réessayez.|Hasło jest nieprawidłowe. Spróbuj ponownie.
Оставить отзыв|Залишити відгук|Leave feedback|Feedback geben|Enviar comentarios|Donner son avis|Prześlij opinię
Что понравилось, что сломалось, чего не хватает|Що сподобалося, що зламалося, чого бракує|What you like, what broke, what is missing|Was gefällt, was kaputt ist, was fehlt|Qué te gusta, qué falla, qué falta|Ce qui plaît, ce qui casse, ce qui manque|Co się podoba, co nie działa, czego brakuje
Как вам Velm?|Як вам Velm?|How is Velm?|Wie finden Sie Velm?|¿Qué te parece Velm?|Que pensez-vous de Velm ?|Jak Ci się podoba Velm?
О чём отзыв|Про що відгук|What is it about|Worum geht es|De qué se trata|De quoi s’agit-il|Czego dotyczy
Нравится|Подобається|I like it|Gefällt mir|Me gusta|J’aime|Podoba mi się
Ошибка|Помилка|Bug|Fehler|Error|Bug|Błąd
Идея|Ідея|Idea|Idee|Idea|Idée|Pomysł
Ваш отзыв|Ваш відгук|Your feedback|Ihr Feedback|Tu comentario|Votre avis|Twoja opinia
Расскажите своими словами|Розкажіть своїми словами|Tell it in your own words|Erzählen Sie es in Ihren Worten|Cuéntalo con tus palabras|Racontez avec vos mots|Opowiedz własnymi słowami
Как с вами связаться|Як з вами зв’язатися|How to reach you|Wie man Sie erreicht|Cómo contactarte|Comment vous joindre|Jak się z Tobą skontaktować
Как с вами связаться, если хотите ответ|Як з вами зв’язатися, якщо хочете відповідь|How to reach you, if you want an answer|Kontakt, falls Sie eine Antwort möchten|Cómo contactarte, si quieres respuesta|Comment vous joindre, si vous voulez une réponse|Kontakt, jeśli chcesz odpowiedzi
Вместе с отзывом уйдёт только это: {what}|Разом із відгуком надійде лише це: {what}|Only this is sent along: {what}|Nur das wird mitgeschickt: {what}|Solo se envía además esto: {what}|Seul ceci est envoyé avec : {what}|Razem z opinią wysyłane jest tylko to: {what}
Не отправилось. Проверьте интернет и попробуйте ещё раз, текст сохранён.|Не надіслалося. Перевірте інтернет і спробуйте ще раз, текст збережено.|It was not sent. Check the internet and try again, your text is kept.|Nicht gesendet. Prüfen Sie das Internet und versuchen Sie es erneut, der Text bleibt erhalten.|No se ha enviado. Comprueba internet e inténtalo de nuevo; el texto se conserva.|Non envoyé. Vérifiez internet et réessayez, le texte est conservé.|Nie wysłano. Sprawdź internet i spróbuj ponownie, tekst został zachowany.
Отправить|Надіслати|Send|Senden|Enviar|Envoyer|Wyślij
Отправляю…|Надсилаю…|Sending…|Wird gesendet…|Enviando…|Envoi…|Wysyłanie…
Спасибо!|Дякуємо!|Thank you!|Danke!|¡Gracias!|Merci !|Dziękujemy!
Отзыв отправлен.|Відгук надіслано.|Your feedback has been sent.|Ihr Feedback wurde gesendet.|Tu comentario se ha enviado.|Votre avis a été envoyé.|Opinia została wysłana.
Трекеры разрешены.|Трекери дозволено.|Trackers are allowed.|Tracker sind erlaubt.|Los rastreadores están permitidos.|Les traqueurs sont autorisés.|Elementy śledzące są dozwolone.
Трекеры блокируются.|Трекери блокуються.|Trackers are blocked.|Tracker werden blockiert.|Los rastreadores se bloquean.|Les traqueurs sont bloqués.|Elementy śledzące są blokowane.
Остановлено на этой странице: {n}|Зупинено на цій сторінці: {n}|Stopped on this page: {n}|Auf dieser Seite gestoppt: {n}|Detenidos en esta página: {n}|Arrêtés sur cette page : {n}|Zatrzymane na tej stronie: {n}
Списки трекеров, отозванных сертификатов и расширений обновляются с серверов Mozilla. Эти серверы видят ваш IP-адрес.|Списки трекерів, відкликаних сертифікатів і розширень оновлюються із серверів Mozilla. Ці сервери бачать вашу IP-адресу.|Lists of trackers, revoked certificates and extensions are updated from Mozilla servers. These servers see your IP address.|Listen von Trackern, widerrufenen Zertifikaten und Erweiterungen werden von Mozilla-Servern aktualisiert. Diese Server sehen Ihre IP-Adresse.|Las listas de rastreadores, certificados revocados y extensiones se actualizan desde servidores de Mozilla. Esos servidores ven tu dirección IP.|Les listes de traqueurs, de certificats révoqués et d’extensions sont mises à jour depuis les serveurs de Mozilla. Ces serveurs voient votre adresse IP.|Listy elementów śledzących, unieważnionych certyfikatów i rozszerzeń są aktualizowane z serwerów Mozilli. Te serwery widzą Twój adres IP.
Перевод страницы|Переклад сторінки|Page translation|Seitenübersetzung|Traducción de la página|Traduction de la page|Tłumaczenie strony
Перевести страницу|Перекласти сторінку|Translate page|Seite übersetzen|Traducir la página|Traduire la page|Przetłumacz stronę
Язык страницы|Мова сторінки|Page language|Sprache der Seite|Idioma de la página|Langue de la page|Język strony
Язык перевода|Мова перекладу|Translate to|Übersetzen in|Traducir al|Traduire en|Przetłumacz na
Не распознан|Не розпізнано|Not recognised|Nicht erkannt|No reconocido|Non reconnue|Nierozpoznany
Язык текста|Мова тексту|Text language|Sprache des Textes|Idioma del texto|Langue du texte|Język tekstu
Выберите язык текста.|Виберіть мову тексту.|Choose the language of the text.|Wählen Sie die Sprache des Textes.|Elige el idioma del texto.|Choisissez la langue du texte.|Wybierz język tekstu.
Текст уже на этом языке.|Текст уже цією мовою.|The text is already in this language.|Der Text ist bereits in dieser Sprache.|El texto ya está en este idioma.|Le texte est déjà dans cette langue.|Tekst jest już w tym języku.
Перевод делает этот компьютер.|Переклад робить цей комп’ютер.|This computer does the translation.|Dieser Computer übersetzt selbst.|La traducción se hace en este ordenador.|La traduction est faite par cet ordinateur.|Tłumaczenie wykonuje ten komputer.
Обновить и перезапустить|Оновити й перезапустити|Update and restart|Aktualisieren und neu starten|Actualizar y reiniciar|Mettre à jour et redémarrer|Zaktualizuj i uruchom ponownie
Обновлять Velm автоматически|Оновлювати Velm автоматично|Update Velm automatically|Velm automatisch aktualisieren|Actualizar Velm automáticamente|Mettre Velm à jour automatiquement|Aktualizuj Velm automatycznie
Новая версия ставится, когда Velm закрыт|Нова версія встановлюється, коли Velm закрито|The new version is installed when Velm is closed|Die neue Version wird installiert, wenn Velm geschlossen ist|La nueva versión se instala cuando Velm está cerrado|La nouvelle version s’installe quand Velm est fermé|Nowa wersja instaluje się, gdy Velm jest zamknięty
Проверить обновления|Перевірити оновлення|Check for updates|Nach Updates suchen|Buscar actualizaciones|Rechercher des mises à jour|Sprawdź aktualizacje
Скачивается новая версия: {n}%|Завантажується нова версія: {n}%|Downloading the new version: {n}%|Neue Version wird geladen: {n} %|Descargando la nueva versión: {n} %|Téléchargement de la nouvelle version : {n} %|Pobieranie nowej wersji: {n}%
Новая версия готова: {n}|Нова версія готова: {n}|New version ready: {n}|Neue Version bereit: {n}|Nueva versión lista: {n}|Nouvelle version prête : {n}|Nowa wersja gotowa: {n}
Не получилось обновить. Velm попробует позже.|Не вдалося оновити. Velm спробує пізніше.|Could not update. Velm will try again later.|Aktualisierung fehlgeschlagen. Velm versucht es später erneut.|No se pudo actualizar. Velm lo intentará más tarde.|Mise à jour impossible. Velm réessaiera plus tard.|Nie udało się zaktualizować. Velm spróbuje później.
Распознавать голос на этом компьютере|Розпізнавати голос на цьому комп’ютері|Recognise speech on this computer|Sprache auf diesem Computer erkennen|Reconocer la voz en este ordenador|Reconnaître la voix sur cet ordinateur|Rozpoznawaj mowę na tym komputerze
Ваш голос не уходит в интернет|Ваш голос не потрапляє в інтернет|Your voice does not go to the internet|Ihre Stimme geht nicht ins Internet|Tu voz no sale a internet|Votre voix ne va pas sur Internet|Twój głos nie trafia do internetu
Скачивается модель: {n}%|Завантажується модель: {n}%|Downloading the model: {n}%|Modell wird geladen: {n} %|Descargando el modelo: {n} %|Téléchargement du modèle : {n} %|Pobieranie modelu: {n}%
Нужно скачать {n} МБ. Нажмите ещё раз, чтобы начать.|Потрібно завантажити {n} МБ. Натисніть ще раз, щоб почати.|{n} MB to download. Press again to start.|{n} MB müssen geladen werden. Zum Starten erneut drücken.|Hay que descargar {n} MB. Pulsa otra vez para empezar.|{n} Mo à télécharger. Appuyez encore pour commencer.|Trzeba pobrać {n} MB. Naciśnij ponownie, aby zacząć.
Узнаю размер модели…|Дізнаюся розмір моделі…|Checking the size of the model…|Größe des Modells wird geprüft…|Comprobando el tamaño del modelo…|Vérification de la taille du modèle…|Sprawdzam rozmiar modelu…
Не получилось скачать модель. Проверьте подключение к интернету.|Не вдалося завантажити модель. Перевірте підключення до інтернету.|Could not download the model. Check your internet connection.|Modell konnte nicht geladen werden. Prüfen Sie die Internetverbindung.|No se pudo descargar el modelo. Comprueba la conexión a internet.|Impossible de télécharger le modèle. Vérifiez votre connexion Internet.|Nie udało się pobrać modelu. Sprawdź połączenie z internetem.
Сейчас слушает Windows. Для своего распознавания нужно скачать модель.|Зараз слухає Windows. Для власного розпізнавання потрібно завантажити модель.|Windows listens now. Velm’s own recognition needs a model to download.|Jetzt hört Windows zu. Für die eigene Erkennung muss ein Modell geladen werden.|Ahora escucha Windows. El reconocimiento propio necesita descargar un modelo.|Windows écoute pour l’instant. La reconnaissance de Velm nécessite un modèle à télécharger.|Teraz słucha Windows. Własne rozpoznawanie wymaga pobrania modelu.
Говорите…|Говоріть…|Speak…|Sprechen Sie…|Habla…|Parlez…|Mów…
Не получилось услышать. Проверьте микрофон.|Не вдалося почути. Перевірте мікрофон.|Could not hear you. Check the microphone.|Nichts zu hören. Prüfen Sie das Mikrofon.|No se te oye. Comprueba el micrófono.|Impossible de vous entendre. Vérifiez le microphone.|Nic nie słychać. Sprawdź mikrofon.
Скопировано|Скопійовано|Copied|Kopiert|Copiado|Copié|Skopiowano
На этом сайте|На цьому сайті|On this site|Auf dieser Website|En este sitio|Sur ce site|Na tej stronie
Фильтры рекламы тоже приходят с серверов Mozilla, а русский и украинский список — с сервера Adblock Plus.|Фільтри реклами теж надходять із серверів Mozilla, а російський та український список — із сервера Adblock Plus.|Ad filters come from Mozilla’s servers too; the Russian and Ukrainian list comes from the Adblock Plus server.|Auch die Werbefilter kommen von Mozilla-Servern, die russische und ukrainische Liste vom Adblock-Plus-Server.|Los filtros de anuncios también vienen de los servidores de Mozilla; la lista rusa y ucraniana, del servidor de Adblock Plus.|Les filtres publicitaires viennent aussi des serveurs de Mozilla ; la liste russe et ukrainienne, du serveur d’Adblock Plus.|Filtry reklam też pochodzą z serwerów Mozilli, a lista rosyjska i ukraińska z serwera Adblock Plus.
Перевести|Перекласти|Translate|Übersetzen|Traducir|Traduire|Przetłumacz
Показать оригинал|Показати оригінал|Show original|Original anzeigen|Mostrar el original|Afficher l’original|Pokaż oryginał
Перевод включён. Текст переводится по мере прокрутки.|Переклад увімкнено. Текст перекладається під час гортання.|Translation is on. The text is translated as you scroll.|Übersetzung ist an. Der Text wird beim Scrollen übersetzt.|Traducción activada. El texto se traduce al desplazarte.|Traduction activée. Le texte est traduit au fil du défilement.|Tłumaczenie włączone. Tekst jest tłumaczony podczas przewijania.
Перевожу… В первый раз для языка скачивается словарь.|Перекладаю… Уперше для мови завантажується словник.|Translating… A dictionary is downloaded the first time a language is used.|Wird übersetzt… Beim ersten Mal wird für die Sprache ein Wörterbuch geladen.|Traduciendo… La primera vez se descarga un diccionario del idioma.|Traduction en cours… La première fois, un dictionnaire de la langue est téléchargé.|Tłumaczę… Za pierwszym razem pobierany jest słownik języka.
Не получилось перевести. Проверьте подключение к интернету.|Не вдалося перекласти. Перевірте підключення до інтернету.|Could not translate. Check your internet connection.|Übersetzung fehlgeschlagen. Prüfen Sie die Internetverbindung.|No se pudo traducir. Comprueba la conexión a internet.|Échec de la traduction. Vérifiez la connexion à Internet.|Nie udało się przetłumaczyć. Sprawdź połączenie z internetem.
Выберите язык страницы.|Виберіть мову сторінки.|Choose the page language.|Wählen Sie die Sprache der Seite.|Elige el idioma de la página.|Choisissez la langue de la page.|Wybierz język strony.
Страница уже на этом языке.|Сторінка вже цією мовою.|The page is already in this language.|Die Seite ist bereits in dieser Sprache.|La página ya está en este idioma.|La page est déjà dans cette langue.|Strona jest już w tym języku.
Перевод делает этот компьютер. Текст страницы никуда не отправляется.|Переклад робить цей комп’ютер. Текст сторінки нікуди не надсилається.|This computer does the translation. The text of the page is not sent anywhere.|Dieser Computer übersetzt selbst. Der Text der Seite wird nirgendwohin gesendet.|La traducción se hace en este equipo. El texto de la página no se envía a ningún sitio.|Cet ordinateur fait la traduction. Le texte de la page n’est envoyé nulle part.|Tłumaczy ten komputer. Tekst strony nie jest nigdzie wysyłany.
Всегда переводить: {name}|Завжди перекладати: {name}|Always translate: {name}|Immer übersetzen: {name}|Traducir siempre: {name}|Toujours traduire : {name}|Zawsze tłumacz: {name}
Страницы переводит этот компьютер. С серверов Mozilla скачиваются только словари, текст страницы туда не попадает.|Сторінки перекладає цей комп’ютер. Із серверів Mozilla завантажуються лише словники, текст сторінки туди не потрапляє.|Pages are translated on this computer. Only dictionaries are downloaded from Mozilla servers; the text of the page does not go there.|Seiten werden auf diesem Computer übersetzt. Von Mozilla-Servern werden nur Wörterbücher geladen, der Text der Seite gelangt nicht dorthin.|Las páginas se traducen en este equipo. De los servidores de Mozilla solo se descargan diccionarios; el texto de la página no llega allí.|Les pages sont traduites sur cet ordinateur. Seuls des dictionnaires sont téléchargés depuis les serveurs de Mozilla ; le texte de la page n’y est pas envoyé.|Strony tłumaczy ten komputer. Z serwerów Mozilli pobierane są tylko słowniki, tekst strony tam nie trafia.
Обновить страницу|Оновити сторінку|Reload page|Seite neu laden|Recargar la página|Actualiser la page|Odśwież stronę
Обновить страницу (Ctrl + R)|Оновити сторінку (Ctrl + R)|Reload page (Ctrl + R)|Seite neu laden (Strg + R)|Recargar la página (Ctrl + R)|Actualiser la page (Ctrl + R)|Odśwież stronę (Ctrl + R)
Остановить загрузку|Зупинити завантаження|Stop loading|Laden abbrechen|Detener la carga|Arrêter le chargement|Zatrzymaj wczytywanie
Быстрые кнопки|Швидкі кнопки|Quick buttons|Schnelltasten|Botones rápidos|Boutons rapides|Szybkie przyciski
В островке. Если вкладки сбоку или сверху — рядом с ними|В острівці. Якщо вкладки збоку чи зверху — поруч із ними|In the island. With tabs at the side or on top, next to them|In der Insel. Bei Tabs an der Seite oder oben neben ihnen|En la isla. Con pestañas al lado o arriba, junto a ellas|Dans l’îlot. Avec les onglets sur le côté ou en haut, à côté d’eux|Na wysepce. Gdy karty są z boku lub u góry — obok nich
Фон|Фон|Background|Hintergrund|Fondo|Arrière-plan|Tło
Свой фон|Власний фон|Your background|Eigener Hintergrund|Tu fondo|Votre arrière-plan|Własne tło
Сменить фон|Змінити фон|Change background|Hintergrund ändern|Cambiar el fondo|Changer l’arrière-plan|Zmień tło
Убрать фон|Прибрати фон|Remove background|Hintergrund entfernen|Quitar el fondo|Retirer l’arrière-plan|Usuń tło
Выбрать картинку|Вибрати зображення|Choose a picture|Bild auswählen|Elegir una imagen|Choisir une image|Wybierz obraz
Картинка остаётся на этом компьютере|Зображення залишається на цьому комп’ютері|The picture stays on this computer|Das Bild bleibt auf diesem Computer|La imagen se queda en este ordenador|L’image reste sur cet ordinateur|Obraz pozostaje na tym komputerze
Не получилось открыть картинку. Попробуйте другую.|Не вдалося відкрити зображення. Спробуйте інше.|Could not open the picture. Try another one.|Das Bild konnte nicht geöffnet werden. Versuchen Sie ein anderes.|No se pudo abrir la imagen. Prueba con otra.|Impossible d’ouvrir l’image. Essayez-en une autre.|Nie udało się otworzyć obrazu. Spróbuj innego.
Часть, видимое или вся страница|Частина, видиме або вся сторінка|A part, what is seen or the whole page|Ein Teil, das Sichtbare oder die ganze Seite|Una parte, lo visible o toda la página|Une partie, le visible ou toute la page|Część, widok lub cała strona
Нажмите новое сочетание. Esc отменяет.|Натисніть нове сполучення. Esc скасовує.|Press the new shortcut. Esc cancels.|Drücken Sie die neue Tastenkombination. Esc bricht ab.|Pulsa el nuevo atajo. Esc cancela.|Appuyez sur le nouveau raccourci. Échap annule.|Naciśnij nowy skrót. Esc anuluje.
Этим печатают текст. Добавьте Ctrl или Alt.|Цим друкують текст. Додайте Ctrl або Alt.|This types text. Add Ctrl or Alt.|Damit wird Text getippt. Nehmen Sie Strg oder Alt dazu.|Esto escribe texto. Añade Ctrl o Alt.|Cela sert à écrire. Ajoutez Ctrl ou Alt.|Tym pisze się tekst. Dodaj Ctrl lub Alt.
{name} уже занято. Попробуйте другое.|{name} уже зайнято. Спробуйте інше.|{name} is already taken. Try another one.|{name} ist schon vergeben. Versuchen Sie eine andere.|{name} ya está en uso. Prueba con otro.|{name} est déjà pris. Essayez-en un autre.|{name} jest już zajęte. Spróbuj innego.
Папка для файлов|Папка для файлів|Folder for files|Ordner für Dateien|Carpeta para archivos|Dossier des fichiers|Folder na pliki
Выбрать папку|Вибрати папку|Choose folder|Ordner wählen|Elegir carpeta|Choisir un dossier|Wybierz folder
Обычная|Звичайна|Default|Standard|Predeterminada|Par défaut|Domyślny
Иначе всё попадает в папку, выбранную выше|Інакше все потрапляє до папки, вибраної вище|Otherwise they go to the folder chosen above|Sonst landet alles im oben gewählten Ordner|Si no, van a la carpeta elegida arriba|Sinon, tout va dans le dossier choisi ci-dessus|W przeciwnym razie trafiają do folderu wybranego powyżej
В эту папку нельзя сохранять. Выберите другую.|До цієї папки не можна зберігати. Виберіть іншу.|Files cannot be saved to this folder. Please choose another one.|In diesem Ordner kann nicht gespeichert werden. Bitte einen anderen wählen.|No se puede guardar en esta carpeta. Elija otra.|Impossible d’enregistrer dans ce dossier. Choisissez-en un autre.|W tym folderze nie można zapisywać. Wybierz inny.
Отметки вкладок|Позначки вкладок|Tab markers|Tab-Markierungen|Marcas de las pestañas|Repères des onglets|Oznaczenia kart
Значки сайтов|Значки сайтів|Site icons|Website-Symbole|Iconos de sitios|Icônes des sites|Ikony stron
Точки|Крапки|Dots|Punkte|Puntos|Points|Kropki
Узкая полоска вкладок|Вузька смужка вкладок|Narrow tab strip|Schmale Tab-Leiste|Tira estrecha de pestañas|Barre d’onglets étroite|Wąski pasek kart
Ширину можно менять и мышью: потяните край панели|Ширину можна змінювати й мишею: потягніть край панелі|You can also drag the edge of the panel to change its width|Die Breite lässt sich auch durch Ziehen am Rand ändern|También puede arrastrar el borde del panel para cambiar el ancho|Vous pouvez aussi faire glisser le bord du panneau|Szerokość można też zmienić, przeciągając krawędź panelu
Потяните, чтобы изменить ширину. Двойной щелчок свернёт или развернёт вкладки (Ctrl + F10).|Потягніть, щоб змінити ширину. Подвійне клацання згорне або розгорне вкладки (Ctrl + F10).|Drag to change the width. Double-click to fold or unfold the tabs (Ctrl + F10).|Ziehen ändert die Breite. Doppelklick klappt die Tabs ein oder aus (Strg + F10).|Arrastre para cambiar el ancho. Doble clic para plegar o desplegar las pestañas (Ctrl + F10).|Faites glisser pour changer la largeur. Double-cliquez pour replier ou déplier les onglets (Ctrl + F10).|Przeciągnij, aby zmienić szerokość. Dwukrotne kliknięcie zwija lub rozwija karty (Ctrl + F10).
Оставить развёрнутыми (Ctrl + F10)|Залишити розгорнутими (Ctrl + F10)|Keep unfolded (Ctrl + F10)|Ausgeklappt lassen (Strg + F10)|Mantener desplegadas (Ctrl + F10)|Garder dépliés (Ctrl + F10)|Pozostaw rozwinięte (Ctrl + F10)
Свернуть вкладки|Згорнути вкладки|Fold the tabs|Tabs einklappen|Plegar las pestañas|Replier les onglets|Zwiń karty
Развернуть вкладки|Розгорнути вкладки|Unfold the tabs|Tabs ausklappen|Desplegar las pestañas|Déplier les onglets|Rozwiń karty
Свернуть или развернуть вкладки сбоку|Згорнути або розгорнути вкладки збоку|Fold or unfold the side tabs|Seitliche Tabs ein- oder ausklappen|Plegar o desplegar las pestañas laterales|Replier ou déplier les onglets latéraux|Zwiń lub rozwiń karty z boku
Что открыть рядом?|Що відкрити поруч?|What to open beside it?|Was soll daneben öffnen?|¿Qué abrir al lado?|Qu’ouvrir à côté ?|Co otworzyć obok?
Отменить|Скасувати|Cancel|Abbrechen|Cancelar|Annuler|Anuluj
Отменить (Esc)|Скасувати (Esc)|Cancel (Esc)|Abbrechen (Esc)|Cancelar (Esc)|Annuler (Échap)|Anuluj (Esc)
Вкладки|Вкладки|Tabs|Tabs|Pestañas|Onglets|Karty
Поменять экраны местами|Поміняти екрани місцями|Swap the screens|Bildschirme tauschen|Intercambiar las pantallas|Échanger les écrans|Zamień ekrany miejscami
Вид|Вигляд|Look|Aussehen|Aspecto|Apparence|Wygląd
Поиск и защита|Пошук і захист|Search and protection|Suche und Schutz|Búsqueda y protección|Recherche et protection|Szukanie i ochrona
Островок|Острівець|Island|Insel|Isla|Îlot|Wysepka
Файлы|Файли|Files|Dateien|Archivos|Fichiers|Pliki
Настройки вкладок|Налаштування вкладок|Tab settings|Tab-Einstellungen|Ajustes de pestañas|Réglages des onglets|Ustawienia kart
Найти настройку|Знайти налаштування|Find a setting|Einstellung suchen|Buscar un ajuste|Chercher un réglage|Znajdź ustawienie
Ничего не нашлось. Попробуйте другое слово.|Нічого не знайшлося. Спробуйте інше слово.|Nothing found. Try another word.|Nichts gefunden. Versuchen Sie ein anderes Wort.|No se encontró nada. Prueba con otra palabra.|Rien trouvé. Essayez un autre mot.|Nic nie znaleziono. Spróbuj innego słowa.
Окно Velm. Нажмите на то, что хотите настроить|Вікно Velm. Натисніть на те, що хочете налаштувати|The Velm window. Press what you want to set up|Das Velm-Fenster. Klicken Sie auf das, was Sie einstellen möchten|La ventana de Velm. Pulsa lo que quieras ajustar|La fenêtre de Velm. Cliquez sur ce que vous voulez régler|Okno Velm. Kliknij to, co chcesz ustawić
Готовые наборы|Готові набори|Ready sets|Fertige Sets|Conjuntos listos|Ensembles prêts|Gotowe zestawy
Меняют сразу несколько настроек. Тема и цвета остаются вашими|Змінюють одразу кілька налаштувань. Тема й кольори лишаються вашими|They change several settings at once. The theme and colours stay yours|Ändern mehrere Einstellungen auf einmal. Design und Farben bleiben Ihre|Cambian varios ajustes a la vez. El tema y los colores no se tocan|Changent plusieurs réglages à la fois. Le thème et les couleurs restent les vôtres|Zmieniają kilka ustawień naraz. Motyw i kolory zostają twoje
Спокойный|Спокійний|Calm|Ruhig|Tranquilo|Calme|Spokojny
Ничего не отвлекает|Нічого не відволікає|Nothing distracts|Nichts lenkt ab|Nada distrae|Rien ne distrait|Nic nie rozprasza
Минимум|Мінімум|Minimal|Minimal|Mínimo|Minimum|Minimum
Без панелей и лишних кнопок|Без панелей і зайвих кнопок|No panels, no extra buttons|Ohne Leisten und Extra-Tasten|Sin paneles ni botones de más|Sans panneaux ni boutons en trop|Bez paneli i zbędnych przycisków
Для слабого ПК|Для слабкого ПК|For a slow PC|Für langsame PCs|Para un PC lento|Pour un PC lent|Dla słabego PC
Без анимаций и Ростка|Без анімацій і Ростка|No animations, no Rostok|Ohne Animationen und Rostok|Sin animaciones ni Rostok|Sans animations ni Rostok|Bez animacji i Rostoka
Всё включено|Усе ввімкнено|Everything on|Alles an|Todo activado|Tout activé|Wszystko włączone
Все кнопки и помощники|Усі кнопки й помічники|All buttons and helpers|Alle Tasten und Helfer|Todos los botones y ayudas|Tous les boutons et aides|Wszystkie przyciski i pomocnicy
Очистить список|Очистити список|Clear the list|Liste leeren|Vaciar la lista|Vider la liste|Wyczyść listę
Эквалайзер|Еквалайзер|Equalizer|Equalizer|Ecualizador|Égaliseur|Korektor
Сбросить|Скинути|Reset|Zurücksetzen|Restablecer|Réinitialiser|Resetuj
Звук этого сайта закрыт для эквалайзера|Звук цього сайту закритий для еквалайзера|This site does not let the equalizer change its sound|Diese Website lässt den Equalizer nicht an ihren Ton|Este sitio no permite que el ecualizador cambie su sonido|Ce site ne laisse pas l’égaliseur modifier son son|Ta strona nie pozwala korektorowi zmieniać dźwięku
Гц|Гц|Hz|Hz|Hz|Hz|Hz
кГц|кГц|kHz|kHz|kHz|kHz|kHz
Вернуть как было|Повернути як було|Put it back|Zurücksetzen wie vorher|Dejar como estaba|Remettre comme avant|Przywróć jak było
Добавить пароль|Додати пароль|Add a password|Passwort hinzufügen|Añadir contraseña|Ajouter un mot de passe|Dodaj hasło
Найти сайт или логин|Знайти сайт або логін|Find a site or login|Website oder Login suchen|Buscar sitio o usuario|Chercher un site ou un identifiant|Znajdź stronę lub login
Паролей пока нет. Velm предложит сохранить пароль, когда вы войдёте на сайт.|Паролів поки немає. Velm запропонує зберегти пароль, коли ви увійдете на сайт.|No passwords yet. Velm offers to save one when you sign in to a site.|Noch keine Passwörter. Velm bietet das Speichern an, wenn Sie sich auf einer Website anmelden.|Aún no hay contraseñas. Velm te ofrecerá guardarla cuando entres en un sitio.|Aucun mot de passe. Velm proposera d’en enregistrer un quand vous vous connecterez à un site.|Nie ma jeszcze haseł. Velm zaproponuje zapisanie hasła, gdy zalogujesz się na stronie.
Найти, скопировать, придумать надёжный|Знайти, скопіювати, придумати надійний|Find, copy, make a strong one|Suchen, kopieren, ein sicheres erstellen|Buscar, copiar, crear una segura|Chercher, copier, en créer un solide|Znajdź, skopiuj, utwórz silne
Без логина|Без логіна|No login|Ohne Login|Sin usuario|Sans identifiant|Bez loginu
Логин|Логін|Login|Login|Usuario|Identifiant|Login
Пароль|Пароль|Password|Passwort|Contraseña|Mot de passe|Hasło
Сайт|Сайт|Site|Website|Sitio|Site|Strona
Скопировать пароль|Скопіювати пароль|Copy password|Passwort kopieren|Copiar contraseña|Copier le mot de passe|Kopiuj hasło
Скопировать логин|Скопіювати логін|Copy login|Login kopieren|Copiar usuario|Copier l’identifiant|Kopiuj login
Показать пароль|Показати пароль|Show password|Passwort anzeigen|Mostrar contraseña|Afficher le mot de passe|Pokaż hasło
Удалить этот пароль?|Видалити цей пароль?|Delete this password?|Dieses Passwort löschen?|¿Borrar esta contraseña?|Supprimer ce mot de passe ?|Usunąć to hasło?
Открыть сайт|Відкрити сайт|Open site|Website öffnen|Abrir sitio|Ouvrir le site|Otwórz stronę
Приложения|Застосунки|Apps|Apps|Aplicaciones|Applications|Aplikacje
Мои|Мої|Mine|Meine|Mías|Les miennes|Moje
Все|Усі|All|Alle|Todas|Toutes|Wszystkie
Меньше|Менше|Less|Weniger|Menos|Moins|Mniej
Добавить|Додати|Add|Hinzufügen|Añadir|Ajouter|Dodaj
Адрес сайта|Адреса сайту|Site address|Adresse der Seite|Dirección del sitio|Adresse du site|Adres strony
В «Приложениях»: Почта, Диск и другие|У «Застосунках»: Пошта, Диск та інші|In Apps: Mail, Drive and others|In „Apps“: Mail, Drive und andere|En «Aplicaciones»: Correo, Drive y otros|Dans « Applications » : Mail, Drive et d’autres|W „Aplikacjach”: Poczta, Dysk i inne
В «Приложениях»: ChatGPT, Claude и другие|У «Застосунках»: ChatGPT, Claude та інші|In Apps: ChatGPT, Claude and others|In „Apps“: ChatGPT, Claude und andere|En «Aplicaciones»: ChatGPT, Claude y otros|Dans « Applications » : ChatGPT, Claude et d’autres|W „Aplikacjach”: ChatGPT, Claude i inne
Потяните точку|Потягніть точку|Drag a point|Punkt ziehen|Arrastra un punto|Tirez un point|Przeciągnij punkt
Низкие|Низькі|Bass|Tiefen|Graves|Graves|Niskie
Середина|Середина|Mids|Mitten|Medios|Médiums|Średnie
Высокие|Високі|Treble|Höhen|Agudos|Aigus|Wysokie
дБ|дБ|dB|dB|dB|dB|dB
Найти вкладку|Знайти вкладку|Find a tab|Tab suchen|Buscar pestaña|Trouver un onglet|Znajdź kartę
Скачивается|Завантажується|Downloading|Wird geladen|Descargando|En cours|Pobieranie
Открыть папку загрузок|Відкрити папку завантажень|Open downloads folder|Download-Ordner öffnen|Abrir la carpeta de descargas|Ouvrir le dossier|Otwórz folder pobranych
Изменить|Змінити|Edit|Ändern|Editar|Modifier|Zmień
Сохранить|Зберегти|Save|Speichern|Guardar|Enregistrer|Zapisz
Новый пароль|Новий пароль|New password|Neues Passwort|Nueva contraseña|Nouveau mot de passe|Nowe hasło
Изменить пароль|Змінити пароль|Edit password|Passwort ändern|Editar contraseña|Modifier le mot de passe|Zmień hasło
Придумать надёжный|Придумати надійний|Make a strong one|Sicheres erstellen|Crear una segura|En créer un solide|Utwórz silne
Оставьте пустым, если пароль прежний|Залиште порожнім, якщо пароль той самий|Leave empty to keep the password|Leer lassen, um es zu behalten|Déjalo vacío para no cambiarla|Laisser vide pour le garder|Zostaw puste, aby nie zmieniać
Впишите адрес сайта, например example.com|Впишіть адресу сайту, наприклад example.com|Enter the site address, for example example.com|Geben Sie die Adresse ein, zum Beispiel example.com|Escribe la dirección, por ejemplo example.com|Saisissez l’adresse, par exemple example.com|Wpisz adres strony, na przykład example.com
Впишите пароль|Впишіть пароль|Enter a password|Geben Sie ein Passwort ein|Escribe una contraseña|Saisissez un mot de passe|Wpisz hasło
Для этого сайта такой логин уже есть|Для цього сайту такий логін вже є|This site already has that login|Diesen Login gibt es für die Website schon|Ese usuario ya existe para este sitio|Cet identifiant existe déjà pour ce site|Ten login już istnieje dla tej strony
Velm покажет сохранённый пароль|Velm покаже збережений пароль|Velm will show a saved password|Velm zeigt ein gespeichertes Passwort|Velm mostrará una contraseña guardada|Velm va afficher un mot de passe enregistré|Velm pokaże zapisane hasło
Velm скопирует сохранённый пароль|Velm скопіює збережений пароль|Velm will copy a saved password|Velm kopiert ein gespeichertes Passwort|Velm copiará una contraseña guardada|Velm va copier un mot de passe enregistré|Velm skopiuje zapisane hasło
Потом|Потім|Later|Später|Luego|Plus tard|Później
Отложить на потом|Відкласти на потім|Save for later|Für später aufheben|Guardar para luego|Garder pour plus tard|Odłóż na później
Отложено на потом|Відкладено на потім|Saved for later|Für später aufgehoben|Guardado para luego|Gardé pour plus tard|Odłożono na później
Вернуть|Повернути|Bring back|Zurückholen|Recuperar|Rétablir|Przywróć
Убрать с полки|Прибрати з полиці|Remove from the shelf|Aus der Ablage entfernen|Quitar de la lista|Retirer de la liste|Usuń z półki
Найти на полке|Знайти на полиці|Search saved for later|In „Später“ suchen|Buscar en Luego|Chercher dans Plus tard|Szukaj na półce
Здесь будут сайты, которые вы отложите на потом.|Тут будуть сайти, які ви відкладете на потім.|Sites you save for later will be here.|Hier stehen Websites, die Sie für später aufheben.|Aquí estarán los sitios que guardes para luego.|Les sites gardés pour plus tard seront ici.|Tu będą strony odłożone na później.
только что|щойно|just now|gerade eben|ahora mismo|à l’instant|przed chwilą
Ещё {n}|Ще {n}|{n} more|{n} weitere|{n} más|{n} de plus|Jeszcze {n}
Группа|Група|Group|Gruppe|Grupo|Groupe|Grupa
Название группы|Назва групи|Group name|Name der Gruppe|Nombre del grupo|Nom du groupe|Nazwa grupy
Новая группа|Нова група|New group|Neue Gruppe|Nuevo grupo|Nouveau groupe|Nowa grupa
В группу «{name}»|До групи «{name}»|Move to “{name}”|In „{name}“ verschieben|Mover a «{name}»|Mettre dans « {name} »|Do grupy „{name}”
Убрать из группы|Прибрати з групи|Remove from group|Aus Gruppe entfernen|Quitar del grupo|Retirer du groupe|Usuń z grupy
Переименовать|Перейменувати|Rename|Umbenennen|Cambiar nombre|Renommer|Zmień nazwę
Сменить цвет|Змінити колір|Change colour|Farbe ändern|Cambiar color|Changer la couleur|Zmień kolor
Свернуть группу|Згорнути групу|Collapse group|Gruppe einklappen|Contraer grupo|Réduire le groupe|Zwiń grupę
Развернуть группу|Розгорнути групу|Expand group|Gruppe ausklappen|Expandir grupo|Développer le groupe|Rozwiń grupę
Разгруппировать|Розгрупувати|Ungroup|Gruppierung aufheben|Desagrupar|Dissocier|Rozgrupuj
Закрыть группу|Закрити групу|Close group|Gruppe schließen|Cerrar grupo|Fermer le groupe|Zamknij grupę
Вкладок: {n}|Вкладок: {n}|Tabs: {n}|Tabs: {n}|Pestañas: {n}|Onglets : {n}|Karty: {n}
Где вкладки|Де вкладки|Where the tabs are|Wo die Tabs sind|Dónde están las pestañas|Où sont les onglets|Gdzie są karty
Разрешения сайтов, прокси, сертификаты|Дозволи сайтів, проксі, сертифікати|Site permissions, proxy, certificates|Website-Berechtigungen, Proxy, Zertifikate|Permisos de sitios, proxy, certificados|Autorisations des sites, proxy, certificats|Uprawnienia stron, proxy, certyfikaty
профиль {n}|профіль {n}|profile {n}|Profil {n}|perfil {n}|profil {n}|profil {n}
открывали сегодня|відкривали сьогодні|opened today|heute geöffnet|abierto hoy|ouvert aujourd’hui|otwierany dzisiaj
открывали вчера|відкривали вчора|opened yesterday|gestern geöffnet|abierto ayer|ouvert hier|otwierany wczoraj
открывали {day}|відкривали {day}|opened {day}|geöffnet: {day}|abierto: {day}|ouvert : {day}|otwierany: {day}
Расширения добавляют в Velm новые кнопки и умения. Пока здесь пусто.|Розширення додають у Velm нові кнопки та вміння. Поки тут порожньо.|Extensions add new buttons and abilities to Velm. There are none yet.|Erweiterungen geben Velm neue Knöpfe und Fähigkeiten. Noch gibt es keine.|Las extensiones añaden botones y funciones a Velm. Aún no hay ninguna.|Les extensions ajoutent des boutons et des fonctions à Velm. Il n’y en a pas encore.|Rozszerzenia dodają do Velm nowe przyciski i funkcje. Na razie nie ma żadnych.
Общие|Загальні|General|Allgemein|General|Général|Ogólne
Любую можно заменить своей|Будь-яку можна замінити своєю|Any of them can be changed|Jede lässt sich ändern|Puedes cambiar cualquiera|Chacun peut être modifié|Każdy można zmienić
Размер Velm|Розмір Velm|Size of Velm|Größe von Velm|Tamaño de Velm|Taille de Velm|Rozmiar Velm
Вкладки, меню и карточки. Сайты остаются прежними|Вкладки, меню та картки. Сайти залишаються як були|Tabs, menus and cards. Sites stay as they are|Tabs, Menüs und Karten. Websites bleiben unverändert|Pestañas, menús y tarjetas. Los sitios no cambian|Onglets, menus et cartes. Les sites ne changent pas|Karty, menu i panele. Strony zostają bez zmian
Обычный|Звичайний|Usual|Normal|Normal|Normale|Zwykły
Крупный|Великий|Large|Groß|Grande|Grande|Duży
По времени|За часом|By time|Nach Uhrzeit|Por hora|Selon l’heure|Według godziny
Тёмная тема по часам|Темна тема за годинами|Dark theme by the clock|Dunkles Design nach Uhrzeit|Tema oscuro por horas|Thème sombre selon l’heure|Ciemny motyw według godzin
с|з|from|von|de|de|od
до|до|to|bis|a|à|do
Начало|Початок|Start|Beginn|Inicio|Début|Początek
Конец|Кінець|End|Ende|Fin|Fin|Koniec
Раньше|Раніше|Earlier|Früher|Antes|Plus tôt|Wcześniej
Позже|Пізніше|Later|Später|Después|Plus tard|Później
Второй цвет|Другий колір|Second colour|Zweite Farbe|Segundo color|Seconde couleur|Drugi kolor
Окно переливается из одного цвета в другой|Вікно переливається з одного кольору в інший|The window flows from one colour into the other|Das Fenster geht von einer Farbe in die andere über|La ventana pasa de un color al otro|La fenêtre passe d’une couleur à l’autre|Okno przechodzi z jednego koloru w drugi
Без второго цвета|Без другого кольору|No second colour|Keine zweite Farbe|Sin segundo color|Sans seconde couleur|Bez drugiego koloru
Нажмите на строку, а затем новое сочетание клавиш.|Натисніть на рядок, а потім нове сполучення клавіш.|Press a line, then the new keys.|Klicken Sie auf eine Zeile und drücken Sie dann die neuen Tasten.|Pulsa una línea y luego las teclas nuevas.|Cliquez sur une ligne, puis appuyez sur les nouvelles touches.|Kliknij wiersz, a potem naciśnij nowy skrót.
Вернуть обычные клавиши|Повернути звичайні клавіші|Restore the usual keys|Übliche Tasten wiederherstellen|Restaurar las teclas habituales|Rétablir les touches habituelles|Przywróć zwykłe klawisze
Вернуть {name}|Повернути {name}|Back to {name}|Zurück zu {name}|Volver a {name}|Revenir à {name}|Wróć do {name}
Свой поиск|Свій пошук|Your own search|Eigene Suche|Búsqueda propia|Votre propre recherche|Własna wyszukiwarka
Короткое слово|Коротке слово|Short word|Kurzwort|Palabra corta|Mot court|Krótkie słowo
Адрес поиска, где вместо слов стоит %s|Адреса пошуку, де замість слів стоїть %s|Search address with %s in place of the words|Suchadresse mit %s anstelle der Wörter|Dirección de búsqueda con %s en lugar de las palabras|Adresse de recherche avec %s à la place des mots|Adres wyszukiwania z %s zamiast słów
Искать в {name}|Шукати в {name}|Search in {name}|Suchen in {name}|Buscar en {name}|Chercher dans {name}|Szukaj w {name}
Википедия|Вікіпедія|Wikipedia|Wikipedia|Wikipedia|Wikipédia|Wikipedia
Википедии|Вікіпедії|Wikipedia|Wikipedia|Wikipedia|Wikipédia|Wikipedii
Сразу на сайте|Одразу на сайті|Right on the site|Direkt auf der Website|Directo en el sitio|Directement sur le site|Od razu na stronie
Ответ|Відповідь|Answer|Antwort|Respuesta|Réponse|Odpowiedź
Недавно закрытые|Нещодавно закриті|Recently closed|Kürzlich geschlossen|Cerradas hace poco|Fermés récemment|Ostatnio zamknięte
Название|Назва|Name|Name|Nombre|Nom|Nazwa
Похожие запросы|Схожі запити|Similar searches|Ähnliche Suchen|Búsquedas similares|Recherches similaires|Podobne wyszukiwania
`.trim().split("\n")) {
  const row = line.split("|");
  VelmLang.words.set(row[0], row);
}
