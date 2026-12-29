import { scene } from "./scene"

export const partners = [
  scene(
    "couple-morning",
    "How did you sleep?",
    "Wie hast du geschlafen?",
    "Как спалось?",
    "partnerM",
    "partnerF",
    `curious|Как ты спала?|How did you sleep?|Wie hast du geschlafen?
happy|Хорошо, а ты?|Well, and you?|Gut, und du?
thoughtful|Я рано проснулся.|I woke up early.|Ich bin früh aufgewacht.
curious|Из-за кошки?|Because of the cat?|Wegen der Katze?
surprised|Да, она сидела на мне!|Yes, she was sitting on me!|Ja, sie saß auf mir!
happy|Она тоже хочет завтракать.|She wants breakfast too.|Sie will auch frühstücken.

как ты спала|how did you sleep|wie hast du geschlafen
а ты|and you|und du
рано|early|früh
проснулся|woke up|aufgewacht
из-за кошки|because of the cat|wegen der Katze
завтракать|to have breakfast|frühstücken`,
  ),
  scene(
    "couple-day",
    "Coming home from work",
    "Nach der Arbeit",
    "После работы",
    "partnerF",
    "partnerM",
    `happy|Привет, как день прошёл?|Hi, how was your day?|Hallo, wie war dein Tag?
thoughtful|Работы было много.|There was a lot of work.|Es gab viel zu tun.
curious|Устал?|Tired?|Bist du müde?
neutral|Немного, а у тебя как дела?|A little. How are you doing?|Ein bisschen. Wie geht’s dir?
happy|Я сегодня рано закончила.|I finished early today.|Ich war heute früh fertig.
encouraging|Здорово, весь вечер наш!|Great, we’ve got the whole evening to ourselves!|Toll, der ganze Abend gehört uns!

как день прошёл|how was your day|wie war dein Tag
работы было много|there was a lot of work|es gab viel zu tun
устал|tired|müde
немного|a little|ein bisschen
рано закончила|finished early|früh fertig geworden
весь вечер|the whole evening|der ganze Abend`,
  ),
  scene(
    "couple-late",
    "Running late",
    "Ich komme später",
    "Я задержусь",
    "partnerM",
    "partnerF",
    `thoughtful|Алло, я немного задержусь.|Hi, I’ll be a little late.|Hallo, ich komme etwas später.
curious|Ты ещё в офисе?|Are you still at the office?|Bist du noch im Büro?
neutral|Нет, уже еду.|No, I’m on my way.|Nein, ich bin schon unterwegs.
curious|Тебя подождать?|Should I wait for you?|Soll ich auf dich warten?
encouraging|Не жди, ешь без меня.|Don’t wait, eat without me.|Warte nicht, iss ruhig ohne mich.
happy|Ладно, оставлю тебе суп.|Okay, I’ll save you some soup.|Gut, ich hebe dir Suppe auf.

я немного задержусь|I’ll be a little late|ich komme etwas später
в офисе|at the office|im Büro
уже еду|I’m on my way|ich bin schon unterwegs
тебя подождать|should I wait for you|soll ich auf dich warten
без меня|without me|ohne mich
оставлю тебе|I’ll save you some|ich hebe dir etwas auf`,
  ),
  scene(
    "couple-quiet",
    "A little quiet",
    "Etwas Ruhe",
    "Хочу тишины",
    "partnerF",
    "partnerM",
    `sad|Я сегодня совсем без сил.|I’m exhausted today.|Ich bin heute völlig erledigt.
curious|Хочешь поговорить?|Would you like to talk?|Möchtest du reden?
thoughtful|Потом, сейчас хочу тишины.|Later. I’d like some quiet now.|Später. Jetzt brauche ich Ruhe.
encouraging|Хорошо, я выключу музыку.|Okay, I’ll turn the music off.|Gut, ich mache die Musik aus.
neutral|Посиди со мной, ладно?|Sit with me for a bit, okay?|Bleib kurz bei mir sitzen, ja?
happy|Конечно, я рядом.|Of course, I’m right here.|Klar, ich bin bei dir.

совсем без сил|exhausted|völlig erschöpft
хочешь поговорить|would you like to talk|möchtest du reden
потом|later|später
хочу тишины|I’d like some quiet|ich möchte Ruhe
я выключу музыку|I’ll turn the music off|ich mache die Musik aus
посиди|sit for a bit|bleib kurz sitzen`,
  ),
  scene(
    "couple-date",
    "An evening together",
    "Ein Abend zu zweit",
    "Вечер вдвоём",
    "partnerM",
    "partnerF",
    `curious|Ты свободна в пятницу?|Are you free on Friday?|Hast du am Freitag Zeit?
happy|Да, а что?|Yes, why?|Ja, wieso?
thoughtful|Давай сходим куда-нибудь вдвоём.|Let’s go somewhere, just the two of us.|Lass uns zu zweit ausgehen.
curious|Может, в кино?|How about the movies?|Vielleicht ins Kino?
happy|Давай, я куплю билеты.|Sounds good, I’ll buy the tickets.|Gern, ich kaufe die Karten.
happy|А я выберу фильм!|And I’ll pick the movie!|Und ich suche den Film aus!

ты свободна|are you free|hast du Zeit
а что|why do you ask|wieso
куда-нибудь|somewhere|irgendwohin
вдвоём|just the two of us|zu zweit
я куплю билеты|I’ll buy the tickets|ich kaufe die Karten
я выберу фильм|I’ll pick the movie|ich suche den Film aus`,
  ),
  scene(
    "couple-keys",
    "Looking for the keys",
    "Schlüssel gesucht",
    "Где ключи?",
    "partnerF",
    "partnerM",
    `curious|Ты не видел мои ключи?|Have you seen my keys?|Hast du meine Schlüssel gesehen?
thoughtful|Посмотри в сумке.|Look in your bag.|Schau in deiner Tasche nach.
sad|Там их нет.|They’re not there.|Da sind sie nicht.
curious|А в кармане пальто?|What about your coat pocket?|Und in deiner Manteltasche?
surprised|Нашла, вот они!|Found them, here they are!|Gefunden, hier sind sie!
happy|А теперь где мои?|Now where are mine?|Und wo sind jetzt meine?

ты не видел|have you seen|hast du gesehen
мои ключи|my keys|meine Schlüssel
посмотри|have a look|schau nach
в сумке|in the bag|in der Tasche
в кармане пальто|in the coat pocket|in der Manteltasche
вот они|here they are|da sind sie`,
  ),
  scene(
    "couple-listen",
    "A misunderstanding",
    "Ein Missverständnis",
    "Я тебя не услышал",
    "partnerF",
    "partnerM",
    `sad|Почему ты молчишь?|Why aren’t you saying anything?|Warum sagst du nichts?
surprised|Ты мне что-то сказала?|Did you say something to me?|Hast du etwas zu mir gesagt?
thoughtful|Да, я спросила про субботу.|Yes, I asked about Saturday.|Ja, ich habe wegen Samstag gefragt.
sad|Извини, я тебя не услышал.|Sorry, I didn’t hear you.|Entschuldige, ich habe dich nicht gehört.
curious|Мы идём к твоим родителям?|Are we going to your parents’ place?|Gehen wir zu deinen Eltern?
happy|Да, они ждут нас к трём.|Yes, they’re expecting us at three.|Ja, sie erwarten uns um drei.

почему ты молчишь|why aren’t you saying anything|warum sagst du nichts
что-то|something|etwas
про субботу|about Saturday|wegen Samstag
я тебя не услышал|I didn’t hear you|ich habe dich nicht gehört
к твоим родителям|to your parents’ place|zu deinen Eltern
ждут нас|they’re expecting us|sie erwarten uns`,
  ),
  scene(
    "couple-affection",
    "I missed you",
    "Du hast mir gefehlt",
    "Я соскучился",
    "partnerM",
    "partnerF",
    `happy|Наконец-то ты дома!|You’re finally home!|Endlich bist du zu Hause!
happy|Как я рада тебя видеть!|I’m so glad to see you!|Ich freue mich so, dich zu sehen!
thoughtful|Я по тебе соскучился.|I missed you.|Du hast mir gefehlt.
curious|Обнимешь меня?|Will you give me a hug?|Nimmst du mich in den Arm?
encouraging|Иди ко мне.|Come here.|Komm zu mir.
happy|Я тебя люблю.|I love you.|Ich liebe dich.

наконец-то|finally|endlich
ты дома|you’re home|du bist zu Hause
рада тебя видеть|glad to see you|schön, dich zu sehen
я по тебе соскучился|I missed you|du hast mir gefehlt
обнимешь меня|will you give me a hug|nimmst du mich in den Arm
я тебя люблю|I love you|ich liebe dich`,
  ),
]

