// Emoji picker no data. Dar line: "emoji shodhva-mate-na-shabdo"
// (shabdo English + Gujarati ma, jethi "hasvu" ke "laugh" banne thi male)
const raw = {
  smileys: {
    label: 'Smileys',
    icon: '😀',
    list: `😀 smile hasvu happy grin|😃 smile happy|😄 smile happy laugh|😁 grin hasvu|😆 laugh hasvu|😅 sweat laugh|🤣 rofl laugh hasvu|😂 joy laugh tears hasvu|🙂 smile|🙃 upside|😉 wink|😊 blush smile sharam|😇 angel|🥰 love hearts prem|😍 love heart eyes prem|🤩 star struck|😘 kiss|😗 kiss|😚 kiss|😙 kiss|😋 yum tasty|😛 tongue|😜 wink tongue|🤪 crazy|😝 tongue|🤑 money paisa|🤗 hug|🤭 oops hand|🤫 shush chup|🤔 think vichar|🤐 zip chup|🤨 raised eyebrow|😐 neutral|😑 expressionless|😶 no mouth|😏 smirk|😒 unamused|🙄 eye roll|😬 grimace|😌 relieved|😔 pensive udas|😪 sleepy|🤤 drool|😴 sleep ungh|😷 mask bimar|🤒 fever bimar|🤕 hurt|🤢 nausea|🤮 vomit|🤧 sneeze|🥵 hot garmi|🥶 cold thandi|🥴 woozy|😵 dizzy|🤯 mind blown|🤠 cowboy|🥳 party|😎 cool sunglasses|🤓 nerd|🧐 monocle|😕 confused|😟 worried chinta|🙁 frown|☹️ frown|😮 wow|😯 hushed|😲 astonished|😳 flushed sharam|🥺 pleading please|😦 frown|😧 anguished|😨 fear dar|😰 anxious|😥 sad|😢 cry radvu|😭 sob cry radvu|😱 scream dar|😖 confounded|😣 persevere|😞 disappointed|😓 sweat|😩 weary|😫 tired thak|🥱 yawn ungh|😤 triumph|😡 angry gusso|😠 angry gusso|🤬 swear gusso|😈 devil|👿 devil|💀 skull|💩 poop|🤡 clown|👻 ghost bhoot|👽 alien|🤖 robot`,
  },
  gestures: {
    label: 'People',
    icon: '👍',
    list: `👍 like thumbs up saru ok|👎 dislike thumbs down|👌 ok perfect|✌️ victory peace|🤞 fingers crossed luck|🤟 love you|🤘 rock|🤙 call|👈 left|👉 right|👆 up|👇 down|☝️ one|✋ hand stop|🤚 hand|🖐️ hand|🖖 vulcan|👋 wave hi bye|🤏 pinch|✊ fist|👊 punch|🤛 fist|🤜 fist|👏 clap tali|🙌 hands raise|👐 open hands|🤲 palms|🤝 handshake deal|🙏 pray please thanks namaste aabhar|✍️ write|💅 nail|🤳 selfie|💪 strong muscle takat|🧠 brain|👀 eyes jovu|👁️ eye|👅 tongue|👄 lips|👶 baby balak|🧒 child|👦 boy chhokro|👧 girl chhokri|🧑 person|👨 man|👩 woman|🧓 old|👴 old man dada|👵 old woman dadi|👮 police|👷 worker|💂 guard|🕵️ detective|👩‍⚕️ doctor|👨‍🎓 student|👩‍🏫 teacher|👨‍💻 developer coder|👩‍💻 developer coder|🧑‍🍳 cook|🤷 shrug khabar nathi|🤦 facepalm|🙋 raise hand|🙇 bow|💃 dance|🕺 dance|👫 couple|👪 family parivar`,
  },
  hearts: {
    label: 'Hearts',
    icon: '❤️',
    list: `❤️ red heart love prem dil|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|🖤 black heart|🤍 white heart|🤎 brown heart|💔 broken heart|❣️ heart|💕 two hearts|💞 hearts|💓 beating heart|💗 growing heart|💖 sparkle heart|💘 cupid|💝 gift heart|💟 heart|💋 kiss|💌 love letter|💯 hundred 100|💢 anger|💥 boom|💫 dizzy|💦 sweat|💨 dash|🕳️ hole|💬 speech|💭 thought|💤 sleep zzz`,
  },
  nature: {
    label: 'Animals & Nature',
    icon: '🐶',
    list: `🐶 dog kutro|🐱 cat biladi|🐭 mouse|🐹 hamster|🐰 rabbit saslu|🦊 fox|🐻 bear|🐼 panda|🐨 koala|🐯 tiger vagh|🦁 lion sinh|🐮 cow gay|🐷 pig|🐸 frog dedko|🐵 monkey vandro|🙈 see no evil|🙉 hear no evil|🙊 speak no evil|🐔 chicken|🐧 penguin|🐦 bird pakshi|🦆 duck|🦅 eagle|🦉 owl ghuvad|🐴 horse ghodo|🦄 unicorn|🐝 bee|🦋 butterfly patangiyu|🐌 snail|🐞 ladybug|🐢 turtle kachbo|🐍 snake saap|🐙 octopus|🐠 fish machhli|🐬 dolphin|🐳 whale|🐘 elephant hathi|🦒 giraffe|🐪 camel unt|🌸 flower fool|🌹 rose gulab|🌻 sunflower|🌺 hibiscus|🌷 tulip|🌱 plant|🌳 tree zad|🌴 palm|🌵 cactus|🍀 clover luck|🍁 leaf|🌞 sun suraj|🌝 moon|🌙 moon chand|⭐ star taro|🌟 star|✨ sparkles|⚡ lightning|🔥 fire aag|🌈 rainbow|☀️ sun|⛅ cloud|🌧️ rain varsad|⛈️ storm|❄️ snow|☃️ snowman|🌊 wave dariyo`,
  },
  food: {
    label: 'Food & Drink',
    icon: '🍕',
    list: `🍎 apple safarjan|🍌 banana kela|🍇 grapes draksh|🍉 watermelon tarbuch|🍊 orange santra|🍋 lemon limbu|🍍 pineapple|🥭 mango keri|🍓 strawberry|🍒 cherry|🥥 coconut nariyel|🥝 kiwi|🍅 tomato tameta|🥕 carrot gajar|🌽 corn makai|🌶️ chilli marchu|🥔 potato bataka|🧅 onion dungli|🍞 bread|🧀 cheese|🍳 egg|🍔 burger|🍟 fries|🍕 pizza|🌭 hotdog|🥪 sandwich|🌮 taco|🍿 popcorn|🍚 rice bhaat|🍛 curry dal|🍜 noodles|🍝 pasta|🥗 salad|🍦 icecream|🍩 donut|🍪 cookie|🎂 cake birthday|🍰 cake|🧁 cupcake|🍫 chocolate|🍬 candy|🍭 lollipop|☕ coffee chai tea|🍵 tea chai|🥤 drink|🧃 juice|🥛 milk dudh|🍺 beer|🥂 cheers|🍽️ plate jaman`,
  },
  activity: {
    label: 'Activities',
    icon: '🎉',
    list: `🎉 party celebrate|🎊 confetti|🎈 balloon fugga|🎁 gift bhet|🎂 birthday|🎄 christmas|🎆 fireworks diwali|🎇 sparkler|🪔 diya diwali|🏆 trophy jit|🥇 gold first|🥈 silver|🥉 bronze|🏅 medal|⚽ football|🏏 cricket|🏀 basketball|🏐 volleyball|🎾 tennis|🏸 badminton|🎯 target|🎮 game|🎲 dice|♟️ chess|🎨 art|🎬 movie film|🎤 mic sing|🎧 music headphone|🎵 music gaayan|🎶 notes|🎸 guitar|🥁 drum|🎹 piano|📚 books chopdi|✈️ plane|🚗 car gadi|🏍️ bike|🚲 cycle|🚌 bus|🚆 train|🚀 rocket|🏠 home ghar|🏫 school|🏢 office|🏖️ beach|⛰️ mountain`,
  },
  objects: {
    label: 'Objects & Symbols',
    icon: '💡',
    list: `✅ done yes check ha|❌ no cross na|⭕ circle|❗ important|❓ question prashn|⚠️ warning|🚫 no|💯 hundred|🆗 ok|🆕 new navu|🔴 red|🟢 green|🔵 blue|⚫ black|⚪ white|⬆️ up|⬇️ down|➡️ right|⬅️ left|🔁 repeat|➕ plus|➖ minus|✖️ multiply|💲 dollar|💰 money paisa|💵 cash|💳 card|📱 phone mobile|💻 laptop|🖥️ computer|⌨️ keyboard|🖱️ mouse|📷 camera|📞 call phone|⏰ alarm|⌛ time samay|📅 calendar tarikh|📌 pin|📎 clip|✂️ scissors|🔒 lock|🔑 key chavi|💡 idea bulb|🔔 bell|📢 announce|📝 note lakhvu|📄 page|📁 folder|📊 chart|📈 up graph|📉 down graph|🗑️ trash|⚙️ settings|🔧 tool|🔨 hammer|💊 medicine dava|🩺 doctor|🎓 graduate|💼 work kaam|🛒 shopping|🚩 flag|🇮🇳 india bharat`,
  },
};

// [{ key, label, icon, emojis: [{ e, words }] }]
export const CATEGORIES = Object.entries(raw).map(([key, c]) => ({
  key,
  label: c.label,
  icon: c.icon,
  emojis: c.list.split('|').map((item) => {
    const i = item.indexOf(' ');
    return { e: item.slice(0, i), words: item.slice(i + 1).toLowerCase() };
  }),
}));

export const ALL_EMOJIS = CATEGORIES.flatMap((c) => c.emojis);
