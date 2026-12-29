import { scene } from "./scene"

export const home = [
  scene(
    "home-wake",
    "Time to get up",
    "Zeit zum Aufstehen",
    "Пора вставать",
    "man",
    "woman",
    `encouraging|Доброе утро, пора вставать!|Morning, time to get up!|Guten Morgen, Zeit zum Aufstehen!
curious|Уже семь часов?|Is it seven already?|Ist es schon sieben?
neutral|Да, будильник уже звонил.|Yes, the alarm already went off.|Ja, der Wecker hat schon geklingelt.
thoughtful|Ещё пять минут, ладно?|Five more minutes, okay?|Noch fünf Minuten, ja?
curious|А если мы опоздаем?|What if we’re late?|Und wenn wir zu spät kommen?
happy|Всё, я встаю!|Okay, I’m getting up!|Gut, ich stehe auf!

пора вставать|time to get up|Zeit zum Aufstehen
семь часов|seven o’clock|sieben Uhr
будильник|alarm clock|Wecker
ещё пять минут|five more minutes|noch fünf Minuten
мы опоздаем|we’ll be late|wir kommen zu spät
я встаю|I’m getting up|ich stehe auf`,
  ),
  scene(
    "home-dress",
    "Getting dressed",
    "Anziehen",
    "Одеваемся",
    "boy",
    "mom",
    `curious|Мам, что мне надеть?|Mom, what should I wear?|Mama, was soll ich anziehen?
thoughtful|Надень джинсы и свитер.|Put on jeans and a sweater.|Zieh eine Jeans und einen Pullover an.
sad|Мой свитер колется.|My sweater is itchy.|Mein Pullover kratzt.
encouraging|Тогда возьми толстовку.|Then take your sweatshirt.|Dann nimm dein Sweatshirt.
curious|А где мои носки?|And where are my socks?|Und wo sind meine Socken?
neutral|В верхнем ящике.|In the top drawer.|In der obersten Schublade.

что мне надеть|what should I wear|was soll ich anziehen
джинсы|jeans|Jeans
свитер|sweater|Pullover
возьми толстовку|take your sweatshirt|nimm dein Sweatshirt
мои носки|my socks|meine Socken
в верхнем ящике|in the top drawer|in der obersten Schublade`,
  ),
  scene(
    "home-hands",
    "Washing hands",
    "Hände waschen",
    "Моем руки",
    "dad",
    "girl",
    `encouraging|Давай помоем руки.|Let’s wash our hands.|Komm, wir waschen uns die Hände.
curious|Пап, где мыло?|Dad, where’s the soap?|Papa, wo ist die Seife?
neutral|Слева от крана.|To the left of the tap.|Links vom Wasserhahn.
surprised|Ой, вода холодная!|Oh, the water’s cold!|Oh, das Wasser ist kalt!
encouraging|Сейчас пойдёт тёплая.|It’ll get warm in a moment.|Gleich kommt warmes Wasser.
happy|Ага, теперь хорошо!|Yeah, that’s better!|Ja, jetzt ist es gut!

помоем руки|let’s wash our hands|waschen wir uns die Hände
мыло|soap|Seife
слева от крана|to the left of the tap|links vom Wasserhahn
вода|water|Wasser
холодная|cold|kalt
тёплая|warm|warm`,
  ),
  scene(
    "home-teeth",
    "Brushing your teeth",
    "Zähne putzen",
    "Чистим зубы",
    "girl",
    "mom",
    `curious|Мам, это моя зубная щётка?|Mom, is this my toothbrush?|Mama, ist das meine Zahnbürste?
neutral|Нет, твоя синяя.|No, yours is blue.|Nein, deine ist blau.
surprised|Ой, а паста кончилась!|Oh, we’re out of toothpaste!|Oh, die Zahnpasta ist alle!
encouraging|Вот новый тюбик.|Here’s a new tube.|Hier ist eine neue Tube.
curious|Мы вместе чистим зубы?|Are we brushing our teeth together?|Putzen wir zusammen Zähne?
happy|Конечно, давай вместе!|Sure, let’s do it together!|Klar, machen wir das zusammen!

зубная щётка|toothbrush|Zahnbürste
твоя|yours|deine
синяя|blue|blau
паста кончилась|we’re out of toothpaste|die Zahnpasta ist alle
новый тюбик|a new tube|eine neue Tube
чистим зубы|we’re brushing our teeth|wir putzen Zähne`,
  ),
  scene(
    "home-shower",
    "Taking a shower",
    "Duschen",
    "В душ",
    "woman",
    "man",
    `curious|Ты сейчас в душ?|Are you taking a shower now?|Gehst du jetzt duschen?
neutral|Да, я быстро.|Yes, I’ll be quick.|Ja, ich beeile mich.
thoughtful|Мне тоже надо помыть голову.|I need to wash my hair too.|Ich muss mir auch die Haare waschen.
curious|А шампунь ещё есть?|Is there any shampoo left?|Ist noch Shampoo da?
neutral|Да, на полке за гелем для душа.|Yes, on the shelf behind the shower gel.|Ja, im Regal hinter dem Duschgel.
happy|Вижу, спасибо!|I see it, thanks!|Ich sehe es, danke!

в душ|to the shower|unter die Dusche
я быстро|I’ll be quick|ich beeile mich
помыть голову|wash my hair|mir die Haare waschen
шампунь|shampoo|Shampoo
на полке|on the shelf|im Regal
за гелем для душа|behind the shower gel|hinter dem Duschgel`,
  ),
  scene(
    "home-bath",
    "Bath time",
    "Badezeit",
    "Пора купаться",
    "mom",
    "boy",
    `happy|Ванна готова!|Your bath is ready!|Das Bad ist fertig!
curious|А можно пену?|Can I have bubbles?|Kann ich Badeschaum haben?
encouraging|Конечно, только немного.|Sure, just a little.|Klar, aber nur ein bisschen.
curious|Где моя утка?|Where’s my duck?|Wo ist meine Ente?
surprised|Смотри, она под полотенцем!|Look, it’s under the towel!|Schau mal, sie ist unter dem Handtuch!
happy|Ура, будем плавать!|Hooray, let’s swim!|Hurra, wir gehen schwimmen!

ванна готова|your bath is ready|das Bad ist fertig
можно пену|can I have bubbles|kann ich Badeschaum haben
только немного|just a little|nur ein bisschen
моя утка|my duck|meine Ente
под полотенцем|under the towel|unter dem Handtuch
плавать|swim|schwimmen`,
  ),
  scene(
    "home-laundry",
    "Doing laundry",
    "Wäsche waschen",
    "Стирка",
    "man",
    "woman",
    `curious|Ты сегодня стираешь?|Are you doing laundry today?|Wäschst du heute Wäsche?
neutral|Да, пока только белое.|Yes, just whites for now.|Ja, erst mal nur Weißes.
thoughtful|У меня есть белая рубашка.|I’ve got a white shirt.|Ich habe ein weißes Hemd.
encouraging|Положи её в машинку.|Put it in the washing machine.|Leg es in die Waschmaschine.
curious|А потом я развешу бельё, хорошо?|I’ll hang up the laundry after that, okay?|Danach hänge ich die Wäsche auf, ja?
happy|Отлично, спасибо!|Great, thanks!|Prima, danke!

стираешь|you’re doing laundry|du wäschst Wäsche
только белое|just whites|nur Weißes
белая рубашка|white shirt|weißes Hemd
положи|put it|leg es hin
в машинку|into the washing machine|in die Waschmaschine
я развешу бельё|I’ll hang up the laundry|ich hänge die Wäsche auf`,
  ),
  scene(
    "home-clean",
    "Cleaning the flat",
    "Die Wohnung putzen",
    "Уборка квартиры",
    "woman",
    "man",
    `encouraging|Давай уберём квартиру.|Let’s clean the flat.|Lass uns die Wohnung putzen.
happy|Давай, я пропылесошу.|Sure, I’ll vacuum.|Gerne, ich sauge Staub.
neutral|А я вытру пыль.|And I’ll do the dusting.|Und ich wische Staub.
curious|Пол тоже помоем?|Shall we mop the floor too?|Wischen wir auch den Boden?
thoughtful|Да, но только на кухне.|Yes, but only in the kitchen.|Ja, aber nur in der Küche.
neutral|Тогда я принесу ведро.|Then I’ll get the bucket.|Dann hole ich den Eimer.

уберём квартиру|let’s clean the flat|putzen wir die Wohnung
я пропылесошу|I’ll vacuum|ich sauge Staub
я вытру пыль|I’ll do the dusting|ich wische Staub
пол|floor|Boden
на кухне|in the kitchen|in der Küche
ведро|bucket|Eimer`,
  ),
  scene(
    "home-tidy",
    "Tidying up",
    "Aufräumen",
    "Наводим порядок",
    "dad",
    "boy",
    `curious|Поможешь мне убрать игрушки?|Will you help me put the toys away?|Hilfst du mir, das Spielzeug wegzuräumen?
happy|Да, я соберу машинки.|Yes, I’ll pick up the toy cars.|Ja, ich sammle die Spielzeugautos ein.
encouraging|Сложи их в коробку.|Put them in the box.|Leg sie in die Kiste.
curious|А книги куда?|Where do the books go?|Und wohin mit den Büchern?
neutral|На нижнюю полку.|On the bottom shelf.|Ins unterste Regalfach.
happy|Готово, теперь чисто!|Done, it’s tidy now!|Fertig, jetzt ist es ordentlich!

убрать игрушки|put the toys away|das Spielzeug wegräumen
я соберу машинки|I’ll pick up the toy cars|ich sammle die Spielzeugautos ein
в коробку|into the box|in die Kiste
книги|books|Bücher
на нижнюю полку|onto the bottom shelf|ins unterste Regalfach
готово|done|fertig`,
  ),
  scene(
    "home-rubbish",
    "Taking out the rubbish",
    "Den Müll rausbringen",
    "Выносим мусор",
    "mom",
    "teenGirl",
    `curious|Вынесешь мусор по дороге?|Will you take out the rubbish on your way out?|Bringst du auf dem Weg nach draußen den Müll raus?
neutral|Да, где пакет?|Sure, where’s the bag?|Ja, wo ist der Beutel?
neutral|Под раковиной.|Under the sink.|Unter der Spüle.
curious|Бутылки тоже взять?|Should I take the bottles too?|Soll ich die Flaschen auch mitnehmen?
thoughtful|Нет, стекло отдельно.|No, glass goes separately.|Nein, Glas kommt extra.
happy|Ладно, тогда я пошла!|Okay, I’m off then!|Alles klar, dann gehe ich jetzt!

вынесешь мусор|will you take out the rubbish|bringst du den Müll raus
пакет|bag|Beutel
под раковиной|under the sink|unter der Spüle
бутылки|bottles|Flaschen
стекло|glass|Glas
отдельно|separately|getrennt`,
  ),
]