export const leisure = [
  scene(
    "free-park",
    "A walk in the park",
    "Ein Spaziergang im Park",
    "Прогулка в парке",
    "woman",
    "man",
    `happy|Пойдём гулять в парк?|Shall we go for a walk in the park?|Gehen wir im Park spazieren?
curious|Пешком или на велосипеде?|On foot or by bike?|Zu Fuß oder mit dem Fahrrad?
thoughtful|Лучше пешком, вдоль реки.|Let’s walk along the river.|Lieber zu Fuß, am Fluss entlang.
surprised|Смотри, там утки!|Look, there are ducks over there!|Schau mal, da sind Enten!
happy|И маленькие утята!|And little ducklings!|Und kleine Entenküken!
encouraging|Давай сядем на скамейку.|Let’s sit on the bench.|Setzen wir uns auf die Bank.

пойдём гулять|let’s go for a walk|lass uns spazieren gehen
пешком|on foot|zu Fuß
пешком или на велосипеде|on foot or by bike|zu Fuß oder mit dem Fahrrad
вдоль реки|along the river|am Fluss entlang
утки|ducks|Enten
сядем на скамейку|let’s sit on the bench|setzen wir uns auf die Bank`,
  ),
  scene(
    "free-weather",
    "Talking about the weather",
    "Über das Wetter reden",
    "Какая сегодня погода?",
    "woman",
    "man",
    `curious|Как там на улице?|What’s it like outside?|Wie ist es draußen?
happy|Солнечно, но ветер сильный.|It’s sunny but very windy.|Sonnig, aber sehr windig.
curious|А сколько градусов?|What’s the temperature?|Wie viel Grad sind es?
neutral|Всего десять.|Only ten.|Nur zehn.
thoughtful|Тогда возьму куртку.|I’ll take my jacket, then.|Dann nehme ich meine Jacke mit.
encouraging|И зонт, к вечеру обещают дождь.|And an umbrella, they’re expecting rain this evening.|Und einen Schirm, für heute Abend ist Regen angesagt.

на улице|outside|draußen
солнечно|sunny|sonnig
ветер сильный|it’s very windy|es ist sehr windig
сколько градусов|what’s the temperature|wie viel Grad sind es
возьму куртку|I’ll take my jacket|ich nehme meine Jacke mit
зонт|umbrella|Regenschirm`,
  ),
  scene(
    "free-sofa",
    "Just relaxing",
    "Einfach entspannen",
    "Просто отдыхаем",
    "partnerM",
    "partnerF",
    `curious|Что будем делать вечером?|What shall we do tonight?|Was machen wir heute Abend?
thoughtful|Давай просто отдохнём дома.|Let’s just relax at home.|Lass uns einfach zu Hause entspannen.
happy|Тогда я на диван!|I’m heading for the couch, then!|Dann ab aufs Sofa!
curious|Подвинешься чуть-чуть?|Could you move over a little?|Rutschst du ein bisschen?
encouraging|Конечно, вот тебе плед.|Of course, here’s a blanket for you.|Klar, hier ist eine Decke für dich.
happy|Как же уютно!|This is so cozy!|Ist das gemütlich!

вечером|in the evening|am Abend
просто отдохнём|let’s just relax|lass uns einfach entspannen
на диван|onto the couch|aufs Sofa
подвинешься|could you move over|rutschst du ein Stück
плед|blanket|Kuscheldecke
уютно|cozy|gemütlich`,
  ),
  scene(
    "free-guitar",
    "Playing guitar",
    "Gitarre spielen",
    "Играем на гитаре",
    "girl",
    "dad",
    `curious|Пап, можно взять твою гитару?|Dad, can I borrow your guitar?|Papa, kann ich deine Gitarre nehmen?
happy|Бери, она уже настроена.|Go ahead, it’s already in tune.|Nimm sie, sie ist schon gestimmt.
thoughtful|Покажешь мне один аккорд?|Can you show me a chord?|Zeigst du mir einen Akkord?
encouraging|Да, поставь палец вот сюда.|Yes, put your finger right here.|Ja, setz den Finger hierhin.
surprised|Ой, струна не звучит!|Oh, the string isn’t ringing!|Oh, die Saite klingt gar nicht!
encouraging|Попробуй ещё раз, чуть сильнее.|Try again, a little harder.|Versuch’s noch mal, etwas fester.

твою гитару|your guitar|deine Gitarre
уже настроена|already in tune|schon gestimmt
аккорд|chord|Akkord
палец|finger|Finger
струна|guitar string|Saite
чуть сильнее|a little harder|etwas fester`,
  ),
  scene(
    "free-piano",
    "At the piano",
    "Am Klavier",
    "За пианино",
    "boy",
    "mom",
    `curious|Мам, сыграем вместе на пианино?|Mom, shall we play the piano together?|Mama, spielen wir zusammen Klavier?
happy|Давай, ты играешь мелодию.|Sure, you play the melody.|Gern, du spielst die Melodie.
thoughtful|Я пока играю медленно.|I still play slowly.|Ich spiele noch langsam.
encouraging|Ничего, я подожду.|That’s okay, I’ll wait.|Schon gut, ich warte.
curious|С какой клавиши начать?|Which key should I start on?|Mit welcher Taste soll ich anfangen?
encouraging|Вот с этой белой клавиши.|Start on this white key here.|Mit dieser weißen Taste hier.

на пианино|on the piano|auf dem Klavier
сыграем вместе|let’s play together|spielen wir zusammen
мелодию|the melody|die Melodie
медленно|slowly|langsam
начать|to start|anfangen
с этой белой клавиши|on this white key|mit dieser weißen Taste`,
  ),
  scene(
    "free-tv",
    "Watching TV",
    "Fernsehen",
    "Смотрим телевизор",
    "woman",
    "man",
    `curious|Что сегодня по телевизору?|What’s on TV today?|Was läuft heute im Fernsehen?
happy|Новая серия нашего сериала.|A new episode of our show.|Eine neue Folge unserer Serie.
curious|А где пульт?|Where’s the remote?|Wo ist die Fernbedienung?
neutral|Под подушкой, слева.|Under the cushion, on the left.|Unter dem Kissen, links.
thoughtful|Включи субтитры, пожалуйста.|Turn on the subtitles, please.|Mach bitte die Untertitel an.
happy|Готово, как раз начинается!|Done, it’s just starting!|Fertig, es geht gerade los!

по телевизору|on TV|im Fernsehen
новая серия|a new episode|eine neue Folge
пульт|remote control|Fernbedienung
под подушкой|under the cushion|unter dem Kissen
включи субтитры|turn on the subtitles|mach die Untertitel an
начинается|it’s starting|es geht los`,
  ),
  scene(
    "free-radio",
    "Listening to the radio",
    "Radio hören",
    "Слушаем радио",
    "man",
    "woman",
    `curious|Включить радио?|Shall I turn on the radio?|Soll ich das Radio anmachen?
happy|Да, скоро новости.|Yes, the news is on soon.|Ja, gleich kommen die Nachrichten.
surprised|О, я знаю эту песню!|Oh, I know this song!|Oh, ich kenne dieses Lied!
curious|А кто поёт?|Who’s singing?|Wer singt da?
thoughtful|Не помню, сделай погромче.|I can’t remember, turn it up.|Ich weiß es nicht mehr, mach mal lauter.
happy|Слушай, какая красивая музыка!|Listen, what beautiful music!|Hör mal, was für schöne Musik!

включить радио|turn on the radio|das Radio anmachen
новости|the news|Nachrichten
эту песню|this song|dieses Lied
кто поёт|who’s singing|wer singt da
сделай погромче|turn it up|mach mal lauter
красивая музыка|beautiful music|schöne Musik`,
  ),
  scene(
    "free-dog",
    "Walking the dog",
    "Mit dem Hund raus",
    "Гуляем с собакой",
    "dad",
    "boy",
    `curious|Ты уже гулял с собакой?|Have you walked the dog yet?|Warst du schon mit dem Hund draußen?
neutral|Нет, ищу поводок.|No, I’m looking for the leash.|Nein, ich suche die Leine.
encouraging|Он висит у двери.|It’s hanging by the door.|Sie hängt an der Tür.
curious|Пойдёшь с нами?|Will you come with us?|Kommst du mit?
happy|Да, возьму мяч.|Yes, I’ll bring the ball.|Ja, ich nehme den Ball mit.
surprised|А он уже у собаки!|The dog’s already got it!|Den hat schon der Hund!

с собакой|with the dog|mit dem Hund
ищу|I’m looking for|ich suche
поводок|leash|Leine
у двери|by the door|an der Tür
с нами|with us|mit uns
мяч|ball|Ball`,
  ),
  scene(
    "free-guest",
    "Inviting friends over",
    "Freunde einladen",
    "Приглашаем в гости",
    "woman",
    "friend",
    `curious|Зайдёшь к нам в воскресенье?|Will you come over on Sunday?|Kommst du am Sonntag bei uns vorbei?
happy|С удовольствием, во сколько?|I’d love to, what time?|Sehr gern, um wie viel Uhr?
neutral|Часов в пять.|Around five.|So gegen fünf.
curious|Что принести?|What should I bring?|Was soll ich mitbringen?
thoughtful|Может, что-нибудь к чаю?|Maybe something to go with tea?|Vielleicht etwas zum Tee?
happy|Тогда испеку пирог!|I’ll bake a pie, then!|Dann backe ich einen Kuchen!

зайдёшь к нам|will you come over|kommst du bei uns vorbei
в воскресенье|on Sunday|am Sonntag
с удовольствием|I’d love to|sehr gern
часов в пять|around five|gegen fünf
что принести|what should I bring|was soll ich mitbringen
испеку пирог|I’ll bake a pie|ich backe einen Kuchen`,
  ),
]

