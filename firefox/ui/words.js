/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Words only this Velm needs, in the order of lang.js: Russian (the key), Ukrainian, English, German, Spanish, French, Polish, Romanian.
for (const line of `
Защита на этом сайте|Захист на цьому сайті|Protection on this site|Schutz auf dieser Seite|Protección en este sitio|Protection sur ce site|Ochrona na tej stronie|Protecție pe acest site
Защита на всех сайтах|Захист на всіх сайтах|Protection on all sites|Schutz auf allen Seiten|Protección en todos los sitios|Protection sur tous les sites|Ochrona na wszystkich stronach|Protecție pe toate site-urile
Вы под защитой|Ви під захистом|You are protected|Sie sind geschützt|Estás protegido|Vous êtes protégé|Jesteś pod ochroną|Sunteți protejat
Защита выключена|Захист вимкнено|Protection is off|Schutz ist aus|La protección está desactivada|La protection est désactivée|Ochrona jest wyłączona|Protecția este oprită
Защита выключена на этом сайте|Захист вимкнено на цьому сайті|Protection is off on this site|Schutz ist auf dieser Seite aus|Protección desactivada en este sitio|Protection désactivée sur ce site|Ochrona wyłączona na tej stronie|Protecția este oprită pe acest site
Не вводите здесь пароли|Не вводьте тут паролі|Do not enter passwords here|Geben Sie hier keine Passwörter ein|No escribas contraseñas aquí|Ne saisissez pas de mot de passe ici|Nie wpisuj tu haseł|Nu introduceți parole aici
Уже открыто|Уже відкрито|Already open|Schon geöffnet|Ya abiertas|Déjà ouverts|Już otwarte|Deja deschise
Сайты|Сайти|Sites|Websites|Sitios|Sites|Strony|Site-uri
Закладки и история|Закладки та історія|Bookmarks and history|Lesezeichen und Verlauf|Marcadores e historial|Favoris et historique|Zakładki i historia|Marcaje și istoric
Команды|Команди|Commands|Befehle|Comandos|Commandes|Polecenia|Comenzi
Найти в {name}|Знайти в {name}|Search with {name}|Mit {name} suchen|Buscar con {name}|Rechercher avec {name}|Szukaj w {name}|Caută cu {name}
Перейти|Перейти|Go|Wechseln|Ir|Aller|Przejdź|Mergi
Найти|Знайти|Search|Suchen|Buscar|Rechercher|Szukaj|Caută
За последний час|За останню годину|In the last hour|In der letzten Stunde|En la última hora|Dans la dernière heure|W ostatniej godzinie|În ultima oră
Сегодня ночью|Сьогодні вночі|Last night|Heute Nacht|Esta madrugada|Cette nuit|Dziś w nocy|Azi-noapte
Сегодня утром|Сьогодні вранці|This morning|Heute Morgen|Esta mañana|Ce matin|Dziś rano|Azi-dimineață
Сегодня днём|Сьогодні вдень|This afternoon|Heute Nachmittag|Esta tarde|Cet après-midi|Dziś po południu|Azi după-amiază
Сегодня вечером|Сьогодні ввечері|This evening|Heute Abend|Esta noche|Ce soir|Dziś wieczorem|Astă-seară
В закладках|У закладках|Bookmarked|Als Lesezeichen gespeichert|En marcadores|Dans les favoris|W zakładkach|În marcaje
Убрано из закладок|Прибрано із закладок|Bookmark removed|Lesezeichen entfernt|Marcador eliminado|Favori supprimé|Usunięto z zakładek|Eliminat din marcaje
Убрать|Прибрати|Remove|Entfernen|Quitar|Retirer|Usuń|Elimină
Ждём ответа от {name}|Чекаємо відповіді від {name}|Waiting for {name}|Warten auf {name}|Esperando a {name}|En attente de {name}|Czekamy na {name}|Se așteaptă {name}
Velm попробует ещё раз через {n} с и откроет сайт сам|Velm спробує ще раз через {n} с і відкриє сайт сам|Velm will try again in {n} s and open the site by itself|Velm versucht es in {n} s erneut und öffnet die Seite selbst|Velm lo intentará de nuevo en {n} s y abrirá el sitio solo|Velm réessaiera dans {n} s et ouvrira le site tout seul|Velm spróbuje ponownie za {n} s i sam otworzy stronę|Velm va încerca din nou peste {n} s și va deschide site-ul singur
Пробуем ещё раз…|Пробуємо ще раз…|Trying again…|Neuer Versuch…|Intentándolo de nuevo…|Nouvelle tentative…|Próbujemy ponownie…|Se încearcă din nou…
Нет интернета|Немає інтернету|No internet|Kein Internet|Sin internet|Pas d’internet|Brak internetu|Fără internet
Velm откроет сайт сам, как только связь появится|Velm відкриє сайт сам, щойно з’явиться зв’язок|Velm will open the site as soon as you are back online|Velm öffnet die Seite, sobald die Verbindung wieder da ist|Velm abrirá el sitio en cuanto vuelva la conexión|Velm ouvrira le site dès le retour de la connexion|Velm otworzy stronę, gdy tylko wróci połączenie|Velm va deschide site-ul imediat ce revine conexiunea
Сайт {name} не отвечает|Сайт {name} не відповідає|{name} is not responding|{name} antwortet nicht|{name} no responde|{name} ne répond pas|{name} nie odpowiada|{name} nu răspunde
Возможно, он сейчас не работает. Попробуйте позже.|Можливо, він зараз не працює. Спробуйте пізніше.|It may be down right now. Try again later.|Vielleicht ist die Seite gerade nicht erreichbar. Versuchen Sie es später.|Puede que ahora no funcione. Inténtalo más tarde.|Il est peut-être en panne. Réessayez plus tard.|Być może teraz nie działa. Spróbuj później.|Poate că nu funcționează acum. Încercați mai târziu.
Сайт {name} не нашёлся|Сайт {name} не знайдено|{name} was not found|{name} wurde nicht gefunden|No se encontró {name}|{name} est introuvable|Nie znaleziono {name}|{name} nu a fost găsit
Проверьте, нет ли в адресе ошибки|Перевірте, чи немає в адресі помилки|Check the address for a mistake|Prüfen Sie die Adresse auf Tippfehler|Comprueba si hay un error en la dirección|Vérifiez que l’adresse est correcte|Sprawdź, czy w adresie nie ma błędu|Verificați dacă adresa este corectă
Страница не открылась|Сторінка не відкрилася|The page did not open|Die Seite wurde nicht geöffnet|La página no se abrió|La page ne s’est pas ouverte|Strona się nie otworzyła|Pagina nu s-a deschis
Попробовать сейчас|Спробувати зараз|Try now|Jetzt versuchen|Probar ahora|Essayer maintenant|Spróbuj teraz|Încearcă acum
Подробности|Подробиці|Details|Details|Detalles|Détails|Szczegóły|Detalii
Эта страница|Ця сторінка|This page|Diese Seite|Esta página|Cette page|Ta strona|Această pagină
Кнопки|Кнопки|Buttons|Knöpfe|Botones|Boutons|Przyciski|Butoane
Защита и пароли|Захист і паролі|Protection and passwords|Schutz und Passwörter|Protección y contraseñas|Protection et mots de passe|Ochrona i hasła|Protecție și parole
Назад к настройкам|Назад до налаштувань|Back to settings|Zurück zu den Einstellungen|Volver a los ajustes|Retour aux réglages|Wróć do ustawień|Înapoi la setări
Ниже ещё вкладки: {n}|Нижче ще вкладки: {n}|More tabs below: {n}|Weitere Tabs unten: {n}|Más pestañas abajo: {n}|Autres onglets plus bas : {n}|Więcej kart poniżej: {n}|Mai multe file jos: {n}
Velm обновлён: {n}|Velm оновлено: {n}|Velm updated: {n}|Velm aktualisiert: {n}|Velm actualizado: {n}|Velm mis à jour : {n}|Velm zaktualizowany: {n}|Velm a fost actualizat: {n}
Установить сейчас|Встановити зараз|Install now|Jetzt installieren|Instalar ahora|Installer maintenant|Zainstaluj teraz|Instalează acum
У вас последняя версия: {n}|У вас остання версія: {n}|You have the latest version: {n}|Sie haben die neueste Version: {n}|Tienes la última versión: {n}|Vous avez la dernière version : {n}|Masz najnowszą wersję: {n}|Aveți cea mai nouă versiune: {n}
Закрепить|Закріпити|Pin|Anheften|Fijar|Épingler|Przypnij|Fixează
Открепить|Відкріпити|Unpin|Lösen|Desfijar|Désépingler|Odepnij|Anulează fixarea
Дублировать|Дублювати|Duplicate|Duplizieren|Duplicar|Dupliquer|Duplikuj|Duplică
Выключить звук|Вимкнути звук|Mute|Stummschalten|Silenciar|Couper le son|Wycisz|Oprește sunetul
Включить звук|Увімкнути звук|Unmute|Ton einschalten|Activar sonido|Rétablir le son|Włącz dźwięk|Pornește sunetul
Закрыть остальные|Закрити інші|Close others|Andere schließen|Cerrar las demás|Fermer les autres|Zamknij pozostałe|Închide celelalte
Снимок страницы|Знімок сторінки|Picture of the page|Bildschirmfoto der Seite|Captura de la página|Capture de la page|Zrzut strony|Captură de pagină
Выделите мышью нужную часть|Виділіть мишею потрібну частину|Select a part with the mouse|Bereich mit der Maus auswählen|Selecciona una parte con el ratón|Sélectionnez une partie à la souris|Zaznacz myszą fragment|Selectați o parte cu mouse-ul
Видимая часть|Видима частина|What is seen|Sichtbarer Teil|Parte visible|Partie visible|Widoczna część|Ce se vede
Вся страница|Уся сторінка|Whole page|Ganze Seite|Página completa|Page entière|Cała strona|Toată pagina
Снимаю…|Знімаю…|Taking the picture…|Wird aufgenommen…|Capturando…|Capture en cours…|Robię zrzut…|Se face captura…
Снимок скопирован|Знімок скопійовано|Picture copied|Bild kopiert|Captura copiada|Capture copiée|Zrzut skopiowany|Captură copiată
Снимок сохранён|Знімок збережено|Picture saved|Bild gespeichert|Captura guardada|Capture enregistrée|Zrzut zapisany|Captură salvată
Сохранить снимок|Зберегти знімок|Save the picture|Bild speichern|Guardar la captura|Enregistrer la capture|Zapisz zrzut|Salvează captura
Не получилось сделать снимок|Не вдалося зробити знімок|The picture could not be taken|Das Bild konnte nicht aufgenommen werden|No se pudo hacer la captura|La capture a échoué|Nie udało się zrobić zrzutu|Captura nu a reușit
Сделать основным|Зробити основним|Make default|Als Standard festlegen|Hacer predeterminado|Définir par défaut|Ustaw jako domyślną|Setează ca implicit
Основной браузер|Основний браузер|Default browser|Standardbrowser|Navegador predeterminado|Navigateur par défaut|Domyślna przeglądarka|Browser implicit
Windows откроет свои настройки, выберите в них Velm|Windows відкриє свої налаштування, виберіть у них Velm|Windows will open its settings, choose Velm there|Windows öffnet seine Einstellungen, wählen Sie dort Velm|Windows abrirá sus ajustes, elige Velm allí|Windows ouvrira ses paramètres, choisissez-y Velm|Windows otworzy swoje ustawienia, wybierz w nich Velm|Windows își va deschide setările, alegeți Velm acolo
Ссылки из других программ открываются здесь|Посилання з інших програм відкриваються тут|Links from other programs open here|Links aus anderen Programmen öffnen sich hier|Los enlaces de otros programas se abren aquí|Les liens des autres programmes s’ouvrent ici|Odnośniki z innych programów otwierają się tutaj|Linkurile din alte programe se deschid aici
Вперёд (Alt + →)|Вперед (Alt + →)|Forward (Alt + →)|Vorwärts (Alt + →)|Adelante (Alt + →)|Suivant (Alt + →)|Dalej (Alt + →)|Înainte (Alt + →)
Полка «Потом» на новой вкладке|Полиця «Потім» на новій вкладці|Later shelf on the new tab|Ablage „Später“ auf dem neuen Tab|Estante «Luego» en la pestaña nueva|Étagère « Plus tard » sur le nouvel onglet|Półka „Później” na nowej karcie|Raftul „Mai târziu” pe fila nouă
Без неё отложенные сайты остаются в библиотеке|Без неї відкладені сайти залишаються в бібліотеці|Without it, saved sites stay in the library|Ohne sie bleiben gemerkte Seiten in der Bibliothek|Sin él, los sitios guardados siguen en la biblioteca|Sans elle, les sites gardés restent dans la bibliothèque|Bez niej odłożone strony zostają w bibliotece|Fără el, site-urile păstrate rămân în bibliotecă
Росток на новой вкладке|Паросток на новій вкладці|Sprout on the new tab|Keimling auf dem neuen Tab|Brote en la pestaña nueva|Petite pousse sur le nouvel onglet|Kiełek na nowej karcie|Rostok pe fila nouă
Малыш на строке поиска: читает, играет, слушает с вами музыку. Его можно пересадить мышью|Малюк на рядку пошуку: читає, грає, слухає з вами музику. Його можна пересадити мишею|A little one on the search field: reads, plays, listens to music with you. You can move him with the mouse|Ein Kleiner auf dem Suchfeld: liest, spielt, hört mit Ihnen Musik. Sie können ihn mit der Maus umsetzen|Un pequeño en el campo de búsqueda: lee, juega y escucha música contigo. Puedes moverlo con el ratón|Un petit sur le champ de recherche : il lit, joue, écoute la musique avec vous. Vous pouvez le déplacer à la souris|Maluch na polu wyszukiwania: czyta, gra, słucha z tobą muzyki. Możesz go przesadzić myszą|Un prichindel pe câmpul de căutare: citește, se joacă, ascultă muzică împreună cu dvs. Poate fi mutat cu mouse-ul
Наряд Ростка|Вбрання Паростка|What Sprout wears|Kleidung des Keimlings|Ropa de Brote|Tenue de la petite pousse|Strój Kiełka|Ce poartă Rostok
По сезону: на Новый год он сам надевает шапку и шарф|За сезоном: на Новий рік він сам надягає шапку й шарф|By season: for New Year he puts on a hat and a scarf himself|Nach Saison: Zu Neujahr zieht er selbst Mütze und Schal an|Según la temporada: en Año Nuevo se pone solo gorro y bufanda|Selon la saison : au Nouvel An, il met lui-même bonnet et écharpe|Według pory roku: na Nowy Rok sam zakłada czapkę i szalik|După anotimp: de Anul Nou își pune singur căciula și fularul
По сезону|За сезоном|By season|Nach Saison|Según la temporada|Selon la saison|Według pory roku|După anotimp
Без всего|Без нічого|Nothing|Ohne alles|Nada|Rien|Bez niczego|Nimic
Очки|Окуляри|Glasses|Brille|Gafas|Lunettes|Okulary|Ochelari
Бант|Бант|Bow|Schleife|Lazo|Nœud|Kokarda|Papion
Кепка|Кепка|Cap|Kappe|Gorra|Casquette|Czapka z daszkiem|Șapcă
Шарф|Шарф|Scarf|Schal|Bufanda|Écharpe|Szalik|Fular
Открывать прошлые вкладки|Відкривати минулі вкладки|Open the tabs of the last time|Tabs vom letzten Mal öffnen|Abrir las pestañas de la última vez|Rouvrir les onglets de la dernière fois|Otwieraj karty z ostatniego razu|Deschide filele de data trecută
При запуске Velm. Иначе он начинает с чистой новой вкладки|Під час запуску Velm. Інакше він починає з чистої нової вкладки|When Velm starts. Otherwise it begins with a clean new tab|Beim Start von Velm. Sonst beginnt er mit einem leeren neuen Tab|Al iniciar Velm. Si no, empieza con una pestaña nueva limpia|Au démarrage de Velm. Sinon, il commence par un nouvel onglet vide|Po uruchomieniu Velm. W przeciwnym razie zaczyna od czystej nowej karty|La pornirea Velm. Altfel începe cu o filă nouă goală
Все расширения|Усі розширення|All extensions|Alle Erweiterungen|Todas las extensiones|Toutes les extensions|Wszystkie rozszerzenia|Toate extensiile
Найти новые|Знайти нові|Find new ones|Neue finden|Buscar nuevas|En trouver|Znajdź nowe|Găsește altele noi
Работает на этой странице|Працює на цій сторінці|Works on this page|Aktiv auf dieser Seite|Funciona en esta página|Actif sur cette page|Działa na tej stronie|Funcționează pe această pagină
Включится по нажатию|Увімкнеться після натискання|Turns on when pressed|Startet beim Anklicken|Se activa al pulsar|S’active d’un clic|Włączy się po kliknięciu|Pornește la apăsare
Разрешено до закрытия страницы|Дозволено до закриття сторінки|Allowed until the page is closed|Erlaubt, bis die Seite geschlossen wird|Permitido hasta cerrar la página|Autorisé jusqu’à la fermeture de la page|Dozwolone do zamknięcia strony|Permisă până la închiderea paginii
На этой странице не нужно|На цій сторінці не потрібне|Not needed on this page|Auf dieser Seite nicht nötig|No hace falta en esta página|Inutile sur cette page|Na tej stronie niepotrzebne|Nu este necesară pe această pagină
Запрещено на этом сайте|Заборонено на цьому сайті|Not allowed on this site|Auf dieser Website nicht erlaubt|No permitido en este sitio|Interdit sur ce site|Niedozwolone na tej stronie|Nepermisă pe acest site
Сейчас выключено|Зараз вимкнено|Off at the moment|Gerade ausgeschaltet|Ahora está desactivada|Désactivée pour l’instant|Teraz wyłączone|Oprită momentan
Действия|Дії|Actions|Aktionen|Acciones|Actions|Działania|Acțiuni
На этом сайте только по нажатию|На цьому сайті лише після натискання|On this site only when pressed|Auf dieser Website nur beim Anklicken|En este sitio solo al pulsar|Sur ce site, seulement d’un clic|Na tej stronie tylko po kliknięciu|Pe acest site numai la apăsare
Всегда разрешать на этом сайте|Завжди дозволяти на цьому сайті|Always allow on this site|Auf dieser Website immer erlauben|Permitir siempre en este sitio|Toujours autoriser sur ce site|Zawsze zezwalaj na tej stronie|Permite mereu pe acest site
Настройки расширения|Налаштування розширення|Settings of the extension|Einstellungen der Erweiterung|Ajustes de la extensión|Réglages de l’extension|Ustawienia rozszerzenia|Setările extensiei
Подробнее о расширении|Докладніше про розширення|More about the extension|Mehr über die Erweiterung|Más sobre la extensión|En savoir plus sur l’extension|Więcej o rozszerzeniu|Mai multe despre extensie
Удалить расширение|Видалити розширення|Remove the extension|Erweiterung entfernen|Quitar la extensión|Supprimer l’extension|Usuń rozszerzenie|Elimină extensia
Расширения|Розширення|Extensions|Erweiterungen|Extensiones|Extensions|Rozszerzenia|Extensii
Дополнительные настройки|Додаткові налаштування|More settings|Weitere Einstellungen|Más ajustes|Autres réglages|Więcej ustawień|Setări suplimentare
Пароли, разрешения сайтов, прокси|Паролі, дозволи сайтів, проксі|Passwords, site permissions, proxy|Passwörter, Website-Berechtigungen, Proxy|Contraseñas, permisos de sitios, proxy|Mots de passe, autorisations des sites, proxy|Hasła, uprawnienia stron, proxy|Parole, permisiunile site-urilor, proxy
Сведения о сайте|Відомості про сайт|Site information|Informationen zur Website|Información del sitio|Informations sur le site|Informacje o stronie|Informații despre site
Соединение защищено|З’єднання захищене|Connection is secure|Verbindung ist sicher|Conexión segura|Connexion sécurisée|Połączenie jest bezpieczne|Conexiune securizată
Соединение не защищено|З’єднання не захищене|Connection is not secure|Verbindung ist nicht sicher|Conexión no segura|Connexion non sécurisée|Połączenie nie jest bezpieczne|Conexiune nesecurizată
Подтверждено: {name}|Підтверджено: {name}|Verified by {name}|Bestätigt von {name}|Verificado por {name}|Vérifié par {name}|Potwierdza: {name}|Verificat de {name}
Разрешено|Дозволено|Allowed|Erlaubt|Permitido|Autorisé|Dozwolone|Permis
Запрещено|Заборонено|Blocked|Blockiert|Bloqueado|Bloqué|Zablokowane|Blocat
Забыть решение|Забути рішення|Forget this choice|Entscheidung vergessen|Olvidar esta decisión|Oublier ce choix|Zapomnij wybór|Uită această alegere
Удалить данные этого сайта|Видалити дані цього сайту|Delete this site’s data|Daten dieser Website löschen|Borrar los datos de este sitio|Supprimer les données de ce site|Usuń dane tej strony|Șterge datele acestui site
Это завершит вход на сайте. Удалить?|Це завершить сеанс на сайті. Видалити?|This signs you out of the site. Delete?|Sie werden dabei abgemeldet. Löschen?|Se cerrará tu sesión en el sitio. ¿Borrar?|Cela vous déconnectera du site. Supprimer ?|Nastąpi wylogowanie ze strony. Usunąć?|Veți fi deconectat de pe site. Ștergeți?
Не даёт трекерам следить за вами на сайтах|Не дає трекерам стежити за вами на сайтах|Keeps trackers from following you across sites|Hindert Tracker daran, Ihnen auf Websites zu folgen|Impide que los rastreadores te sigan por los sitios|Empêche les traqueurs de vous suivre sur les sites|Nie pozwala śledzić Cię na stronach|Împiedică urmărirea dvs. de la un site la altul
Плавный переход между страницами|Плавний перехід між сторінками|Smooth change of pages|Sanfter Seitenwechsel|Cambio suave de página|Transition douce entre les pages|Płynne przejście między stronami|Schimbare lină a paginilor
Пока медленная страница загружается, старая мягко размывается|Поки повільна сторінка завантажується, стара м’яко розмивається|While a slow page loads, the old one softly blurs|Während eine langsame Seite lädt, verschwimmt die alte sanft|Mientras carga una página lenta, la anterior se difumina|Pendant le chargement d’une page lente, l’ancienne devient floue|Gdy wolna strona się wczytuje, stara delikatnie się rozmywa|Cât timp se încarcă o pagină lentă, cea veche se estompează ușor
Экран приветствия|Екран привітання|Welcome screen|Willkommensbildschirm|Pantalla de bienvenida|Écran de bienvenue|Ekran powitalny|Ecran de bun venit
Добро пожаловать в Velm|Ласкаво просимо до Velm|Welcome to Velm|Willkommen bei Velm|Te damos la bienvenida a Velm|Bienvenue dans Velm|Witamy w Velm|Bun venit la Velm
Настройте его под себя за минуту. Всё можно изменить потом.|Налаштуйте його під себе за хвилину. Усе можна змінити потім.|Make it yours in a minute. You can change everything later.|In einer Minute eingerichtet. Alles lässt sich später ändern.|Hazlo tuyo en un minuto. Todo se puede cambiar después.|Adaptez-le à vos goûts en une minute. Tout peut être changé plus tard.|Dostosuj go w minutę. Wszystko można później zmienić.|Potriviți-l pe gustul dvs. într-un minut. Totul se poate schimba mai târziu.
Как вам удобнее?|Як вам зручніше?|What suits you best?|Wie ist es Ihnen am liebsten?|¿Qué te resulta más cómodo?|Qu’est-ce qui vous convient ?|Jak Ci wygodniej?|Cum vă este mai comod?
Окно за этой карточкой сразу покажет, что получится.|Вікно за цією карткою одразу покаже, що вийде.|The window behind this card shows the result at once.|Das Fenster hinter dieser Karte zeigt sofort das Ergebnis.|La ventana detrás de esta tarjeta muestra el resultado al instante.|La fenêtre derrière cette carte montre aussitôt le résultat.|Okno za tą kartą od razu pokaże efekt.|Fereastra din spatele acestui card arată imediat rezultatul.
Перенести|Перенести|Import|Importieren|Importar|Importer|Importuj|Importă
Пропустить|Пропустити|Skip|Überspringen|Omitir|Passer|Pomiń|Omite
Далее|Далі|Next|Weiter|Siguiente|Suivant|Dalej|Continuă
Быстрая настройка и перенос из других браузеров|Швидке налаштування і перенесення з інших браузерів|Quick setup and import from other browsers|Schnelle Einrichtung und Import aus anderen Browsern|Ajustes rápidos e importación desde otros navegadores|Réglages rapides et import depuis d’autres navigateurs|Szybka konfiguracja i import z innych przeglądarek|Configurare rapidă și import din alte browsere
Возьмите всё с собой|Візьміть усе із собою|Bring everything along|Nehmen Sie alles mit|Trae todo contigo|Emportez tout avec vous|Zabierz wszystko ze sobą|Aduceți totul cu dvs.
Velm скопирует выбранное к себе. В другом браузере ничего не изменится.|Velm скопіює вибране до себе. В іншому браузері нічого не зміниться.|Velm copies what you choose. Nothing changes in the other browser.|Velm kopiert, was Sie auswählen. Im anderen Browser ändert sich nichts.|Velm copia lo que elijas. En el otro navegador no cambia nada.|Velm copie ce que vous choisissez. Rien ne change dans l’autre navigateur.|Velm skopiuje to, co wybierzesz. W drugiej przeglądarce nic się nie zmieni.|Velm copiază ce alegeți. În celălalt browser nu se schimbă nimic.
Других браузеров не нашлось.|Інших браузерів не знайдено.|No other browsers were found.|Keine anderen Browser gefunden.|No se han encontrado otros navegadores.|Aucun autre navigateur trouvé.|Nie znaleziono innych przeglądarek.|Nu s-au găsit alte browsere.
Пароли|Паролі|Passwords|Passwörter|Contraseñas|Mots de passe|Hasła|Parole
Вход на сайтах|Вхід на сайтах|Site sign-ins|Anmeldungen|Sesiones iniciadas|Connexions aux sites|Logowania|Conectări pe site-uri
Переношу…|Переношу…|Importing…|Wird importiert…|Importando…|Importation…|Importowanie…|Se importă…
Перенесено: {what}|Перенесено: {what}|Imported: {what}|Importiert: {what}|Importado: {what}|Importé : {what}|Zaimportowano: {what}|Importate: {what}
Не удалось: {what}|Не вдалося: {what}|Failed: {what}|Fehlgeschlagen: {what}|Error: {what}|Échec : {what}|Nie udało się: {what}|Nu s-au importat: {what}
Введите основной пароль Firefox, чтобы перенести сохранённые пароли.|Введіть основний пароль Firefox, щоб перенести збережені паролі.|Enter the primary password of Firefox to import saved passwords.|Geben Sie das Hauptpasswort von Firefox ein, um gespeicherte Passwörter zu importieren.|Introduce la contraseña maestra de Firefox para importar las contraseñas guardadas.|Saisissez le mot de passe principal de Firefox pour importer les mots de passe enregistrés.|Podaj hasło główne Firefoksa, aby zaimportować zapisane hasła.|Introduceți parola principală din Firefox pentru a importa parolele salvate.
Пароль не подошёл. Попробуйте ещё раз.|Пароль не підійшов. Спробуйте ще раз.|That password did not work. Try again.|Das Passwort stimmt nicht. Versuchen Sie es noch einmal.|La contraseña no es correcta. Inténtalo de nuevo.|Ce mot de passe ne convient pas. Réessayez.|Hasło jest nieprawidłowe. Spróbuj ponownie.|Parola nu este corectă. Încercați din nou.
Оставить отзыв|Залишити відгук|Leave feedback|Feedback geben|Enviar comentarios|Donner son avis|Prześlij opinię|Trimite o părere
Что понравилось, что сломалось, чего не хватает|Що сподобалося, що зламалося, чого бракує|What you like, what broke, what is missing|Was gefällt, was kaputt ist, was fehlt|Qué te gusta, qué falla, qué falta|Ce qui plaît, ce qui casse, ce qui manque|Co się podoba, co nie działa, czego brakuje|Ce vă place, ce s-a stricat, ce lipsește
Как вам Velm?|Як вам Velm?|How is Velm?|Wie finden Sie Velm?|¿Qué te parece Velm?|Que pensez-vous de Velm ?|Jak Ci się podoba Velm?|Cum vi se pare Velm?
О чём отзыв|Про що відгук|What is it about|Worum geht es|De qué se trata|De quoi s’agit-il|Czego dotyczy|Despre ce este vorba
Нравится|Подобається|I like it|Gefällt mir|Me gusta|J’aime|Podoba mi się|Îmi place
Ошибка|Помилка|Bug|Fehler|Error|Bug|Błąd|Eroare
Идея|Ідея|Idea|Idee|Idea|Idée|Pomysł|Idee
Ваш отзыв|Ваш відгук|Your feedback|Ihr Feedback|Tu comentario|Votre avis|Twoja opinia|Părerea dvs.
Расскажите своими словами|Розкажіть своїми словами|Tell it in your own words|Erzählen Sie es in Ihren Worten|Cuéntalo con tus palabras|Racontez avec vos mots|Opowiedz własnymi słowami|Povestiți cu cuvintele dvs.
Как с вами связаться|Як з вами зв’язатися|How to reach you|Wie man Sie erreicht|Cómo contactarte|Comment vous joindre|Jak się z Tobą skontaktować|Cum vă contactăm
Как с вами связаться, если хотите ответ|Як з вами зв’язатися, якщо хочете відповідь|How to reach you, if you want an answer|Kontakt, falls Sie eine Antwort möchten|Cómo contactarte, si quieres respuesta|Comment vous joindre, si vous voulez une réponse|Kontakt, jeśli chcesz odpowiedzi|Cum vă contactăm, dacă doriți un răspuns
Вместе с отзывом уйдёт только это: {what}|Разом із відгуком надійде лише це: {what}|Only this is sent along: {what}|Nur das wird mitgeschickt: {what}|Solo se envía además esto: {what}|Seul ceci est envoyé avec : {what}|Razem z opinią wysyłane jest tylko to: {what}|Se mai trimite doar atât: {what}
Не отправилось. Проверьте интернет и попробуйте ещё раз, текст сохранён.|Не надіслалося. Перевірте інтернет і спробуйте ще раз, текст збережено.|It was not sent. Check the internet and try again, your text is kept.|Nicht gesendet. Prüfen Sie das Internet und versuchen Sie es erneut, der Text bleibt erhalten.|No se ha enviado. Comprueba internet e inténtalo de nuevo; el texto se conserva.|Non envoyé. Vérifiez internet et réessayez, le texte est conservé.|Nie wysłano. Sprawdź internet i spróbuj ponownie, tekst został zachowany.|Nu s-a trimis. Verificați internetul și încercați din nou, textul s-a păstrat.
Отправить|Надіслати|Send|Senden|Enviar|Envoyer|Wyślij|Trimite
Отправляю…|Надсилаю…|Sending…|Wird gesendet…|Enviando…|Envoi…|Wysyłanie…|Se trimite…
Спасибо!|Дякуємо!|Thank you!|Danke!|¡Gracias!|Merci !|Dziękujemy!|Mulțumim!
Отзыв отправлен.|Відгук надіслано.|Your feedback has been sent.|Ihr Feedback wurde gesendet.|Tu comentario se ha enviado.|Votre avis a été envoyé.|Opinia została wysłana.|Părerea dvs. a fost trimisă.
Трекеры разрешены.|Трекери дозволено.|Trackers are allowed.|Tracker sind erlaubt.|Los rastreadores están permitidos.|Les traqueurs sont autorisés.|Elementy śledzące są dozwolone.|Elementele de urmărire sunt permise.
Трекеры блокируются.|Трекери блокуються.|Trackers are blocked.|Tracker werden blockiert.|Los rastreadores se bloquean.|Les traqueurs sont bloqués.|Elementy śledzące są blokowane.|Elementele de urmărire sunt blocate.
Остановлено на этой странице: {n}|Зупинено на цій сторінці: {n}|Stopped on this page: {n}|Auf dieser Seite gestoppt: {n}|Detenidos en esta página: {n}|Arrêtés sur cette page : {n}|Zatrzymane na tej stronie: {n}|Oprite pe această pagină: {n}
Списки трекеров, отозванных сертификатов и расширений обновляются с серверов Mozilla. Эти серверы видят ваш IP-адрес.|Списки трекерів, відкликаних сертифікатів і розширень оновлюються із серверів Mozilla. Ці сервери бачать вашу IP-адресу.|Lists of trackers, revoked certificates and extensions are updated from Mozilla servers. These servers see your IP address.|Listen von Trackern, widerrufenen Zertifikaten und Erweiterungen werden von Mozilla-Servern aktualisiert. Diese Server sehen Ihre IP-Adresse.|Las listas de rastreadores, certificados revocados y extensiones se actualizan desde servidores de Mozilla. Esos servidores ven tu dirección IP.|Les listes de traqueurs, de certificats révoqués et d’extensions sont mises à jour depuis les serveurs de Mozilla. Ces serveurs voient votre adresse IP.|Listy elementów śledzących, unieważnionych certyfikatów i rozszerzeń są aktualizowane z serwerów Mozilli. Te serwery widzą Twój adres IP.|Listele elementelor de urmărire, certificatele revocate și extensiile se actualizează de pe serverele Mozilla. Aceste servere văd adresa dvs. IP.
Перевод страницы|Переклад сторінки|Page translation|Seitenübersetzung|Traducción de la página|Traduction de la page|Tłumaczenie strony|Traducerea paginii
Перевести страницу|Перекласти сторінку|Translate page|Seite übersetzen|Traducir la página|Traduire la page|Przetłumacz stronę|Tradu pagina
Язык страницы|Мова сторінки|Page language|Sprache der Seite|Idioma de la página|Langue de la page|Język strony|Limba paginii
Язык перевода|Мова перекладу|Translate to|Übersetzen in|Traducir al|Traduire en|Przetłumacz na|Tradu în
Не распознан|Не розпізнано|Not recognised|Nicht erkannt|No reconocido|Non reconnue|Nierozpoznany|Nerecunoscută
Язык текста|Мова тексту|Text language|Sprache des Textes|Idioma del texto|Langue du texte|Język tekstu|Limba textului
Выберите язык текста.|Виберіть мову тексту.|Choose the language of the text.|Wählen Sie die Sprache des Textes.|Elige el idioma del texto.|Choisissez la langue du texte.|Wybierz język tekstu.|Alegeți limba textului.
Текст уже на этом языке.|Текст уже цією мовою.|The text is already in this language.|Der Text ist bereits in dieser Sprache.|El texto ya está en este idioma.|Le texte est déjà dans cette langue.|Tekst jest już w tym języku.|Textul este deja în această limbă.
Перевод делает этот компьютер.|Переклад робить цей комп’ютер.|This computer does the translation.|Dieser Computer übersetzt selbst.|La traducción se hace en este ordenador.|La traduction est faite par cet ordinateur.|Tłumaczenie wykonuje ten komputer.|Traducerea se face pe acest computer.
Обновить и перезапустить|Оновити й перезапустити|Update and restart|Aktualisieren und neu starten|Actualizar y reiniciar|Mettre à jour et redémarrer|Zaktualizuj i uruchom ponownie|Actualizează și repornește
Обновлять Velm автоматически|Оновлювати Velm автоматично|Update Velm automatically|Velm automatisch aktualisieren|Actualizar Velm automáticamente|Mettre Velm à jour automatiquement|Aktualizuj Velm automatycznie|Actualizează Velm automat
Новая версия ставится, когда Velm закрыт|Нова версія встановлюється, коли Velm закрито|The new version is installed when Velm is closed|Die neue Version wird installiert, wenn Velm geschlossen ist|La nueva versión se instala cuando Velm está cerrado|La nouvelle version s’installe quand Velm est fermé|Nowa wersja instaluje się, gdy Velm jest zamknięty|Versiunea nouă se instalează când Velm este închis
Проверить обновления|Перевірити оновлення|Check for updates|Nach Updates suchen|Buscar actualizaciones|Rechercher des mises à jour|Sprawdź aktualizacje|Caută actualizări
Скачивается новая версия: {n}%|Завантажується нова версія: {n}%|Downloading the new version: {n}%|Neue Version wird geladen: {n} %|Descargando la nueva versión: {n} %|Téléchargement de la nouvelle version : {n} %|Pobieranie nowej wersji: {n}%|Se descarcă versiunea nouă: {n}%
Новая версия готова: {n}|Нова версія готова: {n}|New version ready: {n}|Neue Version bereit: {n}|Nueva versión lista: {n}|Nouvelle version prête : {n}|Nowa wersja gotowa: {n}|Versiune nouă disponibilă: {n}
Не получилось обновить. Velm попробует позже.|Не вдалося оновити. Velm спробує пізніше.|Could not update. Velm will try again later.|Aktualisierung fehlgeschlagen. Velm versucht es später erneut.|No se pudo actualizar. Velm lo intentará más tarde.|Mise à jour impossible. Velm réessaiera plus tard.|Nie udało się zaktualizować. Velm spróbuje później.|Actualizarea nu a reușit. Velm va încerca mai târziu.
Распознавать голос на этом компьютере|Розпізнавати голос на цьому комп’ютері|Recognise speech on this computer|Sprache auf diesem Computer erkennen|Reconocer la voz en este ordenador|Reconnaître la voix sur cet ordinateur|Rozpoznawaj mowę na tym komputerze|Recunoaște vocea pe acest computer
Ваш голос не уходит в интернет|Ваш голос не потрапляє в інтернет|Your voice does not go to the internet|Ihre Stimme geht nicht ins Internet|Tu voz no sale a internet|Votre voix ne va pas sur Internet|Twój głos nie trafia do internetu|Vocea nu ajunge pe internet
Скачивается модель: {n}%|Завантажується модель: {n}%|Downloading the model: {n}%|Modell wird geladen: {n} %|Descargando el modelo: {n} %|Téléchargement du modèle : {n} %|Pobieranie modelu: {n}%|Se descarcă modelul: {n}%
Нужно скачать {n} МБ. Нажмите ещё раз, чтобы начать.|Потрібно завантажити {n} МБ. Натисніть ще раз, щоб почати.|{n} MB to download. Press again to start.|{n} MB müssen geladen werden. Zum Starten erneut drücken.|Hay que descargar {n} MB. Pulsa otra vez para empezar.|{n} Mo à télécharger. Appuyez encore pour commencer.|Trzeba pobrać {n} MB. Naciśnij ponownie, aby zacząć.|Se vor descărca {n} MB. Apăsați din nou pentru a începe.
Узнаю размер модели…|Дізнаюся розмір моделі…|Checking the size of the model…|Größe des Modells wird geprüft…|Comprobando el tamaño del modelo…|Vérification de la taille du modèle…|Sprawdzam rozmiar modelu…|Se află dimensiunea modelului…
Не получилось скачать модель. Проверьте подключение к интернету.|Не вдалося завантажити модель. Перевірте підключення до інтернету.|Could not download the model. Check your internet connection.|Modell konnte nicht geladen werden. Prüfen Sie die Internetverbindung.|No se pudo descargar el modelo. Comprueba la conexión a internet.|Impossible de télécharger le modèle. Vérifiez votre connexion Internet.|Nie udało się pobrać modelu. Sprawdź połączenie z internetem.|Modelul nu s-a descărcat. Verificați conexiunea la internet.
Сейчас слушает Windows. Для своего распознавания нужно скачать модель.|Зараз слухає Windows. Для власного розпізнавання потрібно завантажити модель.|Windows listens now. Velm’s own recognition needs a model to download.|Jetzt hört Windows zu. Für die eigene Erkennung muss ein Modell geladen werden.|Ahora escucha Windows. El reconocimiento propio necesita descargar un modelo.|Windows écoute pour l’instant. La reconnaissance de Velm nécessite un modèle à télécharger.|Teraz słucha Windows. Własne rozpoznawanie wymaga pobrania modelu.|Acum ascultă Windows. Recunoașterea proprie are nevoie de un model descărcat.
Говорите…|Говоріть…|Speak…|Sprechen Sie…|Habla…|Parlez…|Mów…|Vorbiți…
Не получилось услышать. Проверьте микрофон.|Не вдалося почути. Перевірте мікрофон.|Could not hear you. Check the microphone.|Nichts zu hören. Prüfen Sie das Mikrofon.|No se te oye. Comprueba el micrófono.|Impossible de vous entendre. Vérifiez le microphone.|Nic nie słychać. Sprawdź mikrofon.|Nu s-a auzit nimic. Verificați microfonul.
Скопировано|Скопійовано|Copied|Kopiert|Copiado|Copié|Skopiowano|Copiat
На этом сайте|На цьому сайті|On this site|Auf dieser Website|En este sitio|Sur ce site|Na tej stronie|Pe acest site
Фильтры рекламы тоже приходят с серверов Mozilla, а русский и украинский список — с сервера Adblock Plus.|Фільтри реклами теж надходять із серверів Mozilla, а російський та український список — із сервера Adblock Plus.|Ad filters come from Mozilla’s servers too; the Russian and Ukrainian list comes from the Adblock Plus server.|Auch die Werbefilter kommen von Mozilla-Servern, die russische und ukrainische Liste vom Adblock-Plus-Server.|Los filtros de anuncios también vienen de los servidores de Mozilla; la lista rusa y ucraniana, del servidor de Adblock Plus.|Les filtres publicitaires viennent aussi des serveurs de Mozilla ; la liste russe et ukrainienne, du serveur d’Adblock Plus.|Filtry reklam też pochodzą z serwerów Mozilli, a lista rosyjska i ukraińska z serwera Adblock Plus.|Filtrele de reclame vin și de pe serverele Mozilla; lista rusă și ucraineană vine de pe serverul Adblock Plus.
Перевести|Перекласти|Translate|Übersetzen|Traducir|Traduire|Przetłumacz|Tradu
Показать оригинал|Показати оригінал|Show original|Original anzeigen|Mostrar el original|Afficher l’original|Pokaż oryginał|Arată originalul
Перевод включён. Текст переводится по мере прокрутки.|Переклад увімкнено. Текст перекладається під час гортання.|Translation is on. The text is translated as you scroll.|Übersetzung ist an. Der Text wird beim Scrollen übersetzt.|Traducción activada. El texto se traduce al desplazarte.|Traduction activée. Le texte est traduit au fil du défilement.|Tłumaczenie włączone. Tekst jest tłumaczony podczas przewijania.|Traducerea este pornită. Textul se traduce pe măsură ce derulați.
Перевожу… В первый раз для языка скачивается словарь.|Перекладаю… Уперше для мови завантажується словник.|Translating… A dictionary is downloaded the first time a language is used.|Wird übersetzt… Beim ersten Mal wird für die Sprache ein Wörterbuch geladen.|Traduciendo… La primera vez se descarga un diccionario del idioma.|Traduction en cours… La première fois, un dictionnaire de la langue est téléchargé.|Tłumaczę… Za pierwszym razem pobierany jest słownik języka.|Se traduce… La prima folosire a unei limbi se descarcă un dicționar.
Не получилось перевести. Проверьте подключение к интернету.|Не вдалося перекласти. Перевірте підключення до інтернету.|Could not translate. Check your internet connection.|Übersetzung fehlgeschlagen. Prüfen Sie die Internetverbindung.|No se pudo traducir. Comprueba la conexión a internet.|Échec de la traduction. Vérifiez la connexion à Internet.|Nie udało się przetłumaczyć. Sprawdź połączenie z internetem.|Traducerea nu a reușit. Verificați conexiunea la internet.
Выберите язык страницы.|Виберіть мову сторінки.|Choose the page language.|Wählen Sie die Sprache der Seite.|Elige el idioma de la página.|Choisissez la langue de la page.|Wybierz język strony.|Alegeți limba paginii.
Страница уже на этом языке.|Сторінка вже цією мовою.|The page is already in this language.|Die Seite ist bereits in dieser Sprache.|La página ya está en este idioma.|La page est déjà dans cette langue.|Strona jest już w tym języku.|Pagina este deja în această limbă.
Перевод делает этот компьютер. Текст страницы никуда не отправляется.|Переклад робить цей комп’ютер. Текст сторінки нікуди не надсилається.|This computer does the translation. The text of the page is not sent anywhere.|Dieser Computer übersetzt selbst. Der Text der Seite wird nirgendwohin gesendet.|La traducción se hace en este equipo. El texto de la página no se envía a ningún sitio.|Cet ordinateur fait la traduction. Le texte de la page n’est envoyé nulle part.|Tłumaczy ten komputer. Tekst strony nie jest nigdzie wysyłany.|Traducerea se face pe acest computer. Textul paginii nu este trimis nicăieri.
Всегда переводить: {name}|Завжди перекладати: {name}|Always translate: {name}|Immer übersetzen: {name}|Traducir siempre: {name}|Toujours traduire : {name}|Zawsze tłumacz: {name}|Tradu mereu: {name}
Страницы переводит этот компьютер. С серверов Mozilla скачиваются только словари, текст страницы туда не попадает.|Сторінки перекладає цей комп’ютер. Із серверів Mozilla завантажуються лише словники, текст сторінки туди не потрапляє.|Pages are translated on this computer. Only dictionaries are downloaded from Mozilla servers; the text of the page does not go there.|Seiten werden auf diesem Computer übersetzt. Von Mozilla-Servern werden nur Wörterbücher geladen, der Text der Seite gelangt nicht dorthin.|Las páginas se traducen en este equipo. De los servidores de Mozilla solo se descargan diccionarios; el texto de la página no llega allí.|Les pages sont traduites sur cet ordinateur. Seuls des dictionnaires sont téléchargés depuis les serveurs de Mozilla ; le texte de la page n’y est pas envoyé.|Strony tłumaczy ten komputer. Z serwerów Mozilli pobierane są tylko słowniki, tekst strony tam nie trafia.|Paginile se traduc pe acest computer. De pe serverele Mozilla se descarcă doar dicționare; textul paginii nu ajunge acolo.
Обновить страницу|Оновити сторінку|Reload page|Seite neu laden|Recargar la página|Actualiser la page|Odśwież stronę|Reîncarcă pagina
Обновить страницу (Ctrl + R)|Оновити сторінку (Ctrl + R)|Reload page (Ctrl + R)|Seite neu laden (Strg + R)|Recargar la página (Ctrl + R)|Actualiser la page (Ctrl + R)|Odśwież stronę (Ctrl + R)|Reîncarcă pagina (Ctrl + R)
Остановить загрузку|Зупинити завантаження|Stop loading|Laden abbrechen|Detener la carga|Arrêter le chargement|Zatrzymaj wczytywanie|Oprește încărcarea
Быстрые кнопки|Швидкі кнопки|Quick buttons|Schnelltasten|Botones rápidos|Boutons rapides|Szybkie przyciski|Butoane rapide
В островке. Если вкладки сбоку или сверху — рядом с ними|В острівці. Якщо вкладки збоку чи зверху — поруч із ними|In the island. With tabs at the side or on top, next to them|In der Insel. Bei Tabs an der Seite oder oben neben ihnen|En la isla. Con pestañas al lado o arriba, junto a ellas|Dans l’îlot. Avec les onglets sur le côté ou en haut, à côté d’eux|Na wysepce. Gdy karty są z boku lub u góry — obok nich|În insulă. Dacă filele sunt în lateral sau sus, lângă ele
Фон|Фон|Background|Hintergrund|Fondo|Arrière-plan|Tło|Fundal
Свой фон|Власний фон|Your background|Eigener Hintergrund|Tu fondo|Votre arrière-plan|Własne tło|Fundal propriu
Сменить фон|Змінити фон|Change background|Hintergrund ändern|Cambiar el fondo|Changer l’arrière-plan|Zmień tło|Schimbă fundalul
Убрать фон|Прибрати фон|Remove background|Hintergrund entfernen|Quitar el fondo|Retirer l’arrière-plan|Usuń tło|Elimină fundalul
Выбрать картинку|Вибрати зображення|Choose a picture|Bild auswählen|Elegir una imagen|Choisir une image|Wybierz obraz|Alege o imagine
Картинка остаётся на этом компьютере|Зображення залишається на цьому комп’ютері|The picture stays on this computer|Das Bild bleibt auf diesem Computer|La imagen se queda en este ordenador|L’image reste sur cet ordinateur|Obraz pozostaje na tym komputerze|Imaginea rămâne pe acest computer
Не получилось открыть картинку. Попробуйте другую.|Не вдалося відкрити зображення. Спробуйте інше.|Could not open the picture. Try another one.|Das Bild konnte nicht geöffnet werden. Versuchen Sie ein anderes.|No se pudo abrir la imagen. Prueba con otra.|Impossible d’ouvrir l’image. Essayez-en une autre.|Nie udało się otworzyć obrazu. Spróbuj innego.|Imaginea nu s-a deschis. Încercați alta.
Часть, видимое или вся страница|Частина, видиме або вся сторінка|A part, what is seen or the whole page|Ein Teil, das Sichtbare oder die ganze Seite|Una parte, lo visible o toda la página|Une partie, le visible ou toute la page|Część, widok lub cała strona|O parte, ce se vede sau toată pagina
Нажмите новое сочетание. Esc отменяет.|Натисніть нове сполучення. Esc скасовує.|Press the new shortcut. Esc cancels.|Drücken Sie die neue Tastenkombination. Esc bricht ab.|Pulsa el nuevo atajo. Esc cancela.|Appuyez sur le nouveau raccourci. Échap annule.|Naciśnij nowy skrót. Esc anuluje.|Apăsați noua combinație. Esc anulează.
Этим печатают текст. Добавьте Ctrl или Alt.|Цим друкують текст. Додайте Ctrl або Alt.|This types text. Add Ctrl or Alt.|Damit wird Text getippt. Nehmen Sie Strg oder Alt dazu.|Esto escribe texto. Añade Ctrl o Alt.|Cela sert à écrire. Ajoutez Ctrl ou Alt.|Tym pisze się tekst. Dodaj Ctrl lub Alt.|Cu aceasta se scrie text. Adăugați Ctrl sau Alt.
{name} уже занято. Попробуйте другое.|{name} уже зайнято. Спробуйте інше.|{name} is already taken. Try another one.|{name} ist schon vergeben. Versuchen Sie eine andere.|{name} ya está en uso. Prueba con otro.|{name} est déjà pris. Essayez-en un autre.|{name} jest już zajęte. Spróbuj innego.|{name} este deja folosită. Încercați alta.
Папка для файлов|Папка для файлів|Folder for files|Ordner für Dateien|Carpeta para archivos|Dossier des fichiers|Folder na pliki|Dosar pentru fișiere
Выбрать папку|Вибрати папку|Choose folder|Ordner wählen|Elegir carpeta|Choisir un dossier|Wybierz folder|Alege dosarul
Обычная|Звичайна|Default|Standard|Predeterminada|Par défaut|Domyślny|Implicit
Иначе всё попадает в папку, выбранную выше|Інакше все потрапляє до папки, вибраної вище|Otherwise they go to the folder chosen above|Sonst landet alles im oben gewählten Ordner|Si no, van a la carpeta elegida arriba|Sinon, tout va dans le dossier choisi ci-dessus|W przeciwnym razie trafiają do folderu wybranego powyżej|Altfel ajung în dosarul ales mai sus
В эту папку нельзя сохранять. Выберите другую.|До цієї папки не можна зберігати. Виберіть іншу.|Files cannot be saved to this folder. Please choose another one.|In diesem Ordner kann nicht gespeichert werden. Bitte einen anderen wählen.|No se puede guardar en esta carpeta. Elija otra.|Impossible d’enregistrer dans ce dossier. Choisissez-en un autre.|W tym folderze nie można zapisywać. Wybierz inny.|Fișierele nu pot fi salvate în acest dosar. Alegeți altul.
Отметки вкладок|Позначки вкладок|Tab markers|Tab-Markierungen|Marcas de las pestañas|Repères des onglets|Oznaczenia kart|Semnele filelor
Значки сайтов|Значки сайтів|Site icons|Website-Symbole|Iconos de sitios|Icônes des sites|Ikony stron|Pictogramele site-urilor
Точки|Крапки|Dots|Punkte|Puntos|Points|Kropki|Puncte
Узкая полоска вкладок|Вузька смужка вкладок|Narrow tab strip|Schmale Tab-Leiste|Tira estrecha de pestañas|Barre d’onglets étroite|Wąski pasek kart|Bandă îngustă de file
Ширину можно менять и мышью: потяните край панели|Ширину можна змінювати й мишею: потягніть край панелі|You can also drag the edge of the panel to change its width|Die Breite lässt sich auch durch Ziehen am Rand ändern|También puede arrastrar el borde del panel para cambiar el ancho|Vous pouvez aussi faire glisser le bord du panneau|Szerokość można też zmienić, przeciągając krawędź panelu|Lățimea panoului se poate schimba și trăgând de margine
Потяните, чтобы изменить ширину. Двойной щелчок свернёт или развернёт вкладки (Ctrl + F10).|Потягніть, щоб змінити ширину. Подвійне клацання згорне або розгорне вкладки (Ctrl + F10).|Drag to change the width. Double-click to fold or unfold the tabs (Ctrl + F10).|Ziehen ändert die Breite. Doppelklick klappt die Tabs ein oder aus (Strg + F10).|Arrastre para cambiar el ancho. Doble clic para plegar o desplegar las pestañas (Ctrl + F10).|Faites glisser pour changer la largeur. Double-cliquez pour replier ou déplier les onglets (Ctrl + F10).|Przeciągnij, aby zmienić szerokość. Dwukrotne kliknięcie zwija lub rozwija karty (Ctrl + F10).|Trageți pentru a schimba lățimea. Dublu clic restrânge sau extinde filele (Ctrl + F10).
Оставить развёрнутыми (Ctrl + F10)|Залишити розгорнутими (Ctrl + F10)|Keep unfolded (Ctrl + F10)|Ausgeklappt lassen (Strg + F10)|Mantener desplegadas (Ctrl + F10)|Garder dépliés (Ctrl + F10)|Pozostaw rozwinięte (Ctrl + F10)|Păstrează extins (Ctrl + F10)
Свернуть вкладки|Згорнути вкладки|Fold the tabs|Tabs einklappen|Plegar las pestañas|Replier les onglets|Zwiń karty|Restrânge filele
Развернуть вкладки|Розгорнути вкладки|Unfold the tabs|Tabs ausklappen|Desplegar las pestañas|Déplier les onglets|Rozwiń karty|Extinde filele
Свернуть или развернуть вкладки сбоку|Згорнути або розгорнути вкладки збоку|Fold or unfold the side tabs|Seitliche Tabs ein- oder ausklappen|Plegar o desplegar las pestañas laterales|Replier ou déplier les onglets latéraux|Zwiń lub rozwiń karty z boku|Restrânge sau extinde filele laterale
Что открыть рядом?|Що відкрити поруч?|What to open beside it?|Was soll daneben öffnen?|¿Qué abrir al lado?|Qu’ouvrir à côté ?|Co otworzyć obok?|Ce deschidem alături?
Отменить|Скасувати|Cancel|Abbrechen|Cancelar|Annuler|Anuluj|Anulează
Отменить (Esc)|Скасувати (Esc)|Cancel (Esc)|Abbrechen (Esc)|Cancelar (Esc)|Annuler (Échap)|Anuluj (Esc)|Anulează (Esc)
Вкладки|Вкладки|Tabs|Tabs|Pestañas|Onglets|Karty|File
Поменять экраны местами|Поміняти екрани місцями|Swap the screens|Bildschirme tauschen|Intercambiar las pantallas|Échanger les écrans|Zamień ekrany miejscami|Schimbă ecranele între ele
Вид|Вигляд|Look|Aussehen|Aspecto|Apparence|Wygląd|Aspect
Поиск и защита|Пошук і захист|Search and protection|Suche und Schutz|Búsqueda y protección|Recherche et protection|Szukanie i ochrona|Căutare și protecție
Островок|Острівець|Island|Insel|Isla|Îlot|Wysepka|Insulă
Файлы|Файли|Files|Dateien|Archivos|Fichiers|Pliki|Fișiere
Настройки вкладок|Налаштування вкладок|Tab settings|Tab-Einstellungen|Ajustes de pestañas|Réglages des onglets|Ustawienia kart|Setările filei
Найти настройку|Знайти налаштування|Find a setting|Einstellung suchen|Buscar un ajuste|Chercher un réglage|Znajdź ustawienie|Caută o setare
Ничего не нашлось. Попробуйте другое слово.|Нічого не знайшлося. Спробуйте інше слово.|Nothing found. Try another word.|Nichts gefunden. Versuchen Sie ein anderes Wort.|No se encontró nada. Prueba con otra palabra.|Rien trouvé. Essayez un autre mot.|Nic nie znaleziono. Spróbuj innego słowa.|Nu s-a găsit nimic. Încercați alt cuvânt.
Окно Velm. Нажмите на то, что хотите настроить|Вікно Velm. Натисніть на те, що хочете налаштувати|The Velm window. Press what you want to set up|Das Velm-Fenster. Klicken Sie auf das, was Sie einstellen möchten|La ventana de Velm. Pulsa lo que quieras ajustar|La fenêtre de Velm. Cliquez sur ce que vous voulez régler|Okno Velm. Kliknij to, co chcesz ustawić|Fereastra Velm. Apăsați pe ce doriți să configurați
Готовые наборы|Готові набори|Ready sets|Fertige Sets|Conjuntos listos|Ensembles prêts|Gotowe zestawy|Seturi gata făcute
Меняют сразу несколько настроек. Тема и цвета остаются вашими|Змінюють одразу кілька налаштувань. Тема й кольори лишаються вашими|They change several settings at once. The theme and colours stay yours|Ändern mehrere Einstellungen auf einmal. Design und Farben bleiben Ihre|Cambian varios ajustes a la vez. El tema y los colores no se tocan|Changent plusieurs réglages à la fois. Le thème et les couleurs restent les vôtres|Zmieniają kilka ustawień naraz. Motyw i kolory zostają twoje|Schimbă mai multe setări deodată. Tema și culorile rămân ale dvs.
Спокойный|Спокійний|Calm|Ruhig|Tranquilo|Calme|Spokojny|Calm
Ничего не отвлекает|Нічого не відволікає|Nothing distracts|Nichts lenkt ab|Nada distrae|Rien ne distrait|Nic nie rozprasza|Nimic nu distrage
Минимум|Мінімум|Minimal|Minimal|Mínimo|Minimum|Minimum|Minimal
Без панелей и лишних кнопок|Без панелей і зайвих кнопок|No panels, no extra buttons|Ohne Leisten und Extra-Tasten|Sin paneles ni botones de más|Sans panneaux ni boutons en trop|Bez paneli i zbędnych przycisków|Fără panouri și butoane în plus
Для слабого ПК|Для слабкого ПК|For a slow PC|Für langsame PCs|Para un PC lento|Pour un PC lent|Dla słabego PC|Pentru un PC lent
Без анимаций и Ростка|Без анімацій і Ростка|No animations, no Rostok|Ohne Animationen und Rostok|Sin animaciones ni Rostok|Sans animations ni Rostok|Bez animacji i Rostoka|Fără animații, fără Rostok
Всё включено|Усе ввімкнено|Everything on|Alles an|Todo activado|Tout activé|Wszystko włączone|Totul pornit
Все кнопки и помощники|Усі кнопки й помічники|All buttons and helpers|Alle Tasten und Helfer|Todos los botones y ayudas|Tous les boutons et aides|Wszystkie przyciski i pomocnicy|Toate butoanele și ajutoarele
Очистить список|Очистити список|Clear the list|Liste leeren|Vaciar la lista|Vider la liste|Wyczyść listę|Golește lista
Эквалайзер|Еквалайзер|Equalizer|Equalizer|Ecualizador|Égaliseur|Korektor|Egalizator
Сбросить|Скинути|Reset|Zurücksetzen|Restablecer|Réinitialiser|Resetuj|Resetează
Звук этого сайта закрыт для эквалайзера|Звук цього сайту закритий для еквалайзера|This site does not let the equalizer change its sound|Diese Website lässt den Equalizer nicht an ihren Ton|Este sitio no permite que el ecualizador cambie su sonido|Ce site ne laisse pas l’égaliseur modifier son son|Ta strona nie pozwala korektorowi zmieniać dźwięku|Acest site nu permite egalizatorului să-i schimbe sunetul
Гц|Гц|Hz|Hz|Hz|Hz|Hz|Hz
кГц|кГц|kHz|kHz|kHz|kHz|kHz|kHz
Вернуть как было|Повернути як було|Put it back|Zurücksetzen wie vorher|Dejar como estaba|Remettre comme avant|Przywróć jak było|Pune la loc cum era
Добавить пароль|Додати пароль|Add a password|Passwort hinzufügen|Añadir contraseña|Ajouter un mot de passe|Dodaj hasło|Adaugă o parolă
Найти сайт или логин|Знайти сайт або логін|Find a site or login|Website oder Login suchen|Buscar sitio o usuario|Chercher un site ou un identifiant|Znajdź stronę lub login|Caută un site sau un utilizator
Паролей пока нет. Velm предложит сохранить пароль, когда вы войдёте на сайт.|Паролів поки немає. Velm запропонує зберегти пароль, коли ви увійдете на сайт.|No passwords yet. Velm offers to save one when you sign in to a site.|Noch keine Passwörter. Velm bietet das Speichern an, wenn Sie sich auf einer Website anmelden.|Aún no hay contraseñas. Velm te ofrecerá guardarla cuando entres en un sitio.|Aucun mot de passe. Velm proposera d’en enregistrer un quand vous vous connecterez à un site.|Nie ma jeszcze haseł. Velm zaproponuje zapisanie hasła, gdy zalogujesz się na stronie.|Încă nu există parole. Velm propune salvarea parolei când vă conectați pe un site.
Найти, скопировать, придумать надёжный|Знайти, скопіювати, придумати надійний|Find, copy, make a strong one|Suchen, kopieren, ein sicheres erstellen|Buscar, copiar, crear una segura|Chercher, copier, en créer un solide|Znajdź, skopiuj, utwórz silne|Caută, copiază, creează una puternică
Без логина|Без логіна|No login|Ohne Login|Sin usuario|Sans identifiant|Bez loginu|Fără utilizator
Логин|Логін|Login|Login|Usuario|Identifiant|Login|Utilizator
Пароль|Пароль|Password|Passwort|Contraseña|Mot de passe|Hasło|Parolă
Сайт|Сайт|Site|Website|Sitio|Site|Strona|Site
Скопировать пароль|Скопіювати пароль|Copy password|Passwort kopieren|Copiar contraseña|Copier le mot de passe|Kopiuj hasło|Copiază parola
Скопировать логин|Скопіювати логін|Copy login|Login kopieren|Copiar usuario|Copier l’identifiant|Kopiuj login|Copiază utilizatorul
Показать пароль|Показати пароль|Show password|Passwort anzeigen|Mostrar contraseña|Afficher le mot de passe|Pokaż hasło|Arată parola
Удалить этот пароль?|Видалити цей пароль?|Delete this password?|Dieses Passwort löschen?|¿Borrar esta contraseña?|Supprimer ce mot de passe ?|Usunąć to hasło?|Ștergeți această parolă?
Открыть сайт|Відкрити сайт|Open site|Website öffnen|Abrir sitio|Ouvrir le site|Otwórz stronę|Deschide site-ul
Приложения|Застосунки|Apps|Apps|Aplicaciones|Applications|Aplikacje|Aplicații
Мои|Мої|Mine|Meine|Mías|Les miennes|Moje|Ale mele
Все|Усі|All|Alle|Todas|Toutes|Wszystkie|Toate
Меньше|Менше|Less|Weniger|Menos|Moins|Mniej|Mai puțin
Добавить|Додати|Add|Hinzufügen|Añadir|Ajouter|Dodaj|Adaugă
Адрес сайта|Адреса сайту|Site address|Adresse der Seite|Dirección del sitio|Adresse du site|Adres strony|Adresa site-ului
В «Приложениях»: Почта, Диск и другие|У «Застосунках»: Пошта, Диск та інші|In Apps: Mail, Drive and others|In „Apps“: Mail, Drive und andere|En «Aplicaciones»: Correo, Drive y otros|Dans « Applications » : Mail, Drive et d’autres|W „Aplikacjach”: Poczta, Dysk i inne|În „Aplicații”: Gmail, Drive și altele
В «Приложениях»: ChatGPT, Claude и другие|У «Застосунках»: ChatGPT, Claude та інші|In Apps: ChatGPT, Claude and others|In „Apps“: ChatGPT, Claude und andere|En «Aplicaciones»: ChatGPT, Claude y otros|Dans « Applications » : ChatGPT, Claude et d’autres|W „Aplikacjach”: ChatGPT, Claude i inne|În „Aplicații”: ChatGPT, Claude și alții
Потяните точку|Потягніть точку|Drag a point|Punkt ziehen|Arrastra un punto|Tirez un point|Przeciągnij punkt|Trageți de un punct
Низкие|Низькі|Bass|Tiefen|Graves|Graves|Niskie|Joase
Середина|Середина|Mids|Mitten|Medios|Médiums|Średnie|Medii
Высокие|Високі|Treble|Höhen|Agudos|Aigus|Wysokie|Înalte
дБ|дБ|dB|dB|dB|dB|dB|dB
Найти вкладку|Знайти вкладку|Find a tab|Tab suchen|Buscar pestaña|Trouver un onglet|Znajdź kartę|Caută o filă
Скачивается|Завантажується|Downloading|Wird geladen|Descargando|En cours|Pobieranie|Se descarcă
Открыть папку загрузок|Відкрити папку завантажень|Open downloads folder|Download-Ordner öffnen|Abrir la carpeta de descargas|Ouvrir le dossier|Otwórz folder pobranych|Deschide dosarul cu descărcări
Изменить|Змінити|Edit|Ändern|Editar|Modifier|Zmień|Modifică
Сохранить|Зберегти|Save|Speichern|Guardar|Enregistrer|Zapisz|Salvează
Новый пароль|Новий пароль|New password|Neues Passwort|Nueva contraseña|Nouveau mot de passe|Nowe hasło|Parolă nouă
Изменить пароль|Змінити пароль|Edit password|Passwort ändern|Editar contraseña|Modifier le mot de passe|Zmień hasło|Modifică parola
Придумать надёжный|Придумати надійний|Make a strong one|Sicheres erstellen|Crear una segura|En créer un solide|Utwórz silne|Creează una puternică
Оставьте пустым, если пароль прежний|Залиште порожнім, якщо пароль той самий|Leave empty to keep the password|Leer lassen, um es zu behalten|Déjalo vacío para no cambiarla|Laisser vide pour le garder|Zostaw puste, aby nie zmieniać|Lăsați gol pentru a păstra parola
Впишите адрес сайта, например example.com|Впишіть адресу сайту, наприклад example.com|Enter the site address, for example example.com|Geben Sie die Adresse ein, zum Beispiel example.com|Escribe la dirección, por ejemplo example.com|Saisissez l’adresse, par exemple example.com|Wpisz adres strony, na przykład example.com|Introduceți adresa site-ului, de exemplu example.com
Впишите пароль|Впишіть пароль|Enter a password|Geben Sie ein Passwort ein|Escribe una contraseña|Saisissez un mot de passe|Wpisz hasło|Introduceți parola
Для этого сайта такой логин уже есть|Для цього сайту такий логін вже є|This site already has that login|Diesen Login gibt es für die Website schon|Ese usuario ya existe para este sitio|Cet identifiant existe déjà pour ce site|Ten login już istnieje dla tej strony|Acest site are deja un astfel de utilizator
Velm покажет сохранённый пароль|Velm покаже збережений пароль|Velm will show a saved password|Velm zeigt ein gespeichertes Passwort|Velm mostrará una contraseña guardada|Velm va afficher un mot de passe enregistré|Velm pokaże zapisane hasło|Velm va arăta parola salvată
Velm скопирует сохранённый пароль|Velm скопіює збережений пароль|Velm will copy a saved password|Velm kopiert ein gespeichertes Passwort|Velm copiará una contraseña guardada|Velm va copier un mot de passe enregistré|Velm skopiuje zapisane hasło|Velm va copia parola salvată
Потом|Потім|Later|Später|Luego|Plus tard|Później|Mai târziu
Отложить на потом|Відкласти на потім|Save for later|Für später aufheben|Guardar para luego|Garder pour plus tard|Odłóż na później|Păstrează pentru mai târziu
Отложено на потом|Відкладено на потім|Saved for later|Für später aufgehoben|Guardado para luego|Gardé pour plus tard|Odłożono na później|Păstrat pentru mai târziu
Вернуть|Повернути|Bring back|Zurückholen|Recuperar|Rétablir|Przywróć|Adu înapoi
Убрать с полки|Прибрати з полиці|Remove from the shelf|Aus der Ablage entfernen|Quitar de la lista|Retirer de la liste|Usuń z półki|Elimină de pe raft
Найти на полке|Знайти на полиці|Search saved for later|In „Später“ suchen|Buscar en Luego|Chercher dans Plus tard|Szukaj na półce|Caută printre cele păstrate
Здесь будут сайты, которые вы отложите на потом.|Тут будуть сайти, які ви відкладете на потім.|Sites you save for later will be here.|Hier stehen Websites, die Sie für später aufheben.|Aquí estarán los sitios que guardes para luego.|Les sites gardés pour plus tard seront ici.|Tu będą strony odłożone na później.|Aici vor fi site-urile păstrate pentru mai târziu.
только что|щойно|just now|gerade eben|ahora mismo|à l’instant|przed chwilą|chiar acum
Ещё {n}|Ще {n}|{n} more|{n} weitere|{n} más|{n} de plus|Jeszcze {n}|încă {n}
Группа|Група|Group|Gruppe|Grupo|Groupe|Grupa|Grup
Название группы|Назва групи|Group name|Name der Gruppe|Nombre del grupo|Nom du groupe|Nazwa grupy|Numele grupului
Новая группа|Нова група|New group|Neue Gruppe|Nuevo grupo|Nouveau groupe|Nowa grupa|Grup nou
В группу «{name}»|До групи «{name}»|Move to “{name}”|In „{name}“ verschieben|Mover a «{name}»|Mettre dans « {name} »|Do grupy „{name}”|Mută în „{name}”
Убрать из группы|Прибрати з групи|Remove from group|Aus Gruppe entfernen|Quitar del grupo|Retirer du groupe|Usuń z grupy|Scoate din grup
Переименовать|Перейменувати|Rename|Umbenennen|Cambiar nombre|Renommer|Zmień nazwę|Redenumește
Сменить цвет|Змінити колір|Change colour|Farbe ändern|Cambiar color|Changer la couleur|Zmień kolor|Schimbă culoarea
Свернуть группу|Згорнути групу|Collapse group|Gruppe einklappen|Contraer grupo|Réduire le groupe|Zwiń grupę|Restrânge grupul
Развернуть группу|Розгорнути групу|Expand group|Gruppe ausklappen|Expandir grupo|Développer le groupe|Rozwiń grupę|Extinde grupul
Разгруппировать|Розгрупувати|Ungroup|Gruppierung aufheben|Desagrupar|Dissocier|Rozgrupuj|Desfă grupul
Закрыть группу|Закрити групу|Close group|Gruppe schließen|Cerrar grupo|Fermer le groupe|Zamknij grupę|Închide grupul
Вкладок: {n}|Вкладок: {n}|Tabs: {n}|Tabs: {n}|Pestañas: {n}|Onglets : {n}|Karty: {n}|File: {n}
Где вкладки|Де вкладки|Where the tabs are|Wo die Tabs sind|Dónde están las pestañas|Où sont les onglets|Gdzie są karty|Unde sunt filele
Разрешения сайтов, прокси, сертификаты|Дозволи сайтів, проксі, сертифікати|Site permissions, proxy, certificates|Website-Berechtigungen, Proxy, Zertifikate|Permisos de sitios, proxy, certificados|Autorisations des sites, proxy, certificats|Uprawnienia stron, proxy, certyfikaty|Permisiunile site-urilor, proxy, certificate
профиль {n}|профіль {n}|profile {n}|Profil {n}|perfil {n}|profil {n}|profil {n}|profilul {n}
открывали сегодня|відкривали сьогодні|opened today|heute geöffnet|abierto hoy|ouvert aujourd’hui|otwierany dzisiaj|deschis astăzi
открывали вчера|відкривали вчора|opened yesterday|gestern geöffnet|abierto ayer|ouvert hier|otwierany wczoraj|deschis ieri
открывали {day}|відкривали {day}|opened {day}|geöffnet: {day}|abierto: {day}|ouvert : {day}|otwierany: {day}|deschis {day}
Расширения добавляют в Velm новые кнопки и умения. Пока здесь пусто.|Розширення додають у Velm нові кнопки та вміння. Поки тут порожньо.|Extensions add new buttons and abilities to Velm. There are none yet.|Erweiterungen geben Velm neue Knöpfe und Fähigkeiten. Noch gibt es keine.|Las extensiones añaden botones y funciones a Velm. Aún no hay ninguna.|Les extensions ajoutent des boutons et des fonctions à Velm. Il n’y en a pas encore.|Rozszerzenia dodają do Velm nowe przyciski i funkcje. Na razie nie ma żadnych.|Extensiile adaugă în Velm butoane și funcții noi. Deocamdată nu există niciuna.
Общие|Загальні|General|Allgemein|General|Général|Ogólne|Generale
Любую можно заменить своей|Будь-яку можна замінити своєю|Any of them can be changed|Jede lässt sich ändern|Puedes cambiar cualquiera|Chacun peut être modifié|Każdy można zmienić|Oricare poate fi înlocuită
Размер Velm|Розмір Velm|Size of Velm|Größe von Velm|Tamaño de Velm|Taille de Velm|Rozmiar Velm|Dimensiunea Velm
Вкладки, меню и карточки. Сайты остаются прежними|Вкладки, меню та картки. Сайти залишаються як були|Tabs, menus and cards. Sites stay as they are|Tabs, Menüs und Karten. Websites bleiben unverändert|Pestañas, menús y tarjetas. Los sitios no cambian|Onglets, menus et cartes. Les sites ne changent pas|Karty, menu i panele. Strony zostają bez zmian|File, meniuri și carduri. Site-urile rămân neschimbate
Обычный|Звичайний|Usual|Normal|Normal|Normale|Zwykły|Obișnuită
Крупный|Великий|Large|Groß|Grande|Grande|Duży|Mare
По времени|За часом|By time|Nach Uhrzeit|Por hora|Selon l’heure|Według godziny|După oră
Тёмная тема по часам|Темна тема за годинами|Dark theme by the clock|Dunkles Design nach Uhrzeit|Tema oscuro por horas|Thème sombre selon l’heure|Ciemny motyw według godzin|Temă întunecată după ceas
с|з|from|von|de|de|od|de la
до|до|to|bis|a|à|do|până la
Начало|Початок|Start|Beginn|Inicio|Début|Początek|Început
Конец|Кінець|End|Ende|Fin|Fin|Koniec|Sfârșit
Раньше|Раніше|Earlier|Früher|Antes|Plus tôt|Wcześniej|Mai devreme
Позже|Пізніше|Later|Später|Después|Plus tard|Później|Mai târziu
Нажмите на строку, а затем новое сочетание клавиш.|Натисніть на рядок, а потім нове сполучення клавіш.|Press a line, then the new keys.|Klicken Sie auf eine Zeile und drücken Sie dann die neuen Tasten.|Pulsa una línea y luego las teclas nuevas.|Cliquez sur une ligne, puis appuyez sur les nouvelles touches.|Kliknij wiersz, a potem naciśnij nowy skrót.|Apăsați pe un rând, apoi noua combinație de taste.
Вернуть обычные клавиши|Повернути звичайні клавіші|Restore the usual keys|Übliche Tasten wiederherstellen|Restaurar las teclas habituales|Rétablir les touches habituelles|Przywróć zwykłe klawisze|Restabilește tastele obișnuite
Вернуть {name}|Повернути {name}|Back to {name}|Zurück zu {name}|Volver a {name}|Revenir à {name}|Wróć do {name}|Revino la {name}
Свой поиск|Свій пошук|Your own search|Eigene Suche|Búsqueda propia|Votre propre recherche|Własna wyszukiwarka|Căutare proprie
Короткое слово|Коротке слово|Short word|Kurzwort|Palabra corta|Mot court|Krótkie słowo|Cuvânt scurt
Адрес поиска, где вместо слов стоит %s|Адреса пошуку, де замість слів стоїть %s|Search address with %s in place of the words|Suchadresse mit %s anstelle der Wörter|Dirección de búsqueda con %s en lugar de las palabras|Adresse de recherche avec %s à la place des mots|Adres wyszukiwania z %s zamiast słów|Adresa căutării, cu %s în locul cuvintelor
Искать в {name}|Шукати в {name}|Search in {name}|Suchen in {name}|Buscar en {name}|Chercher dans {name}|Szukaj w {name}|Caută în {name}
Википедия|Вікіпедія|Wikipedia|Wikipedia|Wikipedia|Wikipédia|Wikipedia|Wikipedia
Википедии|Вікіпедії|Wikipedia|Wikipedia|Wikipedia|Wikipédia|Wikipedii|Wikipedia
Сразу на сайте|Одразу на сайті|Right on the site|Direkt auf der Website|Directo en el sitio|Directement sur le site|Od razu na stronie|Direct pe site
Ответ|Відповідь|Answer|Antwort|Respuesta|Réponse|Odpowiedź|Răspuns
Недавно закрытые|Нещодавно закриті|Recently closed|Kürzlich geschlossen|Cerradas hace poco|Fermés récemment|Ostatnio zamknięte|Închise recent
Название|Назва|Name|Name|Nombre|Nom|Nazwa|Nume
Похожие запросы|Схожі запити|Similar searches|Ähnliche Suchen|Búsquedas similares|Recherches similaires|Podobne wyszukiwania|Căutări similare
Новая папка|Нова папка|New folder|Neuer Ordner|Nueva carpeta|Nouveau dossier|Nowy folder|Dosar nou
Что очистить|Що очистити|What to clear|Was löschen|Qué borrar|Que faut-il effacer|Co wyczyścić|Ce se șterge
Очистить|Очистити|Clear|Löschen|Borrar|Effacer|Wyczyść|Șterge
Час|Година|Hour|Stunde|Hora|Heure|Godzina|O oră
День|День|Day|Tag|Día|Jour|Dzień|O zi
Всё время|Весь час|All time|Gesamte Zeit|Todo|Tout|Cały czas|Tot timpul
Страницы, на которых вы были, и закрытые вкладки|Сторінки, на яких ви були, і закриті вкладки|Pages you visited and closed tabs|Besuchte Seiten und geschlossene Tabs|Páginas visitadas y pestañas cerradas|Pages visitées et onglets fermés|Odwiedzone strony i zamknięte karty|Paginile vizitate și filele închise
На сайтах придётся войти заново|На сайтах доведеться увійти знову|You will need to sign in to sites again|Auf Websites ist eine neue Anmeldung nötig|Habrá que volver a iniciar sesión en los sitios|Il faudra se reconnecter aux sites|Na stronach trzeba będzie zalogować się ponownie|Va trebui să vă conectați din nou pe site-uri
Сохранённые картинки|Збережені картинки|Saved pictures|Gespeicherte Bilder|Imágenes guardadas|Images enregistrées|Zapisane obrazy|Imagini păstrate
Место освободится, но сайты сначала откроются медленнее|Місце звільниться, але сайти спершу відкриються повільніше|Frees up space, but sites open slower at first|Schafft Platz, Websites öffnen anfangs langsamer|Libera espacio, pero al principio los sitios abren más lento|Libère de la place, mais les sites s’ouvrent d’abord plus lentement|Zwolni miejsce, ale strony najpierw otworzą się wolniej|Eliberează spațiu, dar la început site-urile se deschid mai greu
Убрать папку, закладки останутся|Прибрати папку, закладки залишаться|Remove the folder, keep its bookmarks|Ordner entfernen, Lesezeichen behalten|Quitar la carpeta y conservar los marcadores|Retirer le dossier, garder les favoris|Usuń folder, zakładki zostaną|Elimină dosarul, marcajele rămân
Страниц: {n}|Сторінок: {n}|Pages: {n}|Seiten: {n}|Páginas: {n}|Pages : {n}|Strony: {n}|Pagini: {n}
Удалить эти страницы из истории|Видалити ці сторінки з історії|Remove these pages from history|Diese Seiten aus dem Verlauf löschen|Borrar estas páginas del historial|Retirer ces pages de l’historique|Usuń te strony z historii|Elimină aceste pagini din istoric
Velm добавит пароли в копию|Velm додасть паролі до копії|Velm will add your passwords to the copy|Velm nimmt die Passwörter in die Kopie auf|Velm añadirá las contraseñas a la copia|Velm ajoutera les mots de passe à la copie|Velm doda hasła do kopii|Velm va adăuga parolele în copie
Вернуть из копии|Повернути з копії|Restore from a copy|Aus Kopie wiederherstellen|Restaurar desde una copia|Restaurer une copie|Przywróć z kopii|Restabilește din copie
Копия Velm|Копія Velm|Copy of Velm|Kopie von Velm|Copia de Velm|Copie de Velm|Kopia Velm|Copie Velm
Закладки, настройки и полка в одном файле|Закладки, налаштування й полиця в одному файлі|Bookmarks, settings and the shelf in one file|Lesezeichen, Einstellungen und Ablage in einer Datei|Marcadores, ajustes y estante en un archivo|Favoris, réglages et étagère dans un seul fichier|Zakładki, ustawienia i półka w jednym pliku|Marcaje, setări și raftul într-un singur fișier
Копия каждую неделю|Копія щотижня|A copy every week|Jede Woche eine Kopie|Una copia cada semana|Une copie chaque semaine|Kopia co tydzień|O copie în fiecare săptămână
Последняя: {day}|Остання: {day}|Last one: {day}|Letzte: {day}|Última: {day}|Dernière : {day}|Ostatnia: {day}|Ultima: {day}
Копий пока нет|Копій поки немає|No copies yet|Noch keine Kopien|Aún no hay copias|Pas encore de copie|Nie ma jeszcze kopii|Încă nu există copii
Задать пароль|Задати пароль|Set a password|Passwort festlegen|Poner contraseña|Définir un mot de passe|Ustaw hasło|Setează o parolă
Пароли в копии|Паролі в копії|Passwords in the copy|Passwörter in der Kopie|Contraseñas en la copia|Mots de passe dans la copie|Hasła w kopii|Parole în copie
Есть. Открыть их можно только вашим паролем|Є. Відкрити їх можна лише вашим паролем|Included. Only your password opens them|Enthalten. Nur Ihr Passwort öffnet sie|Incluidas. Solo se abren con tu contraseña|Inclus. Seul votre mot de passe les ouvre|Są. Otworzy je tylko Twoje hasło|Incluse. Se deschid doar cu parola dvs.
Нет. Чтобы добавить, задайте для них пароль|Немає. Щоб додати, задайте для них пароль|Not included. To add them, set a password|Nicht enthalten. Zum Hinzufügen ein Passwort festlegen|No incluidas. Para añadirlas, pon una contraseña|Non inclus. Pour les ajouter, définissez un mot de passe|Nie ma. Aby je dodać, ustaw hasło|Neincluse. Pentru a le adăuga, setați o parolă
Пароль для копии, от 8 знаков|Пароль для копії, від 8 знаків|Password for the copy, at least 8 characters|Passwort für die Kopie, mindestens 8 Zeichen|Contraseña de la copia, mínimo 8 caracteres|Mot de passe de la copie, 8 caractères minimum|Hasło kopii, co najmniej 8 znaków|Parola copiei, minimum 8 caractere
Сделать сейчас|Зробити зараз|Make one now|Jetzt erstellen|Crear ahora|Créer maintenant|Zrób teraz|Creează acum
Открыть папку|Відкрити папку|Open folder|Ordner öffnen|Abrir carpeta|Ouvrir le dossier|Otwórz folder|Deschide dosarul
Закладки, настройки и полка «Потом» в одном файле. Он лежит в папке «Документы», в Velm. Хранятся три последние копии.|Закладки, налаштування й полиця «Потім» в одному файлі. Він лежить у папці «Документи», у Velm. Зберігаються три останні копії.|Bookmarks, settings and the Later shelf in one file. It is kept in Documents, in Velm. The last three copies are kept.|Lesezeichen, Einstellungen und die Ablage „Später“ in einer Datei. Sie liegt unter „Dokumente“ in Velm. Die letzten drei Kopien bleiben.|Marcadores, ajustes y el estante «Luego» en un archivo. Está en Documentos, en Velm. Se guardan las tres últimas copias.|Favoris, réglages et étagère « Plus tard » dans un seul fichier. Il se trouve dans Documents, dans Velm. Les trois dernières copies sont gardées.|Zakładki, ustawienia i półka „Później” w jednym pliku. Leży w Dokumentach, w folderze Velm. Zachowywane są trzy ostatnie kopie.|Marcajele, setările și raftul „Mai târziu” într-un singur fișier. Se află în Documente, în Velm. Se păstrează ultimele trei copii.
Забытый пароль копии вернуть нельзя.|Забутий пароль копії повернути не можна.|A forgotten password of the copy cannot be recovered.|Ein vergessenes Passwort der Kopie lässt sich nicht wiederherstellen.|Si olvidas la contraseña de la copia, no se puede recuperar.|Un mot de passe de copie oublié est irrécupérable.|Zapomnianego hasła kopii nie da się odzyskać.|O parolă uitată a copiei nu poate fi recuperată.
Копия готова|Копія готова|The copy is ready|Kopie ist fertig|La copia está lista|La copie est prête|Kopia gotowa|Copia este gata
Не получилось сохранить копию|Не вдалося зберегти копію|The copy could not be saved|Kopie konnte nicht gespeichert werden|No se pudo guardar la copia|Impossible d’enregistrer la copie|Nie udało się zapisać kopii|Copia nu a putut fi salvată
Пароль от этой копии|Пароль від цієї копії|Password of this copy|Passwort dieser Kopie|Contraseña de esta copia|Mot de passe de cette copie|Hasło tej kopii|Parola acestei copii
Без паролей|Без паролів|Without passwords|Ohne Passwörter|Sin contraseñas|Sans mots de passe|Bez haseł|Fără parole
Это не копия Velm|Це не копія Velm|This is not a copy of Velm|Das ist keine Kopie von Velm|No es una copia de Velm|Ce n’est pas une copie de Velm|To nie jest kopia Velm|Aceasta nu este o copie Velm
Вернулось: {what}|Повернулося: {what}|Restored: {what}|Wiederhergestellt: {what}|Restaurado: {what}|Restauré : {what}|Przywrócono: {what}|Restabilit: {what}
Повтор|Повтор|Reused|Mehrfach|Repetida|Répété|Powtórka|Repetată
Слабый|Слабкий|Weak|Schwach|Débil|Faible|Słabe|Slabă
Такой же пароль на других сайтах: {n}. Если один узнают, откроются все.|Такий самий пароль на інших сайтах: {n}. Якщо один дізнаються, відкриються всі.|Other sites with this password: {n}. If one leaks, all of them open.|Andere Websites mit diesem Passwort: {n}. Wird eines bekannt, sind alle offen.|Otros sitios con esta contraseña: {n}. Si se filtra una, se abren todos.|Autres sites avec ce mot de passe : {n}. Si l’un fuite, tous s’ouvrent.|Inne strony z tym hasłem: {n}. Jeśli jedno wycieknie, otworzą się wszystkie.|Alte site-uri cu această parolă: {n}. Dacă una se află, se deschid toate.
Пароль слишком короткий или простой, его легко подобрать.|Пароль надто короткий або простий, його легко підібрати.|The password is too short or simple and easy to guess.|Das Passwort ist zu kurz oder einfach und leicht zu erraten.|La contraseña es demasiado corta o simple y fácil de adivinar.|Le mot de passe est trop court ou trop simple, facile à deviner.|Hasło jest zbyt krótkie lub proste i łatwo je odgadnąć.|Parola este prea scurtă sau simplă și ușor de ghicit.
На этой странице убрано: {n}|На цій сторінці прибрано: {n}|Removed on this page: {n}|Auf dieser Seite entfernt: {n}|Quitado en esta página: {n}|Retirés sur cette page : {n}|Usunięto na tej stronie: {n}|Eliminate pe această pagină: {n}
Сайт {name} без защиты|Сайт {name} без захисту|{name} is not protected|{name} ist nicht geschützt|{name} no está protegido|{name} n’est pas protégé|Strona {name} nie jest chroniona|{name} nu este protejat
Всё, что вы на нём прочитаете и введёте, могут увидеть другие. Не вводите там пароли и номера карт.|Усе, що ви на ньому прочитаєте й введете, можуть побачити інші. Не вводьте там паролі й номери карток.|Others may see what you read and type there. Do not enter passwords or card numbers.|Andere können sehen, was Sie dort lesen und eingeben. Geben Sie keine Passwörter oder Kartennummern ein.|Otros pueden ver lo que lees y escribes allí. No introduzcas contraseñas ni números de tarjeta.|D’autres peuvent voir ce que vous y lisez et saisissez. N’y entrez ni mots de passe ni numéros de carte.|Inni mogą zobaczyć, co tam czytasz i wpisujesz. Nie podawaj haseł ani numerów kart.|Alții pot vedea ce citiți și scrieți acolo. Nu introduceți parole sau numere de card.
Всё равно открыть|Усе одно відкрити|Open anyway|Trotzdem öffnen|Abrir de todos modos|Ouvrir quand même|Otwórz mimo to|Deschide oricum
Нажмите на то, что убрать. Esc — отмена|Натисніть на те, що прибрати. Esc — скасувати|Click what to remove. Esc cancels|Klicken Sie an, was weg soll. Esc bricht ab|Pulsa lo que quieras quitar. Esc cancela|Cliquez sur ce qu’il faut retirer. Échap annule|Kliknij to, co usunąć. Esc anuluje|Apăsați pe ce trebuie eliminat. Esc anulează
Убрано с этого сайта|Прибрано з цього сайту|Removed from this site|Von dieser Website entfernt|Quitado de este sitio|Retiré de ce site|Usunięto z tej strony|Eliminat de pe acest site
Сайт хочет присылать уведомления|Сайт хоче надсилати сповіщення|The site wants to send notifications|Die Website möchte Mitteilungen senden|El sitio quiere enviar notificaciones|Le site veut envoyer des notifications|Strona chce wysyłać powiadomienia|Site-ul vrea să trimită notificări
Убрать окно с этой страницы|Прибрати вікно з цієї сторінки|Remove a window from this page|Fenster von dieser Seite entfernen|Quitar una ventana de esta página|Retirer une fenêtre de cette page|Usuń okno z tej strony|Elimină o fereastră de pe pagină
Вернуть убранное: {n}|Повернути прибране: {n}|Bring back what was removed: {n}|Entferntes zurückholen: {n}|Devolver lo quitado: {n}|Rétablir ce qui a été retiré : {n}|Przywróć usunięte: {n}|Adu înapoi ce a fost eliminat: {n}
Адреса|Адреси|Addresses|Adressen|Direcciones|Adresses|Adresy|Adrese
Карты|Картки|Cards|Karten|Tarjetas|Cartes|Karty|Carduri
Что Velm помнит|Що Velm пам’ятає|What Velm remembers|Was Velm sich merkt|Lo que Velm recuerda|Ce que Velm retient|Co Velm pamięta|Ce ține minte Velm
Пароли, адреса и карты|Паролі, адреси та картки|Passwords, addresses and cards|Passwörter, Adressen und Karten|Contraseñas, direcciones y tarjetas|Mots de passe, adresses et cartes|Hasła, adresy i karty|Parole, adrese și carduri
Найти, изменить, придумать надёжный пароль|Знайти, змінити, придумати надійний пароль|Find, change, make a strong password|Finden, ändern, sicheres Passwort erstellen|Buscar, cambiar, crear una contraseña segura|Trouver, modifier, créer un mot de passe sûr|Znajdź, zmień, utwórz silne hasło|Găsire, modificare, creare de parole sigure
Найти адрес|Знайти адресу|Find an address|Adresse suchen|Buscar una dirección|Trouver une adresse|Znajdź adres|Caută o adresă
Найти карту|Знайти картку|Find a card|Karte suchen|Buscar una tarjeta|Trouver une carte|Znajdź kartę|Caută un card
Добавить адрес|Додати адресу|Add an address|Adresse hinzufügen|Añadir dirección|Ajouter une adresse|Dodaj adres|Adaugă adresă
Добавить карту|Додати картку|Add a card|Karte hinzufügen|Añadir tarjeta|Ajouter une carte|Dodaj kartę|Adaugă card
Адресов пока нет. Velm предложит сохранить адрес, когда вы впишете его на сайте.|Адрес поки немає. Velm запропонує зберегти адресу, коли ви впишете її на сайті.|No addresses yet. Velm offers to save one when you type it on a site.|Noch keine Adressen. Velm bietet das Speichern an, wenn Sie eine auf einer Website eingeben.|Aún no hay direcciones. Velm ofrecerá guardar una cuando la escribas en un sitio.|Pas encore d’adresse. Velm proposera d’en enregistrer une quand vous la saisirez sur un site.|Nie ma jeszcze adresów. Velm zaproponuje zapisanie, gdy wpiszesz adres na stronie.|Încă nu există adrese. Velm vă va propune să salvați una când o scrieți pe un site.
Карт пока нет. Velm предложит сохранить карту, когда вы заплатите ею на сайте.|Карток поки немає. Velm запропонує зберегти картку, коли ви заплатите нею на сайті.|No cards yet. Velm offers to save one when you pay with it on a site.|Noch keine Karten. Velm bietet das Speichern an, wenn Sie auf einer Website damit bezahlen.|Aún no hay tarjetas. Velm ofrecerá guardar una cuando pagues con ella en un sitio.|Pas encore de carte. Velm proposera d’en enregistrer une quand vous paierez avec sur un site.|Nie ma jeszcze kart. Velm zaproponuje zapisanie, gdy zapłacisz kartą na stronie.|Încă nu există carduri. Velm vă va propune să salvați unul când plătiți cu el pe un site.
Срок вышел|Термін минув|Expired|Abgelaufen|Caducada|Expirée|Wygasła|Expirat
Скопировать номер|Скопіювати номер|Copy the number|Nummer kopieren|Copiar el número|Copier le numéro|Kopiuj numer|Copiază numărul
Показать номер|Показати номер|Show the number|Nummer anzeigen|Mostrar el número|Afficher le numéro|Pokaż numer|Arată numărul
Velm покажет номер карты|Velm покаже номер картки|Velm will show the card number|Velm zeigt die Kartennummer|Velm mostrará el número de la tarjeta|Velm affichera le numéro de la carte|Velm pokaże numer karty|Velm va arăta numărul cardului
Velm скопирует номер карты|Velm скопіює номер картки|Velm will copy the card number|Velm kopiert die Kartennummer|Velm copiará el número de la tarjeta|Velm copiera le numéro de la carte|Velm skopiuje numer karty|Velm va copia numărul cardului
Имя и фамилия|Ім’я та прізвище|Full name|Vor- und Nachname|Nombre y apellidos|Prénom et nom|Imię i nazwisko|Nume și prenume
Телефон|Телефон|Phone|Telefon|Teléfono|Téléphone|Telefon|Telefon
Почта|Пошта|Email|E-Mail|Correo|E-mail|E-mail|E-mail
Улица, дом, квартира|Вулиця, будинок, квартира|Street and house|Straße und Hausnummer|Calle y número|Rue et numéro|Ulica i numer|Stradă și număr
Город|Місто|City|Ort|Ciudad|Ville|Miasto|Oraș
Индекс|Індекс|Postcode|Postleitzahl|Código postal|Code postal|Kod pocztowy|Cod poștal
Номер карты|Номер картки|Card number|Kartennummer|Número de tarjeta|Numéro de carte|Numer karty|Numărul cardului
Имя на карте|Ім’я на картці|Name on the card|Name auf der Karte|Nombre en la tarjeta|Nom sur la carte|Imię na karcie|Numele de pe card
Срок карты|Термін картки|Expiry date|Gültig bis|Caducidad|Expiration|Ważna do|Expirare
Удалить эту карту?|Видалити цю картку?|Delete this card?|Diese Karte löschen?|¿Eliminar esta tarjeta?|Supprimer cette carte ?|Usunąć tę kartę?|Ștergeți acest card?
Удалить этот адрес?|Видалити цю адресу?|Delete this address?|Diese Adresse löschen?|¿Eliminar esta dirección?|Supprimer cette adresse ?|Usunąć ten adres?|Ștergeți această adresă?
Изменить карту|Змінити картку|Change the card|Karte ändern|Cambiar la tarjeta|Modifier la carte|Zmień kartę|Modifică cardul
Новая карта|Нова картка|New card|Neue Karte|Nueva tarjeta|Nouvelle carte|Nowa karta|Card nou
Изменить адрес|Змінити адресу|Change the address|Adresse ändern|Cambiar la dirección|Modifier l’adresse|Zmień adres|Modifică adresa
Новый адрес|Нова адреса|New address|Neue Adresse|Nueva dirección|Nouvelle adresse|Nowy adres|Adresă nouă
Код с обратной стороны Velm не хранит: его вводят каждый раз.|Код зі зворотного боку Velm не зберігає: його вводять щоразу.|Velm does not keep the code from the back: you type it each time.|Den Code auf der Rückseite speichert Velm nicht: Sie geben ihn jedes Mal ein.|Velm no guarda el código del reverso: se escribe cada vez.|Velm ne garde pas le code au dos : on le saisit à chaque fois.|Velm nie zapisuje kodu z odwrotu: wpisujesz go za każdym razem.|Velm nu păstrează codul de pe verso: îl introduceți de fiecare dată.
Впишите хотя бы одно поле|Впишіть хоча б одне поле|Fill in at least one field|Füllen Sie mindestens ein Feld aus|Rellena al menos un campo|Remplissez au moins un champ|Wypełnij co najmniej jedno pole|Completați cel puțin un câmp
В номере карты ошибка. Проверьте цифры.|У номері картки помилка. Перевірте цифри.|The card number has a mistake. Check the digits.|Die Kartennummer stimmt nicht. Prüfen Sie die Ziffern.|El número tiene un error. Revisa las cifras.|Le numéro contient une erreur. Vérifiez les chiffres.|Numer karty zawiera błąd. Sprawdź cyfry.|Numărul cardului conține o greșeală. Verificați cifrele.
Впишите срок, например 09 / 28|Впишіть термін, наприклад 09 / 28|Type the expiry, for example 09 / 28|Geben Sie das Datum ein, zum Beispiel 09 / 28|Escribe la fecha, por ejemplo 09 / 28|Saisissez la date, par exemple 09 / 28|Wpisz datę, na przykład 09 / 28|Scrieți data, de exemplu 09 / 28
Не получилось сохранить|Не вдалося зберегти|Could not save|Speichern fehlgeschlagen|No se pudo guardar|Échec de l’enregistrement|Nie udało się zapisać|Nu s-a putut salva
Режим чтения|Режим читання|Reading view|Leseansicht|Modo de lectura|Mode lecture|Tryb czytania|Mod de citire
Обычная страница|Звичайна сторінка|Normal page|Normale Seite|Página normal|Page normale|Zwykła strona|Pagina normală
Учитывать большие буквы|Зважати на великі літери|Match capital letters|Groß- und Kleinschreibung beachten|Distinguir mayúsculas|Respecter la casse|Uwzględniaj wielkość liter|Ține cont de majuscule
Предыдущая песня|Попередня пісня|Previous song|Vorheriger Titel|Canción anterior|Titre précédent|Poprzedni utwór|Melodia anterioară
Следующая песня|Наступна пісня|Next song|Nächster Titel|Canción siguiente|Titre suivant|Następny utwór|Melodia următoare
Видео поверх окон?|Відео поверх вікон?|Keep the video on top?|Video im Vordergrund?|¿Vídeo sobre las ventanas?|Vidéo au premier plan ?|Wideo nad oknami?|Video deasupra ferestrelor?
Да|Так|Yes|Ja|Sí|Oui|Tak|Da
Да, на этом сайте всегда|Так, на цьому сайті завжди|Yes, always on this site|Ja, auf dieser Website immer|Sí, siempre en este sitio|Oui, toujours sur ce site|Tak, zawsze na tej stronie|Da, mereu pe acest site
Нет, больше не спрашивать|Ні, більше не питати|No, do not ask again|Nein, nicht mehr fragen|No, no volver a preguntar|Non, ne plus demander|Nie, nie pytaj więcej|Nu, nu mai întreba
Забыть вход {n}? Его вкладки закроются, а сайты в нём забудут вас.|Забути вхід {n}? Його вкладки закриються, а сайти в ньому забудуть вас.|Forget login {n}? Its tabs will close, and the sites in it will forget you.|Anmeldung {n} vergessen? Ihre Tabs werden geschlossen, und die Websites darin vergessen dich.|¿Olvidar el acceso {n}? Sus pestañas se cerrarán y los sitios te olvidarán.|Oublier la connexion {n} ? Ses onglets se fermeront et les sites vous oublieront.|Zapomnieć logowanie {n}? Jego karty zostaną zamknięte, a strony w nim cię zapomną.|Uiți autentificarea {n}? Filele ei se vor închide, iar site-urile din ea te vor uita.
Обычный вход|Звичайний вхід|Usual login|Normale Anmeldung|Acceso habitual|Connexion habituelle|Zwykłe logowanie|Autentificare obișnuită
Вход {n}|Вхід {n}|Login {n}|Anmeldung {n}|Acceso {n}|Connexion {n}|Logowanie {n}|Autentificare {n}
Новый вход|Новий вхід|New login|Neue Anmeldung|Nuevo acceso|Nouvelle connexion|Nowe logowanie|Autentificare nouă
Забыть этот вход|Забути цей вхід|Forget this login|Diese Anmeldung vergessen|Olvidar este acceso|Oublier cette connexion|Zapomnij to logowanie|Uită această autentificare
Открыть с другим входом|Відкрити з іншим входом|Open with another login|Mit anderer Anmeldung öffnen|Abrir con otro acceso|Ouvrir avec une autre connexion|Otwórz z innym logowaniem|Deschide cu altă autentificare
Убрать группу на полку|Прибрати групу на полицю|Put the group on the shelf|Gruppe in die Ablage legen|Guardar el grupo en el estante|Mettre le groupe sur l’étagère|Odłóż grupę na półkę|Pune grupul pe raft
Закрыть вкладки: {n}|Закрити вкладки: {n}|Close tabs: {n}|Tabs schließen: {n}|Cerrar pestañas: {n}|Fermer les onglets : {n}|Zamknij karty: {n}|Închide filele: {n}
Снять выбор|Зняти вибір|Clear the selection|Auswahl aufheben|Quitar la selección|Annuler la sélection|Usuń zaznaczenie|Anulează selecția
Две недели не открывали вкладок: {n}|Два тижні не відкривали вкладок: {n}|Tabs not opened for two weeks: {n}|Seit zwei Wochen ungeöffnete Tabs: {n}|Pestañas sin abrir en dos semanas: {n}|Onglets non ouverts depuis deux semaines : {n}|Karty nieotwierane od dwóch tygodni: {n}|File nedeschise de două săptămâni: {n}
На полку|На полицю|To the shelf|In die Ablage|Al estante|Sur l’étagère|Na półkę|Pe raft
Убрать на полку «Потом»|Прибрати на полицю «Потім»|Put on the “Later” shelf|In die Ablage „Später“ legen|Guardar en el estante «Luego»|Mettre sur l’étagère « Plus tard »|Odłóż na półkę „Później”|Pune pe raftul „Mai târziu”
Отложено вкладок: {n}|Відкладено вкладок: {n}|Tabs put aside: {n}|Zurückgelegte Tabs: {n}|Pestañas guardadas: {n}|Onglets mis de côté : {n}|Odłożone karty: {n}|File puse deoparte: {n}
Группа на полке|Група на полиці|Group on the shelf|Gruppe in der Ablage|Grupo en el estante|Groupe sur l’étagère|Grupa na półce|Grup pe raft
Недавние вкладки|Недавні вкладки|Recent tabs|Letzte Tabs|Pestañas recientes|Onglets récents|Ostatnie karty|File recente
Открыть отдельным окном|Відкрити окремим вікном|Open as its own window|In eigenem Fenster öffnen|Abrir en su propia ventana|Ouvrir dans sa propre fenêtre|Otwórz w osobnym oknie|Deschide în fereastră proprie
Что нового|Що нового|What's new|Was ist neu|Novedades|Nouveautés|Co nowego|Ce e nou
Новое в Velm|Нове у Velm|New in Velm|Neu in Velm|Novedades de Velm|Nouveau dans Velm|Nowości w Velm|Noutăți în Velm
Своя карточка с поиском и надёжными паролями|Своя картка з пошуком і надійними паролями|A card of their own, with search and strong passwords|Eine eigene Karte mit Suche und sicheren Passwörtern|Su propia tarjeta, con búsqueda y contraseñas seguras|Leur propre carte, avec recherche et mots de passe solides|Własna karta z wyszukiwaniem i silnymi hasłami|Un card propriu, cu căutare și parole puternice
Полка «Потом»|Полиця «Потім»|The “Later” shelf|Ablage „Später“|Estante «Luego»|Étagère « Plus tard »|Półka „Później”|Raftul „Mai târziu”
Отложите сайт одним нажатием, он дождётся вас|Відкладіть сайт одним натиском, він вас дочекається|Put a site aside with one click, it will wait for you|Legen Sie eine Seite mit einem Klick beiseite, sie wartet auf Sie|Aparta un sitio con un clic y te esperará|Mettez un site de côté en un clic, il vous attendra|Odłóż stronę jednym kliknięciem, poczeka na ciebie|Pune un site deoparte cu un clic, te va aștepta
Группы вкладок|Групи вкладок|Tab groups|Tab-Gruppen|Grupos de pestañas|Groupes d’onglets|Grupy kart|Grupuri de file
Положите одну вкладку на другую|Покладіть одну вкладку на іншу|Drop one tab onto another|Ziehen Sie einen Tab auf einen anderen|Suelta una pestaña sobre otra|Déposez un onglet sur un autre|Upuść jedną kartę na drugą|Trage o filă peste alta
Понятно|Зрозуміло|Got it|Verstanden|Entendido|Compris|Rozumiem|Am înțeles
Беречь батарею|Берегти батарею|Save the battery|Akku schonen|Cuidar la batería|Économiser la batterie|Oszczędzaj baterię|Economisește bateria
Ниже 30 % вкладки засыпают раньше, Росток спит|Нижче 30 % вкладки засинають раніше, Паросток спить|Below 30% tabs fall asleep sooner and the sprout sleeps|Unter 30 % schlafen Tabs früher ein, der Keimling schläft|Por debajo del 30 % las pestañas se duermen antes y el brote duerme|Sous 30 %, les onglets s’endorment plus tôt et la petite pousse dort|Poniżej 30% karty zasypiają wcześniej, a kiełek śpi|Sub 30 % filele adorm mai devreme, iar Rostok doarme
Закрепить рядом с «Приложениями»|Закріпити поруч із «Застосунками»|Pin next to “Apps”|Neben „Apps“ anheften|Fijar junto a «Aplicaciones»|Épingler à côté de « Applications »|Przypnij obok „Aplikacji”|Fixează lângă „Aplicații”
Закрепить можно не больше трёх|Закріпити можна не більше трьох|You can pin up to three|Höchstens drei lassen sich anheften|Se pueden fijar hasta tres|Trois au maximum|Można przypiąć najwyżej trzy|Se pot fixa cel mult trei
Потяните точку|Потягніть точку|Drag the dot|Punkt ziehen|Arrastra el punto|Glissez le point|Przeciągnij punkt|Trage punctul
Любой цвет|Будь-який колір|Any colour|Beliebige Farbe|Cualquier color|N’importe quelle couleur|Dowolny kolor|Orice culoare
Имя и цвет|Ім’я та колір|Name and colour|Name und Farbe|Nombre y color|Nom et couleur|Nazwa i kolor|Nume și culoare
Цвет группы|Колір групи|Group colour|Farbe der Gruppe|Color del grupo|Couleur du groupe|Kolor grupy|Culoarea grupului
Красный|Червоний|Red|Rot|Rojo|Rouge|Czerwony|Roșu
Оранжевый|Помаранчевий|Orange|Orange|Naranja|Orange|Pomarańczowy|Portocaliu
Жёлтый|Жовтий|Yellow|Gelb|Amarillo|Jaune|Żółty|Galben
Зелёный|Зелений|Green|Grün|Verde|Vert|Zielony|Verde
Бирюзовый|Бірюзовий|Turquoise|Türkis|Turquesa|Turquoise|Turkusowy|Turcoaz
Синий|Синій|Blue|Blau|Azul|Bleu|Niebieski|Albastru
Фиолетовый|Фіолетовий|Purple|Violett|Morado|Violet|Fioletowy|Violet
Розовый|Рожевий|Pink|Rosa|Rosa|Rose|Różowy|Roz
Пора открыть: {n}|Час відкрити: {n}|Time to open: {n}|Jetzt öffnen: {n}|Hora de abrir: {n}|À ouvrir maintenant : {n}|Czas otworzyć: {n}|E timpul să deschideți: {n}
Пора: {name}|Час: {name}|It’s time: {name}|Es ist Zeit: {name}|Es la hora: {name}|C’est l’heure : {name}|Już czas: {name}|E timpul: {name}
Пора|Час настав|It’s time|Es ist Zeit|Es la hora|C’est l’heure|Już czas|E timpul
Напомню: {when}|Нагадаю: {when}|Will remind: {when}|Erinnerung: {when}|Te avisaré: {when}|Rappel : {when}|Przypomnę: {when}|Reamintire: {when}
Просто потом|Просто потім|Just later|Einfach später|Solo para luego|Juste plus tard|Po prostu później|Doar mai târziu
Завтра утром|Завтра вранці|Tomorrow morning|Morgen früh|Mañana por la mañana|Demain matin|Jutro rano|Mâine dimineață
В выходные|На вихідних|At the weekend|Am Wochenende|El fin de semana|Ce week-end|W weekend|În weekend
Без напоминания|Без нагадування|No reminder|Keine Erinnerung|Sin aviso|Sans rappel|Bez przypomnienia|Fără reamintire
Убрано с полки|Прибрано з полиці|Removed from the shelf|Aus der Ablage entfernt|Quitado de la lista|Retiré de la liste|Usunięto z półki|Eliminat de pe raft
Группа закрыта|Групу закрито|Group closed|Gruppe geschlossen|Grupo cerrado|Groupe fermé|Grupa zamknięta|Grup închis
Разложено по группам: {n}|Розкладено по групах: {n}|Sorted into groups: {n}|In Gruppen sortiert: {n}|Ordenado en grupos: {n}|Rangé en groupes : {n}|Ułożono w grupy: {n}|Sortat în grupuri: {n}
Разложить|Розкласти|Sort out|Sortieren|Ordenar|Ranger|Uporządkuj|Sortează
Разложить по сайтам|Розкласти за сайтами|Group by site|Nach Seiten gruppieren|Agrupar por sitio|Grouper par site|Pogrupuj według stron|Grupează după site
Собрать вкладки одного сайта в группы|Зібрати вкладки одного сайту в групи|Put the tabs of one site into groups|Tabs einer Seite in Gruppen sammeln|Reunir en grupos las pestañas de un mismo sitio|Réunir les onglets d’un même site en groupes|Zbierz karty jednej strony w grupy|Adună filele aceluiași site în grupuri
Усыпить группу|Приспати групу|Put the group to sleep|Gruppe schlafen legen|Dormir el grupo|Mettre le groupe en veille|Uśpij grupę|Adoarme grupul
Скопировать ссылки группы|Скопіювати посилання групи|Copy the group’s links|Links der Gruppe kopieren|Copiar los enlaces del grupo|Copier les liens du groupe|Kopiuj linki grupy|Copiază linkurile grupului
Ссылки скопированы|Посилання скопійовано|Links copied|Links kopiert|Enlaces copiados|Liens copiés|Skopiowano linki|Linkuri copiate
«Потом» с напоминанием|«Потім» із нагадуванням|Later, with a reminder|„Später“ mit Erinnerung|«Luego» con aviso|« Plus tard » avec rappel|„Później” z przypomnieniem|„Mai târziu” cu reamintire
Отложите сайт до вечера, завтра или выходных|Відкладіть сайт до вечора, завтра чи вихідних|Put a site off until evening, tomorrow or the weekend|Eine Seite bis zum Abend, morgen oder zum Wochenende aufheben|Deja un sitio para la tarde, mañana o el fin de semana|Gardez un site pour ce soir, demain ou le week-end|Odłóż stronę do wieczora, jutra lub weekendu|Amână un site până diseară, mâine sau în weekend
Вкладки по группам|Вкладки за групами|Tabs in groups|Tabs in Gruppen|Pestañas en grupos|Onglets en groupes|Karty w grupach|File în grupuri
«Разложить» соберёт вместе вкладки одного сайта|«Розкласти» збере разом вкладки одного сайту|“Sort out” gathers the tabs of one site|„Sortieren“ sammelt die Tabs einer Seite|«Ordenar» reúne las pestañas de un mismo sitio|« Ranger » réunit les onglets d’un même site|„Uporządkuj” zbierze karty jednej strony|„Sortează” adună filele aceluiași site
Можно вернуть|Можна повернути|You can undo it|Lässt sich zurückholen|Se puede deshacer|On peut annuler|Można cofnąć|Se poate anula
Закрытую группу и сайт, убранный с полки|Закриту групу та сайт, прибраний з полиці|A closed group and a site taken off the shelf|Eine geschlossene Gruppe und eine entfernte Seite|Un grupo cerrado y un sitio quitado de la lista|Un groupe fermé et un site retiré de la liste|Zamkniętą grupę i stronę usuniętą z półki|Un grup închis și un site eliminat de pe raft
`.trim().split("\n")) {
  const row = line.split("|");
  VelmLang.words.set(row[0], row);
}
