import { scene } from "./scene"

export const children = [
  scene(
    "kid-snack",
    "Hungry and thirsty",
    "Hunger und Durst",
    "Хочу есть и пить",
    "girl",
    "mom",
    `neutral|Мам, я хочу есть.|Mom, I’m hungry.|Mama, ich habe Hunger.
curious|Хочешь банан?|Would you like a banana?|Möchtest du eine Banane?
happy|Да, и пить хочу.|Yes, and I’m thirsty too.|Ja, und ich habe auch Durst.
curious|Тебе воды или сока?|Water or juice?|Wasser oder Saft?
neutral|Воды, пожалуйста.|Water, please.|Wasser, bitte.
encouraging|Держи, вот твоя кружка.|Here you go, here’s your mug.|Hier, das ist dein Becher.

я хочу есть|I’m hungry|ich habe Hunger
хочешь банан|would you like a banana|möchtest du eine Banane
пить хочу|I’m thirsty|ich habe Durst
воды|some water|etwas Wasser
держи|here you go or hold on to|hier bitte oder halte fest
твоя кружка|your mug|dein Becher`,
  ),
  scene(
    "kid-toilet",
    "I need the toilet",
    "Ich muss aufs Klo",
    "Мне нужно в туалет",
    "boy",
    "dad",
    `thoughtful|Пап, мне нужно в туалет.|Dad, I need the toilet.|Papa, ich muss aufs Klo.
curious|Можешь подождать?|Can you wait?|Kannst du warten?
sad|Нет, мне срочно!|No, I really need to go!|Nein, ich muss ganz dringend!
encouraging|Вон там туалет.|There’s a toilet over there.|Da drüben ist eine Toilette.
curious|Пойдёшь со мной?|Will you come with me?|Kommst du mit?
encouraging|Конечно, давай за руку.|Of course, take my hand.|Klar, gib mir die Hand.

мне нужно в туалет|I need the toilet|ich muss aufs Klo
можешь подождать|can you wait|kannst du warten
срочно|urgently|dringend
вон там|over there|da drüben
со мной|with me|mit mir
давай за руку|take my hand|gib mir die Hand`,
  ),
  scene(
    "kid-cold",
    "Cold hands",
    "Kalte Hände",
    "Руки замёрзли",
    "boy",
    "mom",
    `sad|Мам, мне холодно.|Mom, I’m cold.|Mama, mir ist kalt.
curious|Руки замёрзли?|Are your hands cold?|Sind deine Hände kalt?
thoughtful|Да, а где мои варежки?|Yes, where are my mittens?|Ja, wo sind meine Fäustlinge?
neutral|В кармане куртки.|In your jacket pocket.|In deiner Jackentasche.
surprised|Ой, тут только одна!|Oh, there’s only one here!|Oh, hier ist nur einer!
happy|А вторая у меня!|And I’ve got the other one!|Und den anderen habe ich!

мне холодно|I’m cold|mir ist kalt
руки замёрзли|my hands are cold|meine Hände sind kalt
мои варежки|my mittens|meine Fäustlinge
в кармане куртки|in the jacket pocket|in der Jackentasche
только одна|only one|nur einer
вторая|the second one|der zweite`,
  ),
  scene(
    "kid-tired",
    "Too tired to walk",
    "Zu müde zum Laufen",
    "Я устала",
    "girl",
    "dad",
    `sad|Папа, я устала.|Dad, I’m tired.|Papa, ich bin müde.
curious|Хочешь отдохнуть?|Do you want to rest?|Willst du dich ausruhen?
thoughtful|Возьми меня на руки, пожалуйста.|Pick me up, please.|Nimm mich bitte auf den Arm.
encouraging|Давай я тебя понесу.|Let me carry you.|Komm, ich trage dich.
curious|До дома ещё далеко?|Is it still a long way home?|Ist es noch weit bis nach Hause?
happy|Нет, уже близко.|No, we’re close now.|Nein, wir sind schon fast da.

я устала|I’m tired|ich bin müde
отдохнуть|to rest|sich ausruhen
возьми меня на руки|pick me up|nimm mich auf den Arm
я тебя понесу|I’ll carry you|ich trage dich
до дома|all the way home|bis nach Hause
уже близко|it’s close now|es ist schon nah`,
  ),
  scene(
    "kid-dark",
    "Scared of the dark",
    "Angst im Dunkeln",
    "Страшно в темноте",
    "boy",
    "dad",
    `sad|Папа, мне страшно.|Dad, I’m scared.|Papa, ich habe Angst.
curious|Чего ты боишься?|What are you afraid of?|Wovor hast du Angst?
thoughtful|Там кто-то есть за дверью.|There’s someone behind the door.|Da ist jemand hinter der Tür.
encouraging|Смотри, это наш кот.|Look, it’s our cat.|Schau, das ist unser Kater.
curious|Оставишь свет в коридоре?|Will you leave the hall light on?|Lässt du das Licht im Flur an?
encouraging|Да, я рядом.|Yes, I’m right here.|Ja, ich bin gleich hier.

мне страшно|I’m scared|ich habe Angst
чего ты боишься|what are you afraid of|wovor hast du Angst
за дверью|behind the door|hinter der Tür
наш кот|our cat|unser Kater
в коридоре|in the hallway|im Flur
я рядом|I’m right here|ich bin gleich hier`,
  ),
  scene(
    "kid-comfort",
    "Missing Grandma",
    "Oma fehlt mir",
    "Скучаю по бабушке",
    "girl",
    "mom",
    `sad|Мама, мне грустно.|Mom, I’m sad.|Mama, ich bin traurig.
curious|Хочешь обняться?|Do you want a hug?|Willst du eine Umarmung?
sad|Да, я скучаю по бабушке.|Yes, I miss Grandma.|Ja, ich vermisse Oma.
encouraging|Давай ей позвоним.|Let’s call her.|Rufen wir sie doch an.
surprised|Прямо сейчас?|Right now?|Jetzt gleich?
happy|Да, она уже дома.|Yes, she’s home already.|Ja, sie ist schon zu Hause.

мне грустно|I’m sad|ich bin traurig
хочешь обняться|do you want a hug|willst du eine Umarmung
я скучаю по бабушке|I miss Grandma|ich vermisse Oma
давай ей позвоним|let’s call her|rufen wir sie doch an
прямо сейчас|right now|jetzt gleich
уже дома|already home|schon zu Hause`,
  ),
  scene(
    "kid-blocks",
    "Building a tower",
    "Einen Turm bauen",
    "Строим башню",
    "girl",
    "dad",
    `curious|Пап, поиграем вместе?|Dad, can we play together?|Papa, spielen wir zusammen?
happy|Давай построим башню!|Let’s build a tower!|Bauen wir einen Turm!
neutral|Дай мне красный кубик.|Give me the red block.|Gib mir den roten Bauklotz.
curious|А синий куда поставить?|Where should I put the blue one?|Und wo soll der blaue hin?
happy|Сюда, на самый верх!|Here, right on top!|Hierhin, ganz nach oben!
surprised|Ух ты, какая высокая!|Wow, look how tall it is!|Wow, ist der hoch!

поиграем вместе|shall we play together|spielen wir zusammen
построим башню|let’s build a tower|bauen wir einen Turm
дай мне|give me|gib mir
красный кубик|red block|roter Bauklotz
на самый верх|right on top|ganz nach oben
ух ты|wow|wow`,
  ),
  scene(
    "kid-fall",
    "A fall on the playground",
    "Sturz auf dem Spielplatz",
    "На площадке",
    "boy",
    "mom",
    `sad|Мам, я упал!|Mom, I fell!|Mama, ich bin hingefallen!
curious|Где болит?|Where does it hurt?|Wo tut es weh?
sad|Вот тут, колено.|Right here, my knee.|Hier, am Knie.
thoughtful|Можно посмотреть?|Can I have a look?|Darf ich mal schauen?
neutral|Да, только осторожно.|Yes, just be careful.|Ja, aber sei vorsichtig.
encouraging|Хорошо, я буду осторожна.|Okay, I’ll be careful.|Gut, ich passe auf.

я упал|I fell|ich bin hingefallen
где болит|where does it hurt|wo tut es weh
вот тут|right here|genau hier
колено|knee|Knie
можно посмотреть|can I have a look|darf ich mal schauen
только осторожно|just be careful|aber sei vorsichtig`,
  ),
  scene(
    "kid-school",
    "After school",
    "Nach der Schule",
    "После школы",
    "dad",
    "girl",
    `curious|Как прошёл день в школе?|How was your day at school?|Wie war dein Tag in der Schule?
happy|Хорошо, мы сегодня рисовали.|Good, we drew pictures today.|Gut, wir haben heute gemalt.
curious|А что ты нарисовала?|What did you draw?|Was hast du gemalt?
happy|Наш дом и наш сад.|Our house and our garden.|Unser Haus und unseren Garten.
surprised|А это я на велосипеде?|And is that me on a bike?|Und bin ich das auf dem Fahrrad?
happy|Да, а рядом мама!|Yes, and that’s Mom next to you!|Ja, und daneben ist Mama!

как прошёл день|how was your day|wie war dein Tag
в школе|at school|in der Schule
рисовали|drew pictures|haben gemalt
наш дом|our house|unser Haus
наш сад|our garden|unser Garten
на велосипеде|on a bike|auf dem Fahrrad`,
  ),
  scene(
    "kid-sorry",
    "Saying sorry",
    "Sich entschuldigen",
    "Прости меня",
    "boy",
    "dad",
    `sad|Папа, прости меня.|Dad, I’m sorry.|Papa, es tut mir leid.
curious|Что случилось?|What happened?|Was ist passiert?
sad|Я разбил твою чашку.|I broke your cup.|Ich habe deine Tasse kaputtgemacht.
thoughtful|Ты не порезался?|Did you cut yourself?|Hast du dich geschnitten?
neutral|Нет, я нечаянно.|No, it was an accident.|Nein, das war keine Absicht.
encouraging|Ничего, я сам уберу.|It’s okay, I’ll clean it up.|Schon gut, ich räume das selbst weg.

прости меня|I’m sorry|es tut mir leid
что случилось|what happened|was ist passiert
я разбил твою чашку|I broke your cup|ich habe deine Tasse kaputtgemacht
твою чашку|your cup|deine Tasse
нечаянно|by accident|aus Versehen
я сам уберу|I’ll clean it up myself|ich räume das selbst weg`,
  ),
  scene(
    "kid-boundary",
    "Please stop",
    "Hör bitte auf",
    "Перестань, пожалуйста",
    "girl",
    "mom",
    `neutral|Мам, не щекочи меня!|Mom, don’t tickle me!|Mama, kitzel mich nicht!
thoughtful|Хорошо, я больше не буду.|Okay, I won’t do it again.|Gut, das mache ich nicht mehr.
neutral|Мне это не нравится.|I don’t like it.|Das mag ich nicht.
encouraging|Спасибо, что сказала.|Thanks for telling me.|Danke, dass du es mir sagst.
curious|Давай лучше почитаем?|Can we read instead?|Lesen wir lieber was?
happy|Давай, выбирай книжку.|Sure, pick a book.|Klar, such dir ein Buch aus.

не щекочи меня|don’t tickle me|kitzel mich nicht
я больше не буду|I won’t do it again|das mache ich nicht mehr
мне это не нравится|I don’t like it|das mag ich nicht
спасибо, что сказала|thanks for telling me|danke, dass du es mir sagst
давай лучше почитаем|let’s read instead|lesen wir lieber was
выбирай книжку|pick a book|such dir ein Buch aus`,
  ),
  scene(
    "kid-bedtime",
    "One more story",
    "Noch eine Geschichte",
    "Ещё одну сказку",
    "mom",
    "boy",
    `encouraging|Пора спать, малыш.|Time for bed, sweetie.|Zeit fürs Bett, mein Schatz.
curious|Мам, можно ещё одну сказку?|Mom, can I have one more story?|Mama, darf ich noch ein Märchen hören?
happy|Ладно, но только короткую.|All right, but just a short one.|Na gut, aber nur ein kurzes.
happy|Тогда про зайца!|Then the one about the rabbit!|Dann das mit dem Hasen!
encouraging|Хорошо, ложись под одеяло.|Okay, get under the covers.|Gut, kuschel dich unter die Decke.
thoughtful|Посиди со мной немного.|Stay with me for a bit.|Bleib noch ein bisschen bei mir.

пора спать|time for bed|Zeit fürs Bett
ещё одну сказку|one more story|noch ein Märchen
ладно|all right|na gut
про зайца|about the rabbit|über den Hasen
под одеяло|under the covers|unter die Decke
посиди со мной|stay with me|bleib bei mir`,
  ),
  scene(
    "kid-outside",
    "Can I go outside?",
    "Darf ich raus?",
    "Можно во двор?",
    "girl",
    "dad",
    `curious|Папа, можно во двор?|Dad, can I go out to the courtyard?|Papa, darf ich in den Hof?
curious|А кто там играет?|Who’s playing out there?|Wer spielt denn da?
happy|Лена и её брат.|Lena and her brother.|Lena und ihr Bruder.
encouraging|Хорошо, только надень шапку.|Okay, just put your hat on.|Gut, aber setz deine Mütze auf.
curious|А когда домой?|When should I come home?|Wann soll ich nach Hause kommen?
neutral|Приходи к шести.|Be home by six.|Komm bis sechs nach Hause.

можно во двор|can I go out to the courtyard|darf ich in den Hof
кто там играет|who’s playing out there|wer spielt denn da
её брат|her brother|ihr Bruder
надень шапку|put your hat on|setz deine Mütze auf
когда домой|when should I come home|wann soll ich nach Hause kommen
к шести|by six|bis sechs`,
  ),
  scene(
    "kid-angry",
    "Taking turns",
    "Sich abwechseln",
    "По очереди",
    "boy",
    "mom",
    `sad|Мам, я злюсь!|Mom, I’m angry!|Mama, ich bin wütend!
curious|Что такое?|What’s wrong?|Was ist denn los?
sad|Маша взяла мою машинку!|Masha took my toy car!|Mascha hat mein Spielzeugauto genommen!
thoughtful|А если играть по очереди?|How about taking turns?|Wie wäre es, wenn ihr euch abwechselt?
curious|Можно я первый?|Can I go first?|Darf ich anfangen?
encouraging|Спроси у Маши.|Ask Masha.|Frag Mascha.

я злюсь|I’m angry|ich bin wütend
что такое|what’s wrong|was ist denn los
мою машинку|my toy car|mein Spielzeugauto
по очереди|taking turns|abwechselnd
можно я первый|can I go first|darf ich anfangen
спроси|ask|frag`,
  ),
]

