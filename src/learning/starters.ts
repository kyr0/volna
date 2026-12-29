import { scene } from "./scene"

export const starters = [
  scene(
    "cafe",
    "At the café",
    "Im Café",
    "В кафе",
    "waiter",
    "guest",
    `happy|Доброе утро!|Good morning!|Guten Morgen!
curious|Можно меню, пожалуйста?|Could I have the menu, please?|Die Speisekarte, bitte.
encouraging|Конечно, вот меню.|Of course, here’s the menu.|Natürlich, hier ist die Speisekarte.
happy|Мне капучино, пожалуйста.|A cappuccino for me, please.|Einen Cappuccino, bitte.
curious|С собой или здесь?|To go or for here?|Zum Mitnehmen oder hier?
happy|Здесь, спасибо!|For here, thank you!|Hier, danke!

доброе утро|good morning|guten Morgen
можно|may I|darf ich
меню|menu|Speisekarte
пожалуйста|please or you’re welcome|bitte oder gern geschehen
с собой|to go|zum Mitnehmen
здесь|here|hier`,
  ),
  scene(
    "hello",
    "Meeting someone",
    "Kennenlernen",
    "Знакомство",
    "anya",
    "learner",
    `happy|Привет, я Аня!|Hi, I’m Anya!|Hallo, ich bin Anja!
encouraging|Очень приятно!|Nice to meet you!|Freut mich sehr!
curious|Откуда ты?|Where are you from?|Woher kommst du?
neutral|Я из Германии.|I’m from Germany.|Ich komme aus Deutschland.
surprised|О, я тоже говорю по-немецки!|Oh, I speak German too!|Oh, ich spreche auch Deutsch!
happy|А я учу русский язык.|And I’m learning Russian.|Und ich lerne Russisch.

привет|hi|hallo
очень приятно|nice to meet you|freut mich sehr
откуда|from where|woher
тоже|too|auch
по-немецки|in German|auf Deutsch
я учу|I’m learning|ich lerne`,
  ),
  scene(
    "metro",
    "Finding the metro",
    "Zur U-Bahn",
    "Где метро?",
    "man",
    "woman",
    `curious|Вам помочь?|Can I help you?|Kann ich Ihnen helfen?
thoughtful|Да, где здесь метро?|Yes, where’s the metro?|Ja, wo ist hier die U-Bahn?
encouraging|Идите прямо до парка.|Go straight to the park.|Gehen Sie geradeaus bis zum Park.
curious|А потом направо?|And then to the right?|Und dann nach rechts?
thoughtful|Нет, налево, к мосту.|No, left, toward the bridge.|Nein, nach links zur Brücke.
happy|Большое спасибо!|Thank you very much!|Vielen Dank!

помочь|to help|helfen
метро|metro|U-Bahn
прямо|straight ahead or right now|geradeaus oder direkt
направо|to the right|nach rechts
налево|to the left|nach links
мост|bridge|Brücke`,
  ),
  scene(
    "market",
    "At the market",
    "Auf dem Markt",
    "На рынке",
    "seller",
    "customer",
    `encouraging|Попробуйте яблоко!|Try an apple!|Probieren Sie einen Apfel!
surprised|Какое сладкое!|It’s so sweet!|Das ist aber süß!
curious|Сколько вам взвесить?|How much would you like?|Wie viel soll ich Ihnen abwiegen?
neutral|Один килограмм, пожалуйста.|One kilogram, please.|Ein Kilo, bitte.
happy|С вас двести рублей.|That’s two hundred rubles.|Das macht zweihundert Rubel.
curious|Можно оплатить картой?|Can I pay by card?|Kann ich mit Karte zahlen?

яблоко|apple|Apfel
сладкий|sweet|süß
сколько|how much or how many|wie viel oder wie viele
двести|two hundred|zweihundert
рубль|ruble|Rubel
оплатить картой|pay by card|mit Karte zahlen`,
  ),
  scene(
    "weather",
    "Weekend plans",
    "Wochenendpläne",
    "Планы на выходные",
    "woman",
    "man",
    `curious|Пойдём завтра в парк?|Shall we go to the park tomorrow?|Gehen wir morgen in den Park?
sad|Завтра будет дождь.|It’s going to rain tomorrow.|Morgen soll es regnen.
sad|Как жаль!|What a pity!|Wie schade!
thoughtful|Может, сходим в музей?|How about going to a museum?|Wie wäre es mit einem Museumsbesuch?
happy|Отличная идея!|Great idea!|Tolle Idee!
happy|Тогда до завтра!|See you tomorrow then!|Dann bis morgen!

завтра|tomorrow|morgen
парк|park|Park
дождь|rain|Regen
как жаль|what a pity|wie schade
музей|museum|Museum
до завтра|see you tomorrow|bis morgen`,
  ),
  scene(
    "station",
    "Buying a ticket",
    "Eine Fahrkarte kaufen",
    "На вокзале",
    "clerk",
    "traveler",
    `curious|Куда вы едете?|Where are you going?|Wohin fahren Sie?
neutral|Мне билет до Москвы.|A ticket to Moscow, please.|Eine Fahrkarte nach Moskau, bitte.
curious|На сегодня или на завтра?|For today or tomorrow?|Für heute oder morgen?
thoughtful|На сегодня, если можно.|Today, if possible.|Für heute, wenn möglich.
surprised|Есть место у окна!|There’s a window seat!|Es gibt noch einen Fensterplatz!
happy|Прекрасно, я беру!|Perfect, I’ll take it!|Perfekt, den nehme ich!

куда|where to|wohin
билет|ticket|Fahrkarte
сегодня|today|heute
место|seat|Platz
у окна|by the window|am Fenster
я беру|I’ll take it|ich nehme es`,
  ),
]
