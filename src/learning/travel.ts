import { scene } from "./scene"

export const travel = [
  scene(
    "trip-bus",
    "The bus to town",
    "Mit dem Bus ins Zentrum",
    "На автобусе в центр",
    "passenger",
    "driver",
    `
curious|Этот автобус идёт в центр?|Does this bus go downtown?|Fährt dieser Bus ins Zentrum?
encouraging|Да, садитесь!|Yes, hop on!|Ja, steigen Sie ein!
curious|Где мне выйти?|Where should I get off?|Wo muss ich aussteigen?
neutral|На остановке «Площадь Мира».|At Peace Square.|An der Haltestelle Friedensplatz.
curious|Ещё далеко?|Is it much farther?|Ist es noch weit?
happy|Нет, всего три остановки.|No, just three stops.|Nein, nur drei Haltestellen.

автобус|bus|Bus
в центр|downtown|ins Zentrum
садитесь|hop on|steigen Sie ein
где мне выйти|where should I get off|wo muss ich aussteigen
ещё далеко|is it much farther|ist es noch weit
три остановки|three stops|drei Haltestellen
`,
  ),
  scene(
    "trip-tram",
    "Waiting for the tram",
    "Auf die Straßenbahn warten",
    "Ждём трамвай",
    "woman",
    "man",
    `
curious|Какой трамвай нам нужен?|Which tram do we need?|Welche Straßenbahn brauchen wir?
thoughtful|Нам нужен пятый.|We need number five.|Wir brauchen die Fünf.
curious|А когда он придёт?|And when will it get here?|Und wann kommt sie?
neutral|По расписанию через десять минут.|In ten minutes according to the schedule.|Laut Fahrplan in zehn Minuten.
surprised|Смотри, вот он уже!|Look, it’s here already!|Schau mal, da ist sie schon!
happy|Как нам повезло!|How lucky we are!|Was für ein Glück!

трамвай|tram|Straßenbahn
нам нужен|we need|wir brauchen
пятый|number five|die Fünf
по расписанию|according to the schedule|laut Fahrplan
через десять минут|in ten minutes|in zehn Minuten
как нам повезло|how lucky we are|was für ein Glück
`,
  ),
  scene(
    "trip-taxi",
    "In a taxi",
    "Im Taxi",
    "В такси",
    "passenger",
    "driver",
    `
neutral|На вокзал, пожалуйста.|To the train station, please.|Zum Bahnhof, bitte.
curious|Вы спешите?|Are you in a hurry?|Haben Sie es eilig?
thoughtful|Да, у меня поезд через час.|Yes, my train leaves in an hour.|Ja, mein Zug fährt in einer Stunde.
encouraging|Не волнуйтесь, мы успеем.|Don’t worry, we’ll make it.|Keine Sorge, wir schaffen das.
curious|Можно у главного входа?|Could you drop me at the main entrance?|Können Sie mich am Haupteingang absetzen?
happy|Конечно, вот и вокзал!|Of course, here’s the station!|Natürlich, da ist schon der Bahnhof!

на вокзал|to the train station|zum Bahnhof
вы спешите|are you in a hurry|haben Sie es eilig
поезд|train|Zug
через час|in an hour|in einer Stunde
мы успеем|we’ll make it|wir schaffen das
у главного входа|at the main entrance|am Haupteingang
`,
  ),
  scene(
    "trip-platform",
    "Finding the right train",
    "Den richtigen Zug finden",
    "Ищем свой поезд",
    "passenger",
    "attendant",
    `
curious|С какого пути поезд в Тулу?|Which track does the train to Tula leave from?|Von welchem Gleis fährt der Zug nach Tula?
neutral|Со второго пути.|From track two.|Von Gleis zwei.
curious|А где шестой вагон?|And where’s car six?|Und wo ist Wagen sechs?
encouraging|Вон там, в конце поезда.|Over there, at the back of the train.|Dort drüben, am Ende des Zuges.
thoughtful|Я успею купить воды?|Do I have time to buy water?|Habe ich noch Zeit, Wasser zu kaufen?
happy|Да, у вас ещё двадцать минут.|Yes, you still have twenty minutes.|Ja, Sie haben noch zwanzig Minuten.

с какого пути|from which track|von welchem Gleis
со второго пути|from track two|von Gleis zwei
шестой вагон|car six|Wagen sechs
в конце поезда|at the back of the train|am Ende des Zuges
купить воды|buy some water|Wasser kaufen
двадцать минут|twenty minutes|zwanzig Minuten
`,
  ),
  scene(
    "trip-metro",
    "Changing metro lines",
    "In der U-Bahn umsteigen",
    "Пересадка в метро",
    "woman",
    "man",
    `
curious|Мы едем без пересадок?|Are we going straight through?|Fahren wir ohne Umsteigen?
neutral|Нет, нам надо пересесть.|No, we need to change trains.|Nein, wir müssen umsteigen.
curious|На какой станции?|At which station?|An welcher Station?
encouraging|На следующей, на красную линию.|At the next one, to the red line.|An der nächsten, in die rote Linie.
surprised|Ой, уже выходим?|Oh, are we getting off already?|Oh, steigen wir schon aus?
happy|Да, держи меня за руку.|Yes, hold my hand.|Ja, nimm meine Hand.

без пересадок|without changing trains|ohne Umsteigen
пересесть|change trains|umsteigen
на какой станции|at which station|an welcher Station
на красную линию|to the red line|in die rote Linie
выходим|we’re getting off|wir steigen aus
держи меня за руку|hold my hand|nimm meine Hand
`,
  ),
  scene(
    "trip-holiday",
    "Planning a vacation",
    "Urlaub planen",
    "Планы на отпуск",
    "man",
    "woman",
    `
curious|Куда поедем в отпуск?|Where shall we go on vacation?|Wohin fahren wir in den Urlaub?
happy|Я хочу на море!|I want to go to the seaside!|Ich will ans Meer!
thoughtful|Может, в Сочи?|How about Sochi?|Wie wäre es mit Sotschi?
curious|Давай! А когда?|Let’s go! When?|Gerne! Wann denn?
neutral|В июне, на неделю.|In June, for a week.|Im Juni, für eine Woche.
happy|Тогда я поищу отель.|Then I’ll look for a hotel.|Dann suche ich mal ein Hotel.

в отпуск|on vacation|in den Urlaub
на море|to the seaside|ans Meer
в Сочи|to Sochi|nach Sotschi
в июне|in June|im Juni
на неделю|for a week|für eine Woche
поищу отель|I’ll look for a hotel|ich suche mal ein Hotel
`,
  ),
  scene(
    "trip-packing",
    "Packing a suitcase",
    "Koffer packen",
    "Собираем чемодан",
    "woman",
    "man",
    `
curious|Ты уже собрал чемодан?|Have you packed your suitcase yet?|Hast du schon deinen Koffer gepackt?
thoughtful|Почти. Где мои шорты?|Almost. Where are my shorts?|Fast. Wo ist meine kurze Hose?
neutral|На стуле, под футболкой.|On the chair, under the T-shirt.|Auf dem Stuhl, unter dem T-Shirt.
curious|А ты взяла паспорта?|And did you pack the passports?|Und hast du die Reisepässe eingepackt?
surprised|Ой, чуть не забыла!|Oh, I almost forgot!|Oh, das hätte ich fast vergessen!
encouraging|Положи их в сумку.|Put them in the bag.|Steck sie in die Tasche.

чемодан|suitcase|Koffer
шорты|shorts|kurze Hose
под футболкой|under the T-shirt|unter dem T-Shirt
паспорта|passports|Reisepässe
чуть не забыла|I almost forgot|das hätte ich fast vergessen
в сумку|into the bag|in die Tasche
`,
  ),
  scene(
    "trip-checkin",
    "Airport check-in",
    "Check-in am Flughafen",
    "Регистрация в аэропорту",
    "agent",
    "traveler",
    `
curious|Куда вы летите?|Where are you flying to?|Wohin fliegen Sie?
neutral|В Берлин. Вот мой паспорт.|To Berlin. Here’s my passport.|Nach Berlin. Hier ist mein Reisepass.
curious|У вас есть багаж?|Do you have any luggage?|Haben Sie Gepäck?
neutral|Только ручная кладь.|Just carry-on luggage.|Nur Handgepäck.
happy|Вот ваш посадочный талон.|Here’s your boarding pass.|Hier ist Ihre Bordkarte.
happy|Спасибо, хорошего дня!|Thanks, have a nice day!|Danke, einen schönen Tag noch!

куда вы летите|where are you flying to|wohin fliegen Sie
в Берлин|to Berlin|nach Berlin
мой паспорт|my passport|mein Reisepass
багаж|luggage|Gepäck
ручная кладь|carry-on luggage|Handgepäck
посадочный талон|boarding pass|Bordkarte
`,
  ),
  scene(
    "trip-gate",
    "At the gate",
    "Am Gate",
    "У выхода на посадку",
    "passenger",
    "agent",
    `
curious|Здесь посадка на рейс в Казань?|Is this where we board the flight to Kazan?|Geht es hier zum Flug nach Kasan?
thoughtful|Нет, выход изменился.|No, the gate has changed.|Nein, das Gate hat sich geändert.
surprised|А какой теперь выход?|Which gate is it now?|Welches Gate ist es jetzt?
neutral|Восьмой, рядом с кафе.|Gate eight, next to the café.|Gate acht, neben dem Café.
curious|Посадка уже началась?|Has boarding started yet?|Hat das Boarding schon angefangen?
encouraging|Ещё нет, у вас есть время.|Not yet, you have time.|Noch nicht, Sie haben noch Zeit.

посадка|boarding|Boarding
рейс|flight|Flug
выход|gate|Gate
рядом с кафе|next to the café|neben dem Café
ещё нет|not yet|noch nicht
у вас есть время|you have time|Sie haben noch Zeit
`,
  ),
  scene(
    "trip-flight",
    "On the plane",
    "Im Flugzeug",
    "В самолёте",
    "passenger",
    "attendant",
    `
curious|Можно стакан воды?|Could I have a glass of water?|Kann ich ein Glas Wasser bekommen?
happy|Конечно. С газом или без?|Of course. Sparkling or still?|Natürlich. Mit oder ohne Kohlensäure?
neutral|Без газа, пожалуйста.|Still, please.|Ohne Kohlensäure, bitte.
encouraging|Вот ваша вода.|Here’s your water.|Hier ist Ihr Wasser.
curious|А сколько ещё лететь?|How much longer is the flight?|Wie lange fliegen wir noch?
happy|Полчаса, и мы на месте!|Half an hour and we’ll be there!|Noch eine halbe Stunde, dann sind wir da!

стакан воды|a glass of water|ein Glas Wasser
с газом|sparkling|mit Kohlensäure
без газа|still|ohne Kohlensäure
сколько ещё лететь|how much longer is the flight|wie lange fliegen wir noch
полчаса|half an hour|eine halbe Stunde
мы на месте|we’re here|wir sind da
`,
  ),
  scene(
    "trip-bag",
    "Missing luggage",
    "Gepäck vermisst",
    "Багаж не приехал",
    "traveler",
    "agent",
    `
sad|Моего чемодана нет на ленте.|My suitcase isn’t on the belt.|Mein Koffer ist nicht auf dem Gepäckband.
curious|Какого он цвета?|What color is it?|Welche Farbe hat er?
neutral|Синий, с жёлтой лентой.|Blue, with a yellow ribbon.|Blau, mit einem gelben Band.
curious|Покажите багажную бирку, пожалуйста.|Could you show me your baggage tag?|Zeigen Sie mir bitte Ihren Gepäckanhänger.
thoughtful|Вот она. Вы мне позвоните?|Here it is. Will you call me?|Hier ist er. Rufen Sie mich an?
encouraging|Да, оставьте ваш номер.|Yes, please leave your number.|Ja, hinterlassen Sie bitte Ihre Nummer.

на ленте|on the belt|auf dem Gepäckband
какого он цвета|what color is it|welche Farbe hat er
синий|blue|blau
с жёлтой лентой|with a yellow ribbon|mit einem gelben Band
покажите багажную бирку|show me your baggage tag|zeigen Sie mir Ihren Gepäckanhänger
вы мне позвоните|will you call me|rufen Sie mich an
`,
  ),
  scene(
    "trip-hotel",
    "Arriving at the hotel",
    "Ankunft im Hotel",
    "Приезд в отель",
    "guest",
    "reception",
    `
happy|Добрый вечер, у меня бронь.|Good evening, I have a reservation.|Guten Abend, ich habe reserviert.
curious|На какое имя?|Under what name?|Auf welchen Namen?
neutral|Анна Белова, на две ночи.|Anna Belova, for two nights.|Anna Belowa, für zwei Nächte.
happy|Вот ваш ключ от номера.|Here’s your room key.|Hier ist Ihr Zimmerschlüssel.
curious|А на каком этаже номер?|Which floor is the room on?|In welchem Stock ist das Zimmer?
encouraging|На третьем, лифт справа.|On the third floor, the elevator is on the right.|Im dritten Stock, der Aufzug ist rechts.

у меня бронь|I have a reservation|ich habe reserviert
на какое имя|under what name|auf welchen Namen
на две ночи|for two nights|für zwei Nächte
ключ от номера|room key|Zimmerschlüssel
на каком этаже|on which floor|in welchem Stock
лифт справа|the elevator is on the right|der Aufzug ist rechts
`,
  ),
  scene(
    "trip-beach",
    "A day at the beach",
    "Ein Tag am Strand",
    "День на пляже",
    "man",
    "woman",
    `
curious|Где постелим полотенце?|Where shall we spread out the towel?|Wo breiten wir das Handtuch aus?
happy|Давай в тени, под зонтом.|Let’s sit in the shade, under the umbrella.|Setzen wir uns in den Schatten, unter den Sonnenschirm.
surprised|Ух, песок горячий!|Wow, the sand is hot!|Ui, ist der Sand heiß!
encouraging|Пойдём купаться!|Let’s go for a swim!|Gehen wir baden!
curious|А вода тёплая?|Is the water warm?|Ist das Wasser warm?
happy|Да, и волн почти нет.|Yes, and there are hardly any waves.|Ja, und es gibt kaum Wellen.

полотенце|towel|Handtuch
в тени|in the shade|im Schatten
под зонтом|under the umbrella|unter dem Sonnenschirm
песок|sand|Sand
пойдём купаться|let’s go for a swim|gehen wir baden
волн почти нет|there are hardly any waves|es gibt kaum Wellen
`,
  ),
  scene(
    "trip-boat",
    "A boat trip",
    "Eine Bootsfahrt",
    "Прогулка на катере",
    "traveler",
    "cashier",
    `
curious|Когда отплывает катер?|When does the boat leave?|Wann legt das Boot ab?
neutral|В три часа.|At three o’clock.|Um drei Uhr.
curious|Сколько длится прогулка?|How long is the ride?|Wie lange dauert die Fahrt?
happy|Час. Мы плывём до острова и обратно.|An hour. We go to the island and back.|Eine Stunde. Wir fahren bis zur Insel und zurück.
happy|Тогда два билета, пожалуйста.|Then two tickets, please.|Dann zwei Fahrkarten, bitte.
encouraging|Вот ваши билеты. Приятной прогулки!|Here are your tickets. Enjoy the ride!|Hier sind Ihre Fahrkarten. Gute Fahrt!

катер|motorboat|Motorboot
в три часа|at three o’clock|um drei Uhr
сколько длится прогулка|how long is the ride|wie lange dauert die Fahrt
до острова|to the island|bis zur Insel
и обратно|and back|und zurück
два билета|two tickets|zwei Fahrkarten
`,
  ),
  scene(
    "trip-sights",
    "Exploring the old town",
    "Die Altstadt erkunden",
    "Гуляем по старому городу",
    "woman",
    "man",
    `
happy|Какой красивый старый город!|What a lovely old town!|Was für eine schöne Altstadt!
curious|Видишь башню на холме?|See the tower on the hill?|Siehst du den Turm auf dem Hügel?
curious|Да, а туда можно подняться?|Yes, can we go up there?|Ja, kann man da hoch?
encouraging|Конечно, там есть лестница.|Sure, there are stairs over there.|Klar, da ist eine Treppe.
surprised|Смотри, отсюда видно реку!|Look, you can see the river from here!|Schau mal, von hier sieht man den Fluss!
happy|Давай сделаем фото!|Let’s take a picture!|Machen wir ein Foto!

старый город|old town|Altstadt
видишь башню|can you see the tower|siehst du den Turm
на холме|on the hill|auf dem Hügel
лестница|stairs|Treppe
отсюда|from here|von hier
сделаем фото|let’s take a picture|machen wir ein Foto
`,
  ),
]