export const teens = [
  scene(
    "teen-maths",
    "Stuck on homework",
    "Bei den Hausaufgaben feststecken",
    "Не могу решить задачу",
    "teenBoy",
    "dad",
    `thoughtful|Пап, поможешь с математикой?|Dad, can you help me with math?|Papa, hilfst du mir bei Mathe?
curious|Что не получается?|What are you stuck on?|Wo kommst du nicht weiter?
sad|Не могу решить последнюю задачу.|I can’t solve the last problem.|Ich kriege die letzte Aufgabe nicht hin.
encouraging|Давай прочитаем её вместе.|Let’s read it together.|Lesen wir sie zusammen.
surprised|А, тут надо делить!|Oh, I need to divide here!|Ach, hier muss ich teilen!
happy|Точно, теперь попробуй сам.|Exactly, now try it on your own.|Genau, jetzt probier es selbst.

поможешь с математикой|can you help me with math|hilfst du mir bei Mathe
что не получается|what are you stuck on|wo kommst du nicht weiter
не могу решить|I can’t solve it|ich kriege es nicht gelöst
последнюю задачу|the last problem|die letzte Aufgabe
надо делить|you need to divide|man muss teilen
попробуй сам|try it on your own|probier es selbst`,
  ),
  scene(
    "teen-test",
    "Nervous about a test",
    "Angst vor der Klassenarbeit",
    "Перед контрольной",
    "teenGirl",
    "mom",
    `thoughtful|Мам, завтра контрольная.|Mom, I have a test tomorrow.|Mama, morgen schreiben wir eine Arbeit.
curious|По истории?|In history?|In Geschichte?
sad|Да, я очень волнуюсь.|Yes, I’m really nervous.|Ja, ich bin total nervös.
encouraging|Хочешь, я тебя проверю?|Want me to quiz you?|Soll ich dich abfragen?
neutral|Да, только не по датам.|Yes, just skip the dates.|Ja, aber lass die Jahreszahlen weg.
curious|Тогда кто основал Петербург?|Then who founded Saint Petersburg?|Wer hat dann Sankt Petersburg gegründet?

завтра контрольная|there’s a test tomorrow|morgen schreiben wir eine Arbeit
по истории|in history|in Geschichte
я очень волнуюсь|I’m really nervous|ich bin total nervös
я тебя проверю|I’ll quiz you|ich frage dich ab
по датам|on the dates|zu den Jahreszahlen
кто основал Петербург|who founded Saint Petersburg|wer hat Sankt Petersburg gegründet`,
  ),
  scene(
    "teen-phone",
    "My phone’s dying",
    "Mein Akku ist fast leer",
    "Телефон садится",
    "teenBoy",
    "friend",
    `curious|У тебя есть зарядка?|Do you have a charger?|Hast du ein Ladegerät?
neutral|Да, в рюкзаке.|Yes, in my backpack.|Ja, im Rucksack.
thoughtful|Дашь на минутку?|Can I borrow it for a minute?|Leihst du es mir kurz?
curious|Конечно, телефон садится?|Sure, is your phone dying?|Klar, ist dein Akku fast leer?
sad|Да, осталось два процента.|Yes, I’m down to two percent.|Ja, noch zwei Prozent.
encouraging|Тогда садись тут, рядом розетка.|Then sit here, there’s an outlet nearby.|Dann setz dich hierhin, hier ist eine Steckdose.

зарядка|charger|Ladegerät
в рюкзаке|in the backpack|im Rucksack
дашь на минутку|can I borrow it for a minute|leihst du es mir kurz
телефон садится|my phone’s dying|mein Akku ist fast leer
два процента|two percent|zwei Prozent
розетка|power outlet|Steckdose`,
  ),
  scene(
    "teen-plans",
    "Meeting after school",
    "Treffen nach der Schule",
    "Встреча после уроков",
    "teenGirl",
    "teenBoy",
    `curious|Ты свободен после уроков?|Are you free after school?|Hast du nach der Schule Zeit?
thoughtful|До пяти, а что?|Until five, why?|Bis fünf, wieso?
happy|Пойдём за пиццей?|Want to go get pizza?|Wollen wir Pizza holen?
curious|Давай, а где встретимся?|Sure, where should we meet?|Gerne, wo treffen wir uns?
neutral|У входа в три.|At the entrance at three.|Um drei am Eingang.
happy|Договорились, напиши мне!|Sounds good, text me!|Abgemacht, schreib mir!

ты свободен|are you free|hast du Zeit
после уроков|after school|nach der Schule
до пяти|until five|bis fünf
где встретимся|where should we meet|wo treffen wir uns
у входа|at the entrance|am Eingang
напиши мне|text me|schreib mir`,
  ),
  scene(
    "teen-dance",
    "Trying a dance class",
    "Tanzen ausprobieren",
    "Хочу на танцы",
    "teenGirl",
    "dad",
    `happy|Пап, я хочу на танцы!|Dad, I want to take dance classes!|Papa, ich will zum Tanzen!
curious|А когда занятия?|When are the classes?|Wann ist der Unterricht?
neutral|По средам и по пятницам.|On Wednesdays and Fridays.|Mittwochs und freitags.
thoughtful|А как же плавание?|What about swimming?|Und was ist mit Schwimmen?
encouraging|Плавание теперь по вторникам.|Swimming is on Tuesdays now.|Schwimmen ist jetzt dienstags.
happy|Тогда давай запишемся!|Then let’s get you signed up!|Dann melden wir dich an!

я хочу на танцы|I want to take dance classes|ich will zum Tanzen
когда занятия|when are the classes|wann ist der Unterricht
по средам|on Wednesdays|mittwochs
по пятницам|on Fridays|freitags
плавание|swimming|Schwimmen
по вторникам|on Tuesdays|dienstags`,
  ),
  scene(
    "teen-game",
    "One more game",
    "Noch eine Runde",
    "Ещё одна игра",
    "mom",
    "teenBoy",
    `neutral|Уже поздно, выключай компьютер.|It’s late, turn off the computer.|Es ist schon spät, mach den Computer aus.
curious|Можно ещё одну игру?|Can I play one more game?|Darf ich noch eine Runde spielen?
thoughtful|А ты завтра во сколько встаёшь?|What time are you getting up tomorrow?|Um wie viel Uhr stehst du morgen auf?
neutral|В семь, как обычно.|At seven, as usual.|Um sieben, wie immer.
encouraging|Тогда давай ещё десять минут.|Then let’s make it ten more minutes.|Dann noch zehn Minuten.
happy|Хорошо, я поставлю таймер.|Okay, I’ll set a timer.|Gut, ich stelle mir einen Timer.

уже поздно|it’s late|es ist schon spät
выключай компьютер|turn off the computer|mach den Computer aus
ещё одну игру|one more game|noch eine Runde
во сколько встаёшь|what time are you getting up|um wie viel Uhr stehst du auf
как обычно|as usual|wie immer
ещё десять минут|ten more minutes|noch zehn Minuten`,
  ),
  scene(
    "teen-crush",
    "I like someone",
    "Ich mag da jemanden",
    "Мне нравится Дима",
    "teenGirl",
    "mom",
    `thoughtful|Мам, можно по секрету?|Mom, can I tell you a secret?|Mama, darf ich dir ein Geheimnis verraten?
encouraging|Конечно, я слушаю.|Of course, I’m listening.|Natürlich, ich höre zu.
happy|Мне нравится Дима.|I like Dima.|Ich mag Dima.
curious|Из твоего класса?|The one in your class?|Der aus deiner Klasse?
thoughtful|Да, но я стесняюсь с ним говорить.|Yes, but I’m too shy to talk to him.|Ja, aber ich traue mich nicht, mit ihm zu reden.
encouraging|Может, просто скажешь ему привет?|Maybe just say hi to him?|Sag ihm doch einfach mal Hallo!

можно по секрету|can I tell you a secret|darf ich dir ein Geheimnis verraten
я слушаю|I’m listening|ich höre zu
мне нравится Дима|I like Dima|ich mag Dima
из твоего класса|from your class|aus deiner Klasse
я стесняюсь|I’m shy|ich bin schüchtern
с ним говорить|to talk to him|mit ihm reden`,
  ),
  scene(
    "teen-friends",
    "Making up with a friend",
    "Sich wieder vertragen",
    "Давай помиримся",
    "teenBoy",
    "teenGirl",
    `thoughtful|Ты на меня обиделась?|Are you upset with me?|Bist du sauer auf mich?
sad|Да, ты вчера не пришёл.|Yes, you didn’t show up yesterday.|Ja, du bist gestern nicht gekommen.
sad|Извини, я забыл про встречу.|Sorry, I forgot we were meeting.|Tut mir leid, ich habe unser Treffen vergessen.
neutral|Я ждала полчаса.|I waited half an hour.|Ich habe eine halbe Stunde gewartet.
encouraging|Давай помиримся?|Can we make up?|Vertragen wir uns wieder?
thoughtful|Давай, но в следующий раз позвони.|Okay, but call me next time.|Gut, aber ruf nächstes Mal an.

ты на меня обиделась|are you upset with me|bist du sauer auf mich
ты вчера не пришёл|you didn’t show up yesterday|du bist gestern nicht gekommen
извини|sorry|tut mir leid
я ждала полчаса|I waited half an hour|ich habe eine halbe Stunde gewartet
давай помиримся|let’s make up|vertragen wir uns wieder
в следующий раз|next time|nächstes Mal`,
  ),
  scene(
    "teen-privacy",
    "Before posting a photo",
    "Vor dem Posten eines Fotos",
    "Фото в чате",
    "teenGirl",
    "friend",
    `happy|Смотри, какое классное фото!|Look, what a great photo!|Schau mal, was für ein tolles Foto!
curious|Можно отправить его в общий чат?|Can I send it to the group chat?|Darf ich es in den Gruppenchat schicken?
thoughtful|Лучше не надо.|I’d rather you didn’t.|Lieber nicht.
curious|Тебе не нравится?|Don’t you like it?|Gefällt es dir nicht?
neutral|Нравится, но это личное.|I do, but it’s private.|Doch, aber das ist privat.
encouraging|Ладно, никому не покажу.|Okay, I won’t show anyone.|Okay, ich zeige es niemandem.

классное фото|great photo|tolles Foto
можно отправить|can I send it|darf ich es schicken
в общий чат|to the group chat|in den Gruppenchat
лучше не надо|I’d rather you didn’t|lieber nicht
это личное|it’s private|das ist privat
никому не покажу|I won’t show anyone|ich zeige es niemandem`,
  ),
  scene(
    "teen-money",
    "Saving up",
    "Auf etwas sparen",
    "Коплю на наушники",
    "dad",
    "teenBoy",
    `curious|На что ты копишь?|What are you saving up for?|Worauf sparst du?
happy|На новые наушники.|For new headphones.|Auf neue Kopfhörer.
curious|Сколько ещё не хватает?|How much more do you need?|Wie viel fehlt dir noch?
thoughtful|Пятьсот рублей.|Five hundred rubles.|Fünfhundert Rubel.
encouraging|Хочешь карманные деньги сегодня?|Would you like your pocket money today?|Willst du dein Taschengeld heute haben?
happy|Да, тогда как раз хватит!|Yes, then I’ll have just enough!|Ja, dann reicht es genau!

на что ты копишь|what are you saving up for|worauf sparst du
на новые наушники|for new headphones|auf neue Kopfhörer
сколько ещё не хватает|how much more do you need|wie viel fehlt dir noch
пятьсот|five hundred|fünfhundert
карманные деньги|pocket money|Taschengeld
как раз хватит|it’ll be just enough|es reicht genau`,
  ),
]