export const errands = [
  scene(
    "town-clothes",
    "Trying on clothes",
    "Kleidung anprobieren",
    "В магазине одежды",
    "customer",
    "seller",
    `curious|Можно примерить эту рубашку?|Can I try on this shirt?|Kann ich dieses Hemd anprobieren?
encouraging|Конечно, примерочная справа.|Of course, the fitting room is on the right.|Natürlich, die Umkleide ist rechts.
thoughtful|Она мне немного мала.|It’s a little small for me.|Es ist mir etwas zu klein.
curious|Принести на размер больше?|Shall I get you a size up?|Soll ich eine Nummer größer holen?
happy|Да, лучше синюю.|Yes, preferably a blue one.|Ja, am liebsten ein blaues.
encouraging|Вот, попробуйте эту.|Here, try this one.|Hier, probieren Sie dieses an.

можно примерить|can I try it on|kann ich es anprobieren
рубашку|shirt|Hemd
примерочная|fitting room|Umkleidekabine
немного мала|a little too small|etwas zu klein
на размер больше|one size up|eine Nummer größer
синюю|a blue one|ein blaues`,
  ),
  scene(
    "town-post",
    "At the post office",
    "Auf der Post",
    "На почте",
    "customer",
    "clerk",
    `neutral|Я хочу отправить посылку.|I’d like to send a parcel.|Ich möchte ein Paket verschicken.
curious|В какой город?|To which city?|In welche Stadt?
neutral|В Казань, вот адрес.|To Kazan, here’s the address.|Nach Kasan, hier ist die Adresse.
thoughtful|А почтовый индекс есть?|Do you have the postal code?|Haben Sie die Postleitzahl?
happy|Да, внизу, под адресом.|Yes, at the bottom, below the address.|Ja, unten unter der Adresse.
encouraging|Всё верно, возьмите чек.|That’s all correct, here’s your receipt.|Alles richtig, hier ist Ihr Beleg.

отправить посылку|send a parcel|ein Paket verschicken
в какой город|to which city|in welche Stadt
вот адрес|here’s the address|hier ist die Adresse
почтовый индекс|postal code|Postleitzahl
внизу|at the bottom|unten
всё верно|that’s correct|alles richtig`,
  ),
  scene(
    "town-hair",
    "A haircut",
    "Beim Friseur",
    "В парикмахерской",
    "stylist",
    "customer",
    `curious|Как вас подстричь?|How would you like your hair cut?|Wie soll ich Ihnen die Haare schneiden?
neutral|Покороче, пожалуйста.|A bit shorter, please.|Etwas kürzer, bitte.
curious|Убрать два сантиметра?|Shall I take off two centimeters?|Soll ich zwei Zentimeter abschneiden?
thoughtful|Да, а чёлку не трогайте.|Yes, but leave the bangs alone.|Ja, aber bitte den Pony so lassen.
encouraging|Посмотрите в зеркало, так хорошо?|Look in the mirror, is that okay?|Schauen Sie in den Spiegel, passt es so?
happy|Да, мне очень нравится!|Yes, I love it!|Ja, das gefällt mir sehr!

подстричь|cut someone’s hair|die Haare schneiden
покороче|a bit shorter|etwas kürzer
два сантиметра|two centimeters|zwei Zentimeter
чёлку|bangs|Pony
в зеркало|in the mirror|in den Spiegel
мне очень нравится|I love it|das gefällt mir sehr`,
  ),
  scene(
    "town-work",
    "A quick question at work",
    "Eine Frage bei der Arbeit",
    "Вопрос по работе",
    "woman",
    "colleague",
    `curious|У тебя есть минутка?|Have you got a minute?|Hast du kurz Zeit?
happy|Да, что такое?|Yes, what’s up?|Ja, was gibt’s?
thoughtful|Не могу найти письмо от Анны.|I can’t find Anna’s email.|Ich finde Annas E-Mail nicht.
neutral|Сейчас перешлю тебе.|I’ll forward it to you now.|Ich leite sie dir gleich weiter.
surprised|Уже пришло, спасибо!|It’s already here, thanks!|Sie ist schon da, danke!
encouraging|Пожалуйста, до встречи на обеде.|You’re welcome, see you at lunch.|Gern, bis zum Mittagessen.

есть минутка|have you got a minute|hast du kurz Zeit
до встречи на обеде|see you at lunch|bis zum Mittagessen
не могу найти|I can’t find|ich finde es nicht
письмо от Анны|an email from Anna|eine E-Mail von Anna
перешлю тебе|I’ll forward it to you|ich leite es dir weiter
уже пришло|it’s already here|es ist schon da`,
  ),
  scene(
    "town-neighbor",
    "A favor for a neighbor",
    "Unter Nachbarn",
    "У соседей",
    "woman",
    "neighbor",
    `curious|Добрый вечер, вы завтра дома?|Good evening, will you be home tomorrow?|Guten Abend, sind Sie morgen zu Hause?
neutral|Да, до обеда.|Yes, until lunchtime.|Ja, bis zum Mittagessen.
thoughtful|Можете принять мою посылку?|Could you take in my parcel?|Könnten Sie mein Paket annehmen?
encouraging|Конечно, а когда вы вернётесь?|Of course, when will you be back?|Natürlich, wann kommen Sie zurück?
happy|Около шести, спасибо вам!|Around six, thank you!|Gegen sechs, vielen Dank!
happy|Тогда заходите после шести.|Then stop by after six.|Dann kommen Sie nach sechs vorbei.

добрый вечер|good evening|guten Abend
до обеда|until lunchtime|bis zum Mittagessen
принять мою посылку|take in my parcel|mein Paket annehmen
когда вы вернётесь|when will you be back|wann kommen Sie zurück
около шести|around six|gegen sechs
заходите|stop by|kommen Sie vorbei`,
  ),
  scene(
    "town-repeat",
    "Could you say that again?",
    "Noch einmal, bitte",
    "Повторите, пожалуйста",
    "learner",
    "woman",
    `thoughtful|Извините, я плохо говорю по-русски.|Sorry, I don’t speak Russian very well.|Entschuldigung, ich spreche nicht so gut Russisch.
encouraging|Ничего страшного, я вас понимаю.|That’s okay, I understand you.|Kein Problem, ich verstehe Sie.
curious|Можете повторить помедленнее?|Could you repeat that more slowly?|Können Sie das langsamer wiederholen?
neutral|Вход за углом.|The entrance is around the corner.|Der Eingang ist um die Ecke.
curious|Что значит «за углом»?|What does “around the corner” mean?|Was heißt „um die Ecke“?
encouraging|Видите дом? Поверните за ним.|See the building? Turn just past it.|Sehen Sie das Haus? Biegen Sie dahinter ab.

извините|excuse me|entschuldigen Sie
по-русски|in Russian|auf Russisch
я вас понимаю|I understand you|ich verstehe Sie
повторить помедленнее|repeat more slowly|langsamer wiederholen
вход|entrance|Eingang
за углом|around the corner|um die Ecke`,
  ),
]