export const food = [
  scene(
    "food-breakfast",
    "Breakfast",
    "Frühstück",
    "Завтрак",
    "dad",
    "girl",
    `curious|Что будешь на завтрак?|What would you like for breakfast?|Was möchtest du zum Frühstück?
thoughtful|Можно кашу с молоком?|Can I have porridge with milk?|Kann ich Haferbrei mit Milch haben?
happy|Конечно, у нас есть овсянка.|Sure, we’ve got oats.|Klar, wir haben Haferflocken.
curious|А банан есть?|Do we have a banana?|Haben wir eine Banane?
encouraging|Да, тебе нарезать?|Yes, shall I slice it for you?|Ja, soll ich sie dir klein schneiden?
happy|Да, прямо в кашу!|Yes, right into the porridge!|Ja, direkt in den Brei!

на завтрак|for breakfast|zum Frühstück
кашу|porridge|Brei
с молоком|with milk|mit Milch
овсянка|oats|Haferflocken
банан|banana|Banane
тебе нарезать|shall I slice it for you|soll ich es dir klein schneiden`,
  ),
  scene(
    "food-lunch",
    "Lunch break",
    "Mittagspause",
    "Обеденный перерыв",
    "man",
    "woman",
    `curious|Пойдём на обед?|Shall we go for lunch?|Gehen wir Mittag essen?
happy|Давай, я уже проголодалась.|Sure, I’m hungry already.|Gerne, ich habe schon Hunger.
thoughtful|Может, в столовую?|How about the canteen?|Wie wäre es mit der Kantine?
curious|А что там сегодня?|What are they serving today?|Was gibt’s da heute?
neutral|Куриный суп и рыба с рисом.|Chicken soup and fish with rice.|Hühnersuppe und Fisch mit Reis.
happy|Здорово, я люблю рыбу!|Great, I love fish!|Super, ich esse gern Fisch!

на обед|for lunch|zum Mittagessen
я уже проголодалась|I’m hungry already|ich habe schon Hunger
в столовую|to the canteen|in die Kantine
куриный суп|chicken soup|Hühnersuppe
рыба|fish|Fisch
с рисом|with rice|mit Reis`,
  ),
  scene(
    "food-dinner",
    "Dinner at home",
    "Abendessen zu Hause",
    "Ужин дома",
    "woman",
    "man",
    `curious|Ужин скоро?|Is dinner nearly ready?|Gibt’s bald Abendessen?
neutral|Да, картошка уже готова.|Yes, the potatoes are ready.|Ja, die Kartoffeln sind schon fertig.
curious|А мясо ещё в духовке?|Is the meat still in the oven?|Ist das Fleisch noch im Ofen?
thoughtful|Да, ещё минут десять.|Yes, about ten more minutes.|Ja, noch ungefähr zehn Minuten.
encouraging|Тогда я сделаю салат.|Then I’ll make a salad.|Dann mache ich einen Salat.
happy|Хорошо, я как раз купил огурцы.|Great, I just bought some cucumbers.|Prima, ich habe gerade Gurken gekauft.

ужин|dinner|Abendessen
картошка|potatoes|Kartoffeln
мясо|meat|Fleisch
в духовке|in the oven|im Ofen
я сделаю салат|I’ll make a salad|ich mache einen Salat
огурцы|cucumbers|Gurken`,
  ),
  scene(
    "food-tea",
    "A cup of tea",
    "Eine Tasse Tee",
    "Чашка чая",
    "woman",
    "friend",
    `curious|Будешь чай?|Would you like some tea?|Möchtest du Tee?
happy|Да, с лимоном, пожалуйста.|Yes, with lemon, please.|Ja, mit Zitrone, bitte.
curious|Чёрный или зелёный?|Black or green?|Schwarzen oder grünen?
thoughtful|Зелёный, без сахара.|Green, no sugar.|Grünen, ohne Zucker.
neutral|Сейчас поставлю чайник.|I’ll put the kettle on now.|Ich stelle gleich den Wasserkocher an.
happy|А у меня есть печенье!|And I’ve got cookies!|Und ich habe Kekse!

будешь чай|would you like some tea|möchtest du Tee
с лимоном|with lemon|mit Zitrone
чёрный|black|schwarz
зелёный|green|grün
без сахара|without sugar|ohne Zucker
печенье|cookies|Kekse`,
  ),
  scene(
    "food-groceries",
    "Getting groceries",
    "Lebensmittel einkaufen",
    "За продуктами",
    "man",
    "woman",
    `curious|Что у нас в списке?|What’s on our list?|Was steht auf unserer Liste?
neutral|Молоко, яйца и сыр.|Milk, eggs and cheese.|Milch, Eier und Käse.
thoughtful|Молоко я уже взял.|I’ve already got the milk.|Die Milch habe ich schon.
encouraging|Возьми ещё десяток яиц.|Get ten eggs too.|Nimm noch zehn Eier mit.
curious|А какой сыр берём?|What kind of cheese shall we get?|Welchen Käse nehmen wir?
happy|Давай вот этот, он по скидке.|Let’s get this one, it’s on sale.|Nehmen wir den hier, der ist im Angebot.

в списке|on the list|auf der Liste
молоко|milk|Milch
яйца|eggs|Eier
сыр|cheese|Käse
десяток яиц|ten eggs|zehn Eier
по скидке|on sale|im Angebot`,
  ),
  scene(
    "food-checkout",
    "At the checkout",
    "An der Kasse",
    "На кассе",
    "cashier",
    "customer",
    `curious|У вас есть карта магазина?|Do you have a store card?|Haben Sie eine Kundenkarte?
curious|Нет, а вы принимаете наличные?|No, do you take cash?|Nein, nehmen Sie Bargeld?
neutral|Да, с вас пятьсот рублей.|Yes, that’s five hundred rubles.|Ja, das macht fünfhundert Rubel.
thoughtful|Вот тысяча.|Here’s a thousand.|Hier sind tausend.
curious|Вот ваша сдача, чек нужен?|Here’s your change. Would you like the receipt?|Hier ist Ihr Wechselgeld. Möchten Sie den Bon?
happy|Да, спасибо, до свидания!|Yes, thanks, goodbye!|Ja, danke, auf Wiedersehen!

карта магазина|store card|Kundenkarte
наличные|cash|Bargeld
пятьсот рублей|five hundred rubles|fünfhundert Rubel
тысяча|a thousand|tausend
сдача|change|Wechselgeld
чек|receipt|Kassenbon`,
  ),
  scene(
    "food-bakery",
    "At the bakery",
    "Beim Bäcker",
    "В пекарне",
    "customer",
    "seller",
    `curious|У вас есть свежий хлеб?|Do you have fresh bread?|Haben Sie frisches Brot?
happy|Да, вот ржаной, ещё тёплый.|Yes, here’s some rye bread, still warm.|Ja, hier ist Roggenbrot, noch warm.
neutral|Мне одну буханку, пожалуйста.|One loaf, please.|Einen Laib, bitte.
curious|Вам нарезать хлеб?|Would you like the bread sliced?|Soll ich Ihnen das Brot schneiden?
happy|Да, и ещё две булочки.|Yes, and two rolls as well.|Ja, und noch zwei Brötchen.
encouraging|Вот, держите!|Here you go!|Bitte schön!

свежий хлеб|fresh bread|frisches Brot
ржаной|rye|aus Roggen
ещё тёплый|still warm|noch warm
одну буханку|one loaf|einen Laib
нарезать хлеб|slice the bread|das Brot schneiden
две булочки|two rolls|zwei Brötchen`,
  ),
  scene(
    "food-restaurant",
    "Ordering at a restaurant",
    "Im Restaurant bestellen",
    "Заказ в ресторане",
    "waiter",
    "guest",
    `curious|Вы готовы заказать?|Are you ready to order?|Möchten Sie schon bestellen?
neutral|Да, мне курицу с овощами.|Yes, I’ll have chicken with vegetables.|Ja, für mich das Hähnchen mit Gemüse.
curious|Какой соус вы хотите?|Which sauce would you like?|Welche Soße möchten Sie?
thoughtful|Можно без соуса?|Can I have it without sauce?|Geht es auch ohne Soße?
encouraging|Конечно, а что будете пить?|Of course. What would you like to drink?|Natürlich. Was möchten Sie trinken?
happy|Стакан воды без газа, пожалуйста.|A glass of still water, please.|Ein Glas stilles Wasser, bitte.

заказать|order|bestellen
курицу|chicken|Hähnchen
с овощами|with vegetables|mit Gemüse
без соуса|without sauce|ohne Soße
что будете пить|what would you like to drink|was möchten Sie trinken
стакан воды без газа|a glass of still water|ein Glas stilles Wasser`,
  ),
  scene(
    "food-bill",
    "Asking for the bill",
    "Nach der Rechnung fragen",
    "Просим счёт",
    "guest",
    "waiter",
    `curious|Можно счёт, пожалуйста?|Could we have the bill, please?|Die Rechnung, bitte.
curious|Вместе или отдельно?|Together or separately?|Zusammen oder getrennt?
neutral|Вместе, я плачу за всех.|Together, I’m paying for everyone.|Zusammen, ich zahle für alle.
happy|Хорошо, с вас две тысячи рублей.|Okay, that’s two thousand rubles.|Gut, das macht zweitausend Rubel.
thoughtful|Вот деньги, сдачи не надо.|Here you go, keep the change.|Hier ist das Geld, stimmt so.
happy|Большое спасибо, приходите ещё!|Thanks very much, come again!|Vielen Dank, kommen Sie bald wieder!

можно счёт|could we have the bill|die Rechnung, bitte
вместе|together|zusammen
я плачу за всех|I’m paying for everyone|ich zahle für alle
две тысячи рублей|two thousand rubles|zweitausend Rubel
деньги|money|Geld
сдачи не надо|keep the change|stimmt so`,
  ),
  scene(
    "food-pizza",
    "Ordering pizza by phone",
    "Pizza am Telefon bestellen",
    "Заказываем пиццу по телефону",
    "customer",
    "seller",
    `curious|Здравствуйте, можно заказать пиццу?|Hello, can I order a pizza?|Guten Tag, kann ich eine Pizza bestellen?
happy|Да, вам с доставкой?|Yes, would you like delivery?|Ja, sollen wir liefern?
neutral|Да, одну большую пиццу с грибами.|Yes, one large mushroom pizza.|Ja, eine große Pizza mit Pilzen.
curious|Назовите адрес, пожалуйста.|Your address, please.|Ihre Adresse, bitte.
neutral|Улица Мира, дом пять, квартира три.|Five Mira Street, flat three.|Mira-Straße fünf, Wohnung drei.
encouraging|Хорошо, привезём через полчаса.|Okay, we’ll deliver it in half an hour.|Gut, wir liefern in einer halben Stunde.

заказать пиццу|order a pizza|eine Pizza bestellen
с доставкой|for delivery|mit Lieferung
с грибами|with mushrooms|mit Pilzen
адрес|address|Adresse
квартира три|flat three|Wohnung drei
через полчаса|in half an hour|in einer halben Stunde`,
  ),
  scene(
    "food-courier",
    "Meeting the courier",
    "Der Lieferdienst ist da",
    "Курьер у дома",
    "courier",
    "customer",
    `curious|Это курьер, подскажите, где ваш подъезд?|It’s the courier. Where’s your entrance, please?|Hier ist der Lieferdienst. Wo ist bitte Ihr Eingang?
neutral|Второй подъезд, рядом с аптекой.|The second entrance, next to the pharmacy.|Der zweite Eingang, neben der Apotheke.
thoughtful|Вижу, но дверь закрыта.|I see it, but the door is closed.|Ich sehe ihn, aber die Tür ist zu.
encouraging|Сейчас открою.|I’ll open it now.|Ich mache gleich auf.
curious|А на какой этаж подняться?|Which floor should I come up to?|In welchen Stock soll ich kommen?
happy|На третий, у нас есть лифт.|The third, we have a lift.|In den dritten, wir haben einen Aufzug.

курьер|courier|Kurier
второй подъезд|second entrance|zweiter Eingang
рядом с аптекой|next to the pharmacy|neben der Apotheke
дверь закрыта|the door is closed|die Tür ist zu
на какой этаж|to which floor|in welchen Stock
лифт|lift|Aufzug`,
  ),
  scene(
    "food-cooking",
    "Cooking together",
    "Zusammen kochen",
    "Готовим вместе",
    "man",
    "woman",
    `curious|Поможешь мне сварить суп?|Will you help me make soup?|Hilfst du mir, Suppe zu kochen?
happy|Конечно, что мне делать?|Sure, what should I do?|Klar, was soll ich machen?
neutral|Почисти морковь, а я нарежу лук.|Peel the carrot and I’ll chop the onion.|Schäl die Karotte, ich schneide die Zwiebel.
curious|Где нож?|Where’s the knife?|Wo ist das Messer?
neutral|На доске, рядом с кастрюлей.|On the board, next to the pot.|Auf dem Brett, neben dem Topf.
happy|Нашла, за дело!|Found it, let’s get started!|Gefunden, los geht’s!

сварить суп|make soup|Suppe kochen
почисти морковь|peel the carrot|schäl die Karotte
я нарежу лук|I’ll chop the onion|ich schneide die Zwiebel
нож|knife|Messer
на доске|on the board|auf dem Brett
рядом с кастрюлей|next to the pot|neben dem Topf`,
  ),
  scene(
    "food-table",
    "Setting the table",
    "Den Tisch decken",
    "Накрываем на стол",
    "dad",
    "teenBoy",
    `curious|Накроешь на стол?|Will you set the table?|Deckst du den Tisch?
happy|Да, сколько нужно тарелок?|Sure, how many plates do we need?|Klar, wie viele Teller brauchen wir?
neutral|Четыре, бабушка тоже придёт.|Four, Grandma’s coming too.|Vier, Oma kommt auch.
curious|Нужны ложки или вилки?|Do we need spoons or forks?|Brauchen wir Löffel oder Gabeln?
thoughtful|И то и другое.|Both.|Beides.
happy|Хорошо, и салфетки положу.|Okay, I’ll put out napkins too.|Gut, ich lege auch Servietten hin.

накроешь на стол|will you set the table|deckst du den Tisch
сколько нужно тарелок|how many plates do we need|wie viele Teller brauchen wir
ложки|spoons|Löffel
вилки|forks|Gabeln
и то и другое|both|beides
салфетки|napkins|Servietten`,
  ),
  scene(
    "food-dishes",
    "Doing the dishes",
    "Abspülen",
    "Моем посуду",
    "woman",
    "man",
    `curious|Кто сегодня моет посуду?|Who’s doing the dishes today?|Wer spült heute ab?
happy|Моя очередь, а ты отдохни.|It’s my turn, you take a break.|Ich bin dran, ruh dich aus.
encouraging|Давай я хотя бы вытру чашки.|Let me at least dry the cups.|Ich trockne wenigstens die Tassen ab.
neutral|Хорошо, вот сухое полотенце.|Okay, here’s a dry towel.|Gut, hier ist ein trockenes Tuch.
curious|Чистые чашки в шкаф?|Do the clean cups go in the cupboard?|Kommen die sauberen Tassen in den Schrank?
happy|Да, спасибо за помощь!|Yes, thanks for helping!|Ja, danke für die Hilfe!

моет посуду|does the dishes|spült ab
моя очередь|it’s my turn|ich bin dran
отдохни|take a break|ruh dich aus
я хотя бы вытру чашки|I’ll at least dry the cups|ich trockne wenigstens die Tassen ab
сухое полотенце|a dry towel|ein trockenes Tuch
в шкаф|into the cupboard|in den Schrank`,
  ),
]
