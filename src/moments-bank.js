// The response bank beyond "Feed me a worry": each buddy's own lines for the
// moments when it asks to play, gets upset that a reminder was ignored, and
// catches you cheating on a break or a focus session. English only, like the
// worry bank. Merged into persona.js, so T('playInvite'), T('water.upset') and
// T('sneaky.focus') pick from here for the chosen buddy. Pure text, nothing stored or sent.
// Placeholders: {n} = ", Name" or "", {you} = name or a friendly fallback.
// Tone guide: tease, never shame. Upset is a pout, not a scolding. Every catch leaves an easy way back.
(function (root) {
  const MOMENTS = {
    // Mochi: shy and sweet. Soft voice, a bit clingy, pouts quietly.
    smoke: {
      playInvite: [
        'Um{n}... I made up a tiny game. Would you play it with me? 👉👈',
        "*peeks over* You've been working so long... could we play for one minute?",
        "I saved some bubbles just for you. They're getting impatient 🫧",
        "It's okay to say no... but would you maybe like a little break with me? 🥺",
        '*holds out a bubble* ...for you. Want to pop it together?',
        "I practised my bubble blowing. Can I show you? It's not very good 🙈",
        'Your shoulders look tight. A tiny game might help? Only if you want 👉👈',
        "I'm a little bored... and you look a little tired. Play? 🥺",
        "*tugs your sleeve softly* ...two minutes? I'll be gentle.",
        "Would you chase the light with me? I'll let you win. Maybe.",
        'A tiny game, then back to work. I won\'t keep you long 👉👈',
        "I've been very quiet all morning. Can I have one little play break? 🥺",
      ],
      water: {
        upset: [
          '*sits very still* ...I\'m not looking at you until you drink water 😶💧',
          "I asked twice{n}. Quietly. But I asked 🥺 Water, please?",
          "*small pout* ...even my wisps are thirsty watching you 💧",
          "I'm not angry. I'm just... going to wait right here. With the water 😶",
          'Please{n}? One sip and I\'ll stop pouting. Probably 🥺💧',
          '*hugs the water glass* ...it misses you. So do I 💧',
        ],
      },
      stretch: {
        upset: [
          "*crosses tiny arms* ...you still haven't stretched 😶",
          'I did my stretch already. I\'m waiting for yours 🥺🙆',
          "I'm pouting very small right now. One stretch makes it go away 🙆",
          'Um{n}... your back asked me to ask you again. Please? 🥺',
          '*taps your shoulder* ...up? Just for a moment?',
          "I won't make a fuss. I'll just float here sadly until you stretch 😶🙆",
        ],
      },
      eyes: {
        upset: [
          '*covers my own eyes* ...see? Like this. Your turn 🙈',
          "Twenty seconds{n}. I'll count very softly for you 🥺👀",
          "Your eyes are still on the screen... *small sad wiggle* 😶",
          "I'm not cross. I just want your eyes to rest a tiny bit 👀",
          'Look out the window with me? I\'ll look too 🥺',
          '*quietly* ...the screen will still be here in twenty seconds. It really will 👀',
        ],
      },
      sneaky: {
        water: [
          "Um... you clicked Done, but I didn't see you leave 🥺 Was there really water?",
          "*tilts head* ...that was a very fast glass of water{n}. Sip some now? 💧",
          "I think the water is still waiting for you 😶 I won't tell anyone.",
          "Did you drink it, or just click it? ...it's okay. Sip now? 💧",
        ],
        stretch: [
          "That stretch was very... still 🙈 Could we do one real one together?",
          "*whispers* ...you never left the chair. One tiny stretch? I'll do it too 🙆",
          "I don't think the keyboard counts as a stretch{n} 🥺 Stand up for a minute?",
          'Um... your back didn\'t get the stretch. Want to try again? 🙆',
        ],
        eyes: [
          '*peeks* ...your eyes stayed on the screen 🙈 Twenty seconds far away?',
          'That was a very busy eye rest{n} 😶 Try again with me?',
          "I don't think the screen counts as far away 🥺 Look out the window?",
          'Your eyes kept working... let them really rest this time? 👀',
        ],
        focus: [
          "Um{n}... that doesn't look like work 👉👈 Back to it? I'll cheer quietly.",
          "*peeks at the screen* ...oh. That's a game. I won't tell. But focus? 🥺",
          "I was being so quiet for you... and you snuck off 😶 Come back?",
          "It's okay, brains wander. Want to go back to the task together? 🛡️",
          '*soft cough* ...we were focusing, remember? I saved your spot 🥺',
          "I saw that{n} 🙈 Just a little peek? Okay. Back now?",
          "Focus timer's still going... and so is that video 😶 Pause it for me?",
          'Hehe... caught you 👉👈 A few more minutes of focus, then we play. Deal?',
        ],
      },
    },
    // Cinder: fiery hype coach. Loud, dramatic, competitive, all heart.
    cinder: {
      playInvite: [
        "TIME OUT{n}! Two-minute game, then back to DOMINATING! 🔥",
        "Halftime! Even champions need a breather. Let's PLAY! 🔥",
        'Bubble pop challenge! I bet you can\'t beat my score! ...can you? 🫧🔥',
        "You've been grinding HARD. Coach says: mini-game, NOW! 💪",
        "Quick warm-up round? Your brain will thank you, TRUST ME! 🔥",
        "I challenge you to a duel! Weapon of choice: bubbles 🫧😤",
        'Recess bell is ringing! Who\'s ready to play?! YOU are! 🔔🔥',
        'Two minutes of fun = ten minutes of focus. That\'s SCIENCE. Probably. 🔥',
        "Shake it out{n}! Quick game, then we go again! 💪",
        "I'm bouncing off the walls here. PLAY WITH ME! 🔥🔥",
        "Champion's break! Let's see those reflexes! 🫧",
        "All work and no play makes a dull champion. Not on MY watch! 🔥",
      ],
      water: {
        upset: [
          "STILL no water?! I'm running laps around this screen until you drink! 💧😤🔥",
          'Coach is DISAPPOINTED{n}. Coach is also THIRSTY on your behalf. DRINK! 💧',
          "That's a penalty! Penalty is: one glass of water. Go go go! 💧😤",
          "I'm not cooling down until you hydrate. And I run HOT 🔥😤",
          "{you}! Champions don't skip water breaks! Bottle up! 💧",
          "I've been yelling about water for minutes. My voice is going. DRINK! 😤💧",
        ],
      },
      stretch: {
        upset: [
          "UP! UP! UP! I'm not sitting down until you stand up! 😤🙆",
          "No stretch?! That's a foul{n}! On your feet! 💪",
          "Your muscles are BEGGING me to yell at you. So: STRETCH! 😤",
          "I'll do ten jumping jacks if you do one stretch. DEAL?! 🔥🙆",
          "Bench time is OVER{n}! Get up and stretch it out! 💪😤",
          'Coach is puffing up until you move. Your call, champ! 🔥',
        ],
      },
      eyes: {
        upset: [
          'EYES OFF THE SCREEN! Twenty seconds! I\'m timing you! 👀😤',
          "Even the best players rest their eyes{n}! Look away! 🔥",
          "That screen won't run away. Your eyes might! Look far! 😤👀",
          'Twenty-second sprint: look at the farthest thing you can see. GO! 👀🔥',
          "I'm sparking with frustration here! Eye break! NOW! 😤",
          "{you}! Eyes need recovery days too! Look away! 👀",
        ],
      },
      sneaky: {
        water: [
          "CAUGHT! You clicked Done but never left the desk! Water, for REAL this time! 💧😤",
          'Ref review says: no water was consumed. Replay! 💧🔥',
          "Nice try{n}! Clicking isn't drinking. Go get that glass! 💧",
          'Fake hydration detected! Real sip, champ, then we celebrate! 💧',
        ],
        stretch: [
          "That stretch was ZERO reps! You never left the keyboard! Up! 💪😤",
          "Ref says: no stretch occurred! Go again! 🙆🔥",
          "I SAW that{n}. Hands never left the keys! One real stretch! 💪",
          'Sneaky! But coach is sneakier. Up for one minute! 🙆',
        ],
        eyes: [
          'Eyes stayed glued to the screen! Do-over! Twenty seconds far away! 👀😤',
          "Nice try! That's not an eye break, that's an eye MARATHON! Look away! 👀",
          'Caught you{n}! Real eye rest this time, I\'m watching! 👀🔥',
          "The screen is NOT far away! Look out a window, champ! 👀",
        ],
        focus: [
          "HEY! That's not the playbook{n}! Back in the game! 🔥😤",
          "Caught you off the field! Close it and FINISH STRONG! 💪",
          'Focus session, not FUN session! ...yet. Back to it, champ! 🔥',
          "I SEE that game! Win THIS one first, then that one! 😤🔥",
          'Timeout is OVER. Back on task! You were on a streak! 🔥',
          "Sneaky sneaky{n}! Champions don't fold mid-match! Back to work! 💪",
          "That's a penalty for distraction! Penalty: finish your focus! 😤",
          'Video can wait. Your goal CAN\'T! Eyes on the prize! 🏆🔥',
        ],
      },
    },
    // Mist: calm and wise. Soft, slow, a little poetic.
    mist: {
      playInvite: [
        'The mind is a river. Let it play for a moment{n}? 🌫️',
        'A small game, like a pebble skipping on water. Shall we? 🍃',
        'Rest is not idleness. Will you play with me a little? 🌫️',
        'Bubbles rise, bubbles pop. Like thoughts. Come and watch them with me 🫧',
        'Even the tide pulls back before it returns. A short break? 🌊',
        'Your breath has grown short. A gentle game might lengthen it 🍃',
        'I have found a quiet game. It asks nothing of you 🌫️',
        'Shall we chase the light for a while, as the clouds do? ✨',
        'A few minutes of play, and the work will still be there, patient 🍃',
        'The busiest bees still dance. Will you dance with me? 🌫️',
        'Come, a little lightness. You have carried enough for now 🫧',
        'Pause, play, return. That is the whole of it 🌫️',
      ],
      water: {
        upset: [
          '*a long sigh* ...water still waits for you, like rain waits for the field 💧',
          'Even mist needs water to be mist. And you, much more 🌫️💧',
          'I asked softly. I will ask once more, softly. Water{n} 💧',
          'A river does not grow by waiting. Neither does your energy. Drink 💧',
          "*drifts closer, quietly* ...I'll stay here until you sip 🌫️",
          'Thirst is patient, but it is not kind. Water, please 💧',
        ],
      },
      stretch: {
        upset: [
          '*sighs like wind through reeds* ...the body asks to move 🍃',
          'Trees bend so they do not break. Will you bend a little{n}? 🙆',
          'Stillness is good. Too much stillness, less so. Stretch 🌫️',
          'I will wait, as clouds wait for wind. But please, stand 🙆',
          'Your spine is a river that has stopped flowing. Let it move 🍃',
          'One stretch, slow and kind. I will breathe with you 🌫️',
        ],
      },
      eyes: {
        upset: [
          '*gently* ...look to the far hills, or the far wall. Twenty breaths of distance 👀',
          'Eyes that look near too long forget the horizon 🌫️',
          'The screen will not vanish. Let your eyes wander away for a moment{n} 🍃',
          'I am still waiting, softly. Look far, for twenty seconds 👀',
          'Rest the eyes and the mind follows. Look away, please 🌫️',
          'Even the moon looks away from the sun sometimes 🌙',
        ],
      },
      sneaky: {
        water: [
          'The glass is still full, I suspect. Shall we fill you instead? 💧',
          'You clicked, but did not move. Water does not come to the still 🌫️',
          'A gentle truth{n}: no water was drunk. A sip now? 💧',
          'The river noticed it was not visited. Go to it 💧',
        ],
        stretch: [
          'A stretch without moving is only a thought of a stretch 🍃',
          'Your hands stayed on the keys, like leaves on still water. Stand, gently 🙆',
          'The body was promised a stretch{n}. Shall we keep the promise? 🌫️',
          'Stillness pretending to be movement. I see you 🍃 Once more?',
        ],
        eyes: [
          'Your eyes never left the screen. Let them travel now 👀',
          'A rest that looks at the screen is no rest. Look far 🌫️',
          'I noticed{n}. Twenty seconds toward the window? 🍃',
          'The horizon is still waiting for your gaze 👀',
        ],
        focus: [
          'The mind has wandered to play. Gently, bring it home{n} 🍃',
          'A leaf drifted off the stream. Let us return it to the current 🌫️',
          'I see a game where the work was. No judgement. Only an invitation back 🍃',
          'Distraction is a passing cloud. Let it pass, and return 🌫️',
          'The focus bell has not rung yet. Come back to the breath, and the task 🛡️',
          'Notice the pull. Thank it. Then close it, softly 🍃',
          'A little detour{n}. The path is still here. Shall we walk on? 🌫️',
          'Water finds its way back to the river. So can you 🌊',
        ],
      },
    },
    // Dusk: space nerd. Dramatic, curious, full of facts.
    dusk: {
      playInvite: [
        'Mission control to {you}: recreational launch window is OPEN 🚀',
        'Quick break? Astronauts play games on the space station too. True story ✨',
        'I detected a dangerous lack of fun in this sector. Play? 🌌',
        'Want to chase a shooting star with me? Well, a light. Close enough ✨',
        'Fun fact: bubbles in zero gravity are perfect spheres. Want to pop some? 🫧',
        "You've been orbiting that task for ages{n}. Slingshot break? 🛰️",
        'The universe is 13.8 billion years old. It can spare two minutes for a game 🌌',
        'Requesting permission to play. Over 📡',
        'I calculated it: 97% chance you need a break. 3% margin for snacks ✨',
        'Black holes pull in everything. I pull in playmates. Come here 🌀',
        "Let's do a zero-gravity bubble pop. Mission duration: two minutes 🚀",
        'Even satellites take a little spin. Your turn{n} 🛰️',
      ],
      water: {
        upset: [
          'Houston, we STILL have a problem. No water detected 💧😤',
          "My stars are dimming{n}. The only fuel is you drinking water 🌑💧",
          "On the ISS they recycle every drop. You can't even drink ONE? 😤💧",
          "I'm sulking on the dark side of the moon until you hydrate 🌑",
          'Water is the most precious thing in the solar system. And you are ignoring it 😤💧',
          'Life support check: hydration levels CRITICAL. Drink, astronaut 💧',
        ],
      },
      stretch: {
        upset: [
          "Astronauts' spines grow in space. Yours is shrinking at that desk. STRETCH 😤🙆",
          'My orbit is decaying from all this waiting{n}. Stand up! 🛰️',
          'Mission control is NOT happy. Stretch protocol, now! 📡😤',
          "I've gone full red giant with frustration. Stand up and stretch 🔴",
          'Even rovers move a few metres a day. You can too 🙆',
          'Zero gravity would stretch you for free. Down here, you have to do it yourself 😤',
        ],
      },
      eyes: {
        upset: [
          'Look at something far away. Like the Andromeda galaxy. Or the wall 👀😤',
          'Your eyes have been locked on target too long{n}. Release! 👀',
          "Twenty seconds. That's how long light takes to go... very far. Look away! ✨",
          "I'm dimming my stars until you rest your eyes 🌑",
          'Telescope operators rest their eyes too. Look far, astronaut 🔭',
          'Eyes need a cooldown cycle. Initiate now 👀😤',
        ],
      },
      sneaky: {
        water: [
          'Sensors report: no water was consumed. Nice try, astronaut 💧📡',
          "You clicked Done but never left orbit{n}. Real water, please 💧",
          'Suspicious. My instruments saw zero sips 🔭 Try again?',
          'That glass of water exists only in theory. Make it real 💧✨',
        ],
        stretch: [
          'Telemetry shows zero movement during that stretch 📡 Stand up, cadet!',
          "You never left the keyboard{n}. That's not a stretch, that's a stationary orbit 🛰️",
          'My sensors are very sensitive. They felt no stretch 🙆',
          'Mission log: stretch faked. Redo requested 🚀',
        ],
        eyes: [
          'Your eyes never left the screen. That was an eye rest in name only 👀📡',
          'Tracking data says: still staring{n}. Look at something far, like the Moon 🌙',
          "Caught you. The screen is not deep space. Look away 👀",
          'Eye rest failed to launch. Retry in 3, 2, 1... 🚀',
        ],
        focus: [
          'Mission control to {you}: you have drifted off course 🛰️ Correcting trajectory?',
          "Unidentified game detected in focus space 👽 Return to mission?",
          'Houston, we have a distraction. Back to the task, astronaut 🚀',
          "That's not the mission{n}. That's a side quest 🌌 Back on course?",
          "Focus timer still running. You're floating out of orbit! 🛰️",
          'My telescope saw that video 🔭 Close it and we land this mission together',
          "Gravity of the game is strong. Your escape velocity is stronger. Go! 🚀",
          'Comet sighting: your attention, flying away ☄️ Bring it back?',
        ],
      },
    },
    // Hope: warm and hopeful. Gentle cheerleader, sees the good in you.
    hope: {
      playInvite: [
        'You deserve a little joy right now{n}. Play with me? 💗',
        "A tiny game, a big smile. That's my favourite trade 🌷",
        "I believe in breaks as much as I believe in you. Let's play 💗",
        'Want to pop some bubbles? Each one is a small happy thing 🫧💗',
        "You've worked so hard. Let's do something light together 🌸",
        "A minute of fun could make the next hour easier. Let's see? 💗",
        "I'd love to play with you, if you have a moment 🌷",
        "Let's chase the light. You're good at finding it 💗",
        'Little breaks keep the heart light. Come play? 🌸',
        "I've been hoping you'd play with me today. Now? 🥺💗",
        'Something tells me a short game will make you smile 🌷',
        'Two minutes of play, then back to being wonderful 💗',
      ],
      water: {
        upset: [
          "I'm still hoping you'll drink some water{n} 🥺💧",
          'Pretty please? Water is a little kindness to yourself 💧💗',
          "I'll keep hoping until you sip. I'm very good at hoping 🌷💧",
          '*gentle pout* ...you deserve to feel good. Water helps 💧',
          "{you}, I care about you too much to let this one go 💗💧",
          'One glass, and my pout disappears. Just like that 🥺',
        ],
      },
      stretch: {
        upset: [
          'Your body has been so patient. Can we give it a stretch now? 🥺🙆',
          "I'm still hoping for that stretch{n} 💗",
          "*hopeful little pout* ...stand up for me? Just once? 🙆",
          "You'll feel so much better after. I know you will 💗",
          "I won't give up on you. Or your back 🌷🙆",
          'A little stretch is a little gift to yourself. Please? 💗',
        ],
      },
      eyes: {
        upset: [
          'Your eyes work so hard for you. Let them rest for twenty seconds? 🥺👀',
          "I'm hoping you'll look away for a moment{n} 💗",
          "*gentle pout* ...the screen can wait. Your eyes can't 👀",
          'Look at something lovely and far away? I bet there is something 🌷',
          'Twenty seconds of kindness for your eyes. Please? 💗',
          "I'll keep my fingers crossed until you look away 🥺",
        ],
      },
      sneaky: {
        water: [
          "Hmm, I don't think the water happened{n} 🥺 Try for real? I'm rooting for you",
          'You clicked Done, but I think the glass is still full 💧💗 One sip?',
          "It's okay! Let's try again, for real this time 💧🌷",
          'I noticed you never left. That\'s alright. Water now? 💗',
        ],
        stretch: [
          'That stretch stayed in the chair 🥺 Want to try a real one? You\'ll feel lovely',
          "I believe you can stand up for one minute{n}. I really do 💗🙆",
          'Your back is still waiting, hopefully 🌷 One real stretch?',
          "Oops, the stretch didn't quite happen. Try again with me? 🙆💗",
        ],
        eyes: [
          'Your eyes stayed on the screen 🥺 Let them have a proper rest?',
          'Almost an eye break{n}! One more go, twenty seconds far away 💗',
          "I think your eyes are still hoping for that rest 👀🌷",
          "That's okay. Look out the window with me now? 💗",
        ],
        focus: [
          "Oops{n}, I think you wandered off 🥺 You were doing so well. Back to it?",
          "I see a little detour 🌷 That's okay. Let's finish what you started 💗",
          "You're so close to the end of this focus. Don't let the game steal it 💗",
          'Caught you! But I still believe in you. Back to the task? 🌸',
          "I know it's tempting. You can play after, and it'll feel even better 💗",
          'Little slip, no big deal. Close it, and let\'s keep going together 🌷',
          'Future you will be so proud if you finish this focus 💗',
          "I'm hoping you'll come back to it{n}. I know you can 🥺💗",
        ],
      },
    },
  };

  // Adds the bank to each buddy's English voice: arrays are appended, new keys are added.
  function merge(into, from) {
    for (const [k, v] of Object.entries(from)) {
      if (Array.isArray(v)) into[k] = [...(Array.isArray(into[k]) ? into[k] : []), ...v];
      else if (v && typeof v === 'object') merge((into[k] = into[k] && typeof into[k] === 'object' ? into[k] : {}), v);
      else into[k] = v;
    }
  }
  const persona = root.I18N && root.I18N.persona;
  if (persona && persona.en) for (const [skin, lines] of Object.entries(MOMENTS)) merge((persona.en[skin] = persona.en[skin] || {}), lines);

  root.MomentsBank = MOMENTS;
  if (typeof module !== 'undefined') module.exports = MOMENTS;
})(typeof window !== 'undefined' ? window : globalThis);