export const health = [
  scene(
    "care-cold",
    "Feeling unwell",
    "Mir geht’s nicht gut",
    "Мне нездоровится",
    "man",
    "woman",
    `
curious|Как ты себя чувствуешь?|How are you feeling?|Wie fühlst du dich?
sad|Не очень. У меня насморк.|Not great. I have a runny nose.|Nicht so gut. Ich habe Schnupfen.
curious|А горло болит?|Does your throat hurt too?|Hast du auch Halsschmerzen?
sad|Да, и голос пропал.|Yes, and I’ve lost my voice.|Ja, und meine Stimme ist weg.
encouraging|Хочешь, я побуду с тобой?|Would you like me to stay with you for a while?|Soll ich ein bisschen bei dir bleiben?
happy|Да, мне так спокойнее.|Yes, I feel better with you here.|Ja, dann bin ich beruhigter.

как ты себя чувствуешь|how are you feeling|wie fühlst du dich
не очень|not great|nicht so gut
насморк|runny nose|Schnupfen
горло болит|my throat hurts|ich habe Halsschmerzen
голос пропал|I’ve lost my voice|meine Stimme ist weg
я побуду с тобой|I’ll stay with you for a while|ich bleibe ein bisschen bei dir
`,
  ),
  scene(
    "care-appointment",
    "Making an appointment",
    "Einen Termin vereinbaren",
    "Запись к врачу",
    "patient",
    "reception",
    `
neutral|Я хочу записаться к врачу.|I’d like to make a doctor’s appointment.|Ich möchte einen Arzttermin vereinbaren.
curious|Вам удобно в пятницу?|Does Friday work for you?|Passt es Ihnen am Freitag?
thoughtful|А можно пораньше?|Could I come in sooner?|Ginge es auch früher?
encouraging|Есть время завтра в девять утра.|We have an opening tomorrow at nine in the morning.|Morgen früh um neun ist noch etwas frei.
happy|Мне подходит, спасибо!|That works for me, thanks!|Das passt mir, danke!
happy|Тогда ждём вас завтра.|See you tomorrow, then.|Dann bis morgen!

записаться к врачу|make a doctor’s appointment|einen Arzttermin vereinbaren
вам удобно|does that work for you|passt es Ihnen
в пятницу|on Friday|am Freitag
можно пораньше|could I come in sooner|ginge es auch früher
в девять утра|at nine in the morning|um neun Uhr morgens
мне подходит|that works for me|das passt mir
`,
  ),
  scene(
    "care-clinic",
    "At the clinic",
    "In der Arztpraxis",
    "В поликлинике",
    "patient",
    "nurse",
    `
neutral|Здравствуйте, я по записи.|Hello, I have an appointment.|Guten Tag, ich habe einen Termin.
curious|Ваша фамилия?|Your last name?|Ihr Nachname?
neutral|Иванов. Я у вас впервые.|Ivanov. It’s my first time here.|Iwanow. Ich bin zum ersten Mal hier.
encouraging|Вот анкета, заполните её, пожалуйста.|Here’s a form. Please fill it out.|Hier ist ein Formular. Füllen Sie es bitte aus.
curious|А где потом ждать?|Where should I wait afterward?|Wo soll ich danach warten?
happy|В коридоре, у кабинета номер пять.|In the hall, outside room five.|Im Flur, vor Zimmer fünf.

я по записи|I have an appointment|ich habe einen Termin
ваша фамилия|your last name|Ihr Nachname
впервые|for the first time|zum ersten Mal
анкета|form|Formular
где потом ждать|where should I wait afterward|wo soll ich danach warten
у кабинета номер пять|outside room five|vor Zimmer fünf
`,
  ),
  scene(
    "care-doctor",
    "Talking to the doctor",
    "Beim Arzt",
    "У врача",
    "doctor",
    "patient",
    `
curious|Что у вас болит?|What hurts?|Was tut Ihnen weh?
sad|У меня болит голова.|I have a headache.|Ich habe Kopfschmerzen.
thoughtful|Давно болит?|How long has it hurt?|Wie lange tut es schon weh?
neutral|Со вчерашнего вечера.|Since last night.|Seit gestern Abend.
curious|А температура есть?|Do you have a fever?|Haben Sie Fieber?
neutral|Нет, я мерил утром.|No, I checked this morning.|Nein, ich habe heute Morgen gemessen.

что у вас болит|what hurts|was tut Ihnen weh
болит голова|I have a headache|ich habe Kopfschmerzen
давно болит|how long has it hurt|wie lange tut es schon weh
со вчерашнего вечера|since last night|seit gestern Abend
температура есть|do you have a fever|haben Sie Fieber
утром|in the morning|morgens
`,
  ),
  scene(
    "care-allergy",
    "Talking about allergies",
    "Über Allergien sprechen",
    "Разговор об аллергии",
    "doctor",
    "patient",
    `
curious|У вас есть аллергия?|Do you have any allergies?|Haben Sie Allergien?
neutral|Да, на кошек.|Yes, to cats.|Ja, gegen Katzen.
curious|Что происходит рядом с кошкой?|What happens when you’re near a cat?|Was passiert, wenn eine Katze in der Nähe ist?
sad|Я чихаю, и глаза чешутся.|I sneeze and my eyes itch.|Ich niese und meine Augen jucken.
thoughtful|У вас дома есть кошка?|Do you have a cat at home?|Haben Sie zu Hause eine Katze?
neutral|Нет, кошка есть у сестры.|No, my sister has one.|Nein, meine Schwester hat eine.

аллергия|allergy|Allergie
на кошек|to cats|gegen Katzen
рядом с кошкой|near a cat|in der Nähe einer Katze
я чихаю|I sneeze|ich niese
глаза чешутся|my eyes itch|meine Augen jucken
кошка есть у сестры|my sister has a cat|meine Schwester hat eine Katze
`,
  ),
  scene(
    "care-pharmacy",
    "At the pharmacy",
    "In der Apotheke",
    "В аптеке",
    "customer",
    "pharmacist",
    `
curious|У вас есть градусники?|Do you have thermometers?|Haben Sie Fieberthermometer?
happy|Да, вот электронный.|Yes, here’s a digital one.|Ja, hier ist ein digitales.
curious|Батарейка уже внутри?|Is the battery already inside?|Ist die Batterie schon drin?
neutral|Да. Что-нибудь ещё?|Yes. Anything else?|Ja. Sonst noch etwas?
thoughtful|Ещё пачку пластырей, пожалуйста.|A pack of bandages too, please.|Und noch eine Packung Pflaster, bitte.
happy|Вот, здесь десять штук.|Here you go. There are ten in this pack.|Bitte sehr. Hier sind zehn Stück drin.

градусники|thermometers|Fieberthermometer
электронный|digital|digital
батарейка|battery|Batterie
внутри|inside|drin
пачку пластырей|a pack of bandages|eine Packung Pflaster
десять штук|ten pieces|zehn Stück
`,
  ),
  scene(
    "care-dentist",
    "At the dentist",
    "Beim Zahnarzt",
    "У зубного врача",
    "patient",
    "doctor",
    `
sad|У меня болит зуб.|I have a toothache.|Ich habe Zahnschmerzen.
curious|Какой именно?|Which one exactly?|Welcher genau?
neutral|Вот этот, внизу слева.|This one, on the bottom left.|Der hier, unten links.
encouraging|Откройте рот, пожалуйста.|Please open your mouth.|Öffnen Sie bitte den Mund.
thoughtful|Я немного боюсь.|I’m a little scared.|Ich habe ein bisschen Angst.
encouraging|Я пока только посмотрю.|I’ll just take a look for now.|Ich schaue erst mal nur nach.

болит зуб|I have a toothache|ich habe Zahnschmerzen
какой именно|which one exactly|welcher genau
вот этот|this one|der hier
внизу слева|on the bottom left|unten links
откройте рот|open your mouth|öffnen Sie den Mund
я немного боюсь|I’m a little scared|ich habe ein bisschen Angst
`,
  ),
  scene(
    "care-help",
    "Asking for help",
    "Um Hilfe bitten",
    "Просьба о помощи",
    "woman",
    "neighbor",
    `
sad|Помогите, пожалуйста!|Please help me!|Helfen Sie mir bitte!
surprised|Что случилось?|What happened?|Was ist passiert?
sad|Я упала на лестнице.|I fell on the stairs.|Ich bin auf der Treppe gestürzt.
curious|Вы можете встать?|Can you get up?|Können Sie aufstehen?
sad|Нет, нога очень болит.|No, my leg hurts a lot.|Nein, mein Bein tut sehr weh.
encouraging|Я сейчас вызову скорую.|I’ll call an ambulance right away.|Ich rufe sofort einen Krankenwagen.

помогите|help me|helfen Sie mir
нога очень болит|my leg hurts a lot|mein Bein tut sehr weh
я упала|I fell|ich bin gestürzt
на лестнице|on the stairs|auf der Treppe
встать|get up|aufstehen
вызову скорую|I’ll call an ambulance|ich rufe einen Krankenwagen
`,
  ),
]
