// Feed-a-worry replies. Runs fully offline: it works out what the worry is
// about and answers like a friend would, using the person's name.
(function (root) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Free, confidential support lines in India.
  const HELPLINES_IN = [
    { name: 'Tele-MANAS (Govt. of India, free, 24/7)', number: '14416' },
    { name: 'KIRAN mental health helpline (free, 24/7)', number: '1800-599-0019' },
    { name: 'Vandrevala Foundation (call or WhatsApp, 24/7)', number: '+91 9999 666 555' },
    { name: 'Emergency', number: '112' },
  ];

  // Outside India, show the visitor's own numbers. The country is guessed from
  // the computer's time zone, so nothing is asked for and nothing leaves the PC.
  // [country, emergency, [[helpline, number], ...]]
  const HELP = {
    US: ['the US', '911', [['988 Suicide & Crisis Lifeline (call or text, 24/7)', '988']]],
    CA: ['Canada', '911', [['9-8-8 Suicide Crisis Helpline (call or text, 24/7)', '988']]],
    GB: ['the UK', '999', [['Samaritans (free, 24/7)', '116 123'], ['Shout (text, 24/7)', 'Text SHOUT to 85258']]],
    IE: ['Ireland', '112', [['Samaritans (free, 24/7)', '116 123']]],
    AU: ['Australia', '000', [['Lifeline (24/7)', '13 11 14']]],
    NZ: ['New Zealand', '111', [['Need to talk? (call or text, 24/7)', '1737']]],
    SG: ['Singapore', '995', [['SOS (24/7)', '1767']]],
    AE: ['the UAE', '999', []],
    PH: ['the Philippines', '911', [['NCMH Crisis Hotline (24/7)', '1553']]],
    EU: ['Europe', '112', []],
  };
  function country() {
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* fall back to India */ }
    if (!tz || /^Asia\/(Kolkata|Calcutta)$/.test(tz)) return 'IN';
    const fixed = { 'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Pacific/Auckland': 'NZ', 'Asia/Singapore': 'SG', 'Asia/Dubai': 'AE', 'Asia/Manila': 'PH' };
    if (fixed[tz]) return fixed[tz];
    if (/^Australia\//.test(tz)) return 'AU';
    if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Whitehorse|Yellowknife|Iqaluit)$/.test(tz)) return 'CA';
    if (/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota)|Pacific\/Honolulu|US\/)/.test(tz)) return 'US';
    if (/^Europe\//.test(tz)) return 'EU';
    return 'OTHER';
  }
  const HERE = country();
  const FINDER = { name: 'Find a free helpline near you', number: 'findahelpline.com' };
  const HELPLINES = HERE === 'IN' ? HELPLINES_IN
    : HELP[HERE] ? [...HELP[HERE][2].map(([name, number]) => ({ name, number })), { name: 'Emergency', number: HELP[HERE][1] }, FINDER]
      : [{ name: 'Emergency', number: 'Your local emergency number' }, FINDER];
  // Swap India's numbers in the reply text for the local ones.
  function localNumbers(str) {
    if (HERE === 'IN') return str;
    const sos = HELP[HERE] ? HELP[HERE][1] : null;
    const talk = HELP[HERE] && HELP[HERE][2][0] ? `${HELP[HERE][2][0][0].replace(/ \(.*\)$/, '')} (${HELP[HERE][2][0][1]})` : 'findahelpline.com';
    return str
      .replace(/ ?(The Women Helpline 181 is free and 24\/7 too\.|महिला हेल्पलाइन 181 भी मुफ़्त और 24\/7 है।|Women Helpline 181 bhi free aur 24\/7 hai\.)/g, '')
      .replace(/the Internal Committee \(POSH\)/g, 'HR').replace(/इंटरनल कमेटी \(POSH\)/g, 'HR').replace(/Internal Committee \(POSH\)/g, 'HR')
      .replace(/Tele-MANAS \(14416\)/g, talk)
      .replace(/call 112/g, `call ${sos || 'your local emergency number'}`)
      .replace(/112 पर/g, `${sos || 'स्थानीय इमरजेंसी नंबर'} पर`)
      .replace(/112 pe/g, `${sos || 'local emergency number'} pe`);
  }

  const TOPICS = [
    {
      id: 'crisis',
      words: ['मरना चाहता', 'मरना चाहती', 'जीना नहीं', 'खुदकुशी', 'ख़ुदकुशी', 'आत्महत्या', 'जान दे', 'mar jaunga', 'mar jaungi', 'jaan de dunga', 'jaan de dungi', 'zindagi khatam', 'জীবন শেষ', 'আত্মহত্যা', 'தற்கொலை', 'ఆత్మహత్య', 'ಆತ್ಮಹತ್ಯೆ', 'ആത്മഹത്യ', 'આત્મહત્યા', 'ਖੁਦਕੁਸ਼ੀ', 'ਆਤਮਹੱਤਿਆ', 'kill myself', 'killing myself', 'suicide', 'suicidal', 'end it all', 'end my life', 'want to die', 'wanna die', 'hurt myself', 'self harm', 'self-harm', 'cut myself',
        'no reason to live', "don't want to live", 'dont want to live', 'not worth living', 'better off without me', 'better off dead',
        'khudkushi', 'aatmahatya', 'atmahatya', 'marna chahta', 'marna chahti', 'jeena nahi', 'mar jaana', 'mar jana'],
      serious: true,
    },
    {
      // Someone hurt or harassed them. Comes before work/people so it isn't
      // brushed off as ordinary office stress.
      id: 'harm',
      words: ['harass', 'harassed', 'harassing', 'harassment', 'sexually', 'assault', 'assaulted', 'molest', 'molested', 'abuse', 'abused', 'abusive', 'groped', 'touched me', 'stalking', 'stalker', 'blackmail', 'blackmailing', 'rape', 'raped', 'hits me', 'hit me', 'beats me',
        'chhedkhani', 'chhed', 'chhedta', 'chhedti', 'zabardasti', 'maarta hai', 'marta hai', 'छेड़', 'छेड़छाड़', 'उत्पीड़न', 'बलात्कार', 'जबरदस्ती', 'मारता है'],
      priority: true,
      comfort: [
        "{name}, I'm so sorry. What happened is not okay, and it is not your fault. Not even a little.",
        "That's serious, and you didn't deserve it. I'm really glad you told someone, even if that someone is a little cloud.",
      ],
      steps: [
        'If you are in danger right now, call 112. The Women Helpline 181 is free and 24/7 too. At work, the Internal Committee (POSH) is there exactly for this.',
        'Write down what happened, with dates, while it\'s fresh. You don\'t have to do anything with it yet. It just keeps your options open.',
        'Tell one person you trust. You shouldn\'t have to carry this alone.',
      ],
      asks: ['Are you somewhere safe right now?', 'Want to breathe with me for a minute first?'],
    },
    {
      id: 'deadline',
      words: ['kal tak', 'aaj tak', 'time nahi', 'samay nahi', 'डेडलाइन', 'कल तक', 'समय नहीं', 'टाइम नहीं', 'देर', 'deadline', 'due', 'submit', 'submission', 'late', 'behind', 'overdue', 'by friday', 'by monday', 'tomorrow', 'tonight', 'running out of time', 'no time'],
      comfort: [
        "Ugh, deadlines are the worst, {name}. Your brain's probably replaying the whole to-do list on loop right now.",
        "Okay, that's real pressure. But you've pulled off tight ones before, and the only reason it feels this loud is because you care.",
        "Oof, I get it. The clock feels like it's yelling at you. It's not as hopeless as it feels in this exact minute though, promise.",
      ],
      steps: [
        "Pick the smallest piece of it and do just that for 10 minutes. Not the whole thing. Just one bite.",
        "Decide what 'good enough' looks like for this one. Perfect can wait for a day when you're not drowning.",
        "If it honestly won't fit, send a quick heads-up now. People are way nicer about early warnings than late surprises.",
      ],
      asks: ["What's the very first bit you could knock out?", 'Want to do a quick breathe with me before you dive in?'],
    },
    {
      id: 'work',
      words: ['kaam', 'naukri', 'office', 'boss', 'sir', 'काम', 'नौकरी', 'ऑफिस', 'बॉस', 'मीटिंग', 'work', 'job', 'boss', 'manager', 'meeting', 'client', 'project', 'presentation', 'review', 'appraisal', 'promotion', 'fired', 'layoff', 'laid off', 'coworker', 'colleague', 'team', 'emails', 'inbox', 'workload', 'office', 'hike'],
      comfort: [
        "Work stuff has a sneaky way of following you everywhere, huh {name}? No wonder it's stuck in your head.",
        "That sounds genuinely draining. You're allowed to find this hard. It doesn't mean you're bad at your job.",
        "Honestly? That would get to anyone. You're not overreacting.",
      ],
      steps: [
        "Write down the one thing that would make tomorrow 10% easier and do only that first.",
        "Close every tab you don't need for the next 20 minutes. Less stuff in view, less stuff shouting at you.",
        "If someone else is part of this, a short, honest message usually helps more than another hour of worrying.",
      ],
      asks: ['Is it the work itself or the people around it?', 'Want me to remind you to take a proper break later?'],
    },
    {
      id: 'study',
      words: ['padhai', 'pariksha', 'पढ़ाई', 'परीक्षा', 'एग्ज़ाम', 'नंबर', 'रिज़ल्ट', 'exam', 'exams', 'test', 'grade', 'grades', 'marks', 'result', 'results', 'study', 'studying', 'assignment', 'homework', 'college', 'university', 'school', 'thesis', 'interview', 'placement', 'placements'],
      comfort: [
        "Exams and stuff that 'decides things' are so stressful, {name}. Of course it's on your mind.",
        "Hey, one result doesn't get to decide how smart or capable you are. Seriously.",
        "You've gotten through hard ones before. Past you would totally vouch for you right now.",
      ],
      steps: [
        'Pick one topic, give it 25 focused minutes, then take a real break. I\'ll keep watch.',
        'Try explaining one idea out loud like you\'re teaching me. It sticks better, and I\'m a great listener.',
      ],
      asks: ["What's the topic that scares you most?", 'Want to do one round of breathing first?'],
    },
    {
      id: 'money',
      words: ['paisa', 'paise', 'paison', 'kiraya', 'udhaar', 'karza', 'पैसा', 'पैसे', 'किराया', 'उधार', 'कर्ज़', 'कर्ज', 'सैलरी', 'money', 'rent', 'bill', 'bills', 'debt', 'loan', 'emi', 'salary', 'pay', 'paid', 'broke', 'afford', 'expenses', 'savings', 'bank', 'credit card'],
      comfort: [
        "Money worries are heavy, {name}, because they feel like they touch everything. That's a lot to carry around.",
        "Ugh, yeah. Money stress is the kind that sits in your chest. You're not dumb for worrying about it.",
      ],
      steps: [
        'Write down the one number that scares you most. Seeing it plainly is usually less scary than the fog around it.',
        'Pick one small, concrete thing for this week: one call, one email, or one bill to check. Just one.',
      ],
      asks: ['Is it more of a this-month thing or a long-term thing?'],
    },
    {
      id: 'people',
      words: ['dost', 'ghar', 'ghar wale', 'gharwale', 'mummy', 'papa', 'maa', 'bhai', 'behen', 'jhagda', 'akela', 'akeli', 'दोस्त', 'घर', 'घरवाले', 'मम्मी', 'पापा', 'माँ', 'भाई', 'बहन', 'झगड़ा', 'अकेला', 'अकेली', 'friend', 'friends', 'partner', 'boyfriend', 'girlfriend', 'wife', 'husband', 'relationship', 'breakup', 'broke up', 'fight', 'argument', 'mom', 'dad', 'mother', 'father', 'parents', 'family', 'brother', 'sister', 'ignored', 'lonely', 'alone', 'nobody', 'no one'],
      comfort: [
        "Stuff with people we love hurts the most, {name}. It's okay that it's sitting with you.",
        "Feeling disconnected is really hard. For what it's worth, I'm right here and I'm not going anywhere.",
        "That sounds painful. You don't have to have it all figured out right now.",
      ],
      steps: [
        "If there's something you wish you could say, try writing it out first. You don't have to send it.",
        'Think of one person who usually makes you feel lighter, and send them a tiny hello. Even just a meme.',
      ],
      asks: ['Do you want to talk to them about it, or just let it out here?'],
    },
    {
      id: 'health',
      words: ['neend', 'thak', 'thaka', 'thaki', 'bimar', 'dard', 'tension', 'नींद', 'थका', 'थकी', 'थकान', 'बीमार', 'दर्द', 'टेंशन', 'घबराहट', 'sick', 'ill', 'fever', 'health', 'doctor', 'hospital', 'pain', 'headache', 'tired', 'exhausted', 'sleep', 'insomnia', "can't sleep", 'cant sleep', 'burnout', 'burned out', 'burnt out', 'anxious', 'anxiety', 'panic', 'overwhelmed', 'stressed'],
      comfort: [
        "Hey {name}, running on empty makes literally everything harder. Of course you're struggling.",
        "Your body and brain are waving a little flag at you. Being this tired or on edge is real, not weakness.",
        "That sounds exhausting. Be a bit gentle with yourself today, okay?",
      ],
      steps: [
        'Drink a glass of water and drop your shoulders. Tiny, I know, but it helps.',
        'Try 5-4-3-2-1 with me: 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.',
        "If this has been going on for a while, it's really worth talking to a doctor. You deserve proper support.",
      ],
      asks: ['When did you last take a real break?', 'Want to breathe with me for a minute?'],
    },
    {
      id: 'self',
      words: ['bekaar hoon', 'kuch nahi kar sakta', 'kuch nahi kar sakti', 'nalayak', 'बेकार हूँ', 'नालायक', 'कुछ नहीं कर सकता', 'कुछ नहीं कर सकती', 'not good enough', 'failure', 'failed', 'stupid', 'useless', 'worthless', 'imposter', 'impostor', 'behind everyone', 'hate myself', "can't do", 'cant do', 'cannot do', 'mess up', 'messed up', 'mistake', 'embarrassed', 'loser'],
      comfort: [
        "Hey. That voice in your head is being really mean to you, {name}. You'd never talk to a friend like that.",
        "Messing up is just proof you're actually trying things. It doesn't make you any less.",
        "I've seen you show up every day. That counts for way more than you're giving yourself credit for.",
      ],
      steps: [
        'Write down one thing you handled well this week. Small totally counts.',
        "Ask yourself what you'd tell a friend who said this, and then say that to yourself. I'll wait.",
      ],
      asks: ['What would you tell me if I said that about myself?'],
    },
    {
      id: 'future',
      words: ['bhavishya', 'aage kya', 'darr', 'dar lag', 'डर', 'भविष्य', 'आगे क्या', 'future', 'what if', 'career', 'decision', 'decide', 'choice', 'uncertain', 'uncertainty', 'scared', 'afraid', 'worried', 'nervous', 'confused', 'lost'],
      comfort: [
        "Not knowing how things will turn out is one of the hardest feelings, {name}. You don't have to solve the whole future today.",
        "It's okay to not have it all mapped out. Pretty much nobody does, they're just better at hiding it.",
      ],
      steps: [
        'Make two quick lists: stuff you can control and stuff you can\'t. Let the second list go for tonight.',
        'Just decide the very next step. Future you can figure out the rest when they get there.',
      ],
      asks: ['What feels like the scariest "what if" right now?'],
    },
  ];

  const GENERAL = {
    comfort: [
      "That's been sitting on you, huh {name}? Thanks for letting me have it.",
      "Big or small, if it's bugging you, it matters. I'm glad you said it out loud.",
      "You're carrying more than people can see. It makes total sense to feel this way.",
    ],
    steps: [
      'Take one slow breath with me and pick the smallest thing you can do about it today.',
      "Jot it down somewhere and give yourself permission to come back to it later. It'll keep, I promise.",
      'Stand up, stretch, look at something far away for a sec. Then come back. Fresh eyes help.',
    ],
    asks: ["Got another one for me? I'm still hungry.", 'Want to breathe with me for a minute?'],
  };

  // Hindi and Hinglish versions of every topic. English lives in TOPICS above.
  const LOCAL = {
    hi: {
      harm: {
        comfort: ['{name}, मुझे बहुत अफ़सोस है। जो हुआ वो ठीक नहीं है, और इसमें तुम्हारी कोई ग़लती नहीं है। ज़रा भी नहीं।', 'ये गंभीर है, और तुम्हारे साथ ऐसा नहीं होना चाहिए था। अच्छा किया जो तुमने किसी को बताया।'],
        steps: ['अगर अभी ख़तरा है, तो 112 पर कॉल करो। महिला हेल्पलाइन 181 भी मुफ़्त और 24/7 है। ऑफ़िस में, इंटरनल कमेटी (POSH) ठीक इसी के लिए है।', 'जो हुआ उसे तारीख़ों के साथ लिख लो। अभी कुछ करना ज़रूरी नहीं, बस रास्ते खुले रहते हैं।', 'किसी एक भरोसेमंद इंसान को बताओ। ये अकेले उठाना ज़रूरी नहीं।'],
        asks: ['क्या तुम अभी सुरक्षित जगह पर हो?', 'पहले एक मिनट मेरे साथ साँस लोगे?'],
      },
      deadline: {
        comfort: ['उफ़, डेडलाइन सबसे बुरी चीज़ है, {name}। दिमाग़ में पूरी लिस्ट बार-बार घूम रही होगी ना।', 'हाँ, ये सच में प्रेशर वाली बात है। पर तुमने पहले भी ऐसे मुश्किल वाले निकाले हैं, और ये इतना भारी इसलिए लग रहा है क्योंकि तुम्हें फ़र्क पड़ता है।'],
        steps: ['सबसे छोटा हिस्सा चुनो और बस 10 मिनट उस पर काम करो। पूरा नहीं, बस एक टुकड़ा।', 'तय करो कि इस बार "काफ़ी अच्छा" कैसा दिखेगा। परफ़ेक्ट किसी और दिन।', 'अगर सच में नहीं हो पाएगा, तो अभी एक छोटा सा मैसेज भेज दो। पहले बताना हमेशा बेहतर है।'],
        asks: ['सबसे पहले कौन सा छोटा हिस्सा निपटा सकते हो?', 'शुरू करने से पहले एक बार साथ में साँस लें?'],
      },
      work: {
        comfort: ['काम की टेंशन हर जगह पीछे-पीछे आ जाती है ना, {name}? कोई हैरानी नहीं कि ये दिमाग़ में अटका है।', 'ये सच में थका देने वाला लगता है। मुश्किल लगना ठीक है, इसका मतलब ये नहीं कि तुम अपने काम में अच्छे नहीं हो।', 'सच कहूँ? ये किसी को भी परेशान कर देता। तुम ज़्यादा नहीं सोच रहे।'],
        steps: ['वो एक चीज़ लिखो जो कल को 10% आसान बना दे, और सबसे पहले बस वही करो।', 'अगले 20 मिनट के लिए फ़ालतू टैब बंद कर दो। कम चीज़ें सामने, कम शोर।', 'अगर इसमें कोई और शामिल है, तो एक छोटा सा सच्चा मैसेज अक्सर एक घंटे की चिंता से ज़्यादा मदद करता है।'],
        asks: ['काम ख़ुद भारी है या आसपास के लोग?', 'बाद में ठीक से ब्रेक लेने की याद दिलाऊँ?'],
      },
      study: {
        comfort: ['परीक्षा और ऐसी चीज़ें जो "सब तय करती हैं" बहुत टेंशन देती हैं, {name}। दिमाग़ में होना स्वाभाविक है।', 'सुनो, एक रिज़ल्ट ये तय नहीं करता कि तुम कितने काबिल हो। सच में।'],
        steps: ['एक टॉपिक चुनो, 25 मिनट पूरा ध्यान दो, फिर असली ब्रेक लो। मैं नज़र {g:रखूँगा|रखूँगी}।', 'एक कॉन्सेप्ट मुझे ज़ोर से समझाओ जैसे मैं स्टूडेंट हूँ। याद भी रहेगा, और मैं {g:अच्छा सुनने वाला|अच्छी सुनने वाली} हूँ।'],
        asks: ['कौन सा टॉपिक सबसे ज़्यादा डराता है?'],
      },
      money: {
        comfort: ['पैसों की चिंता भारी होती है, {name}, क्योंकि लगता है ये हर चीज़ को छूती है।', 'हाँ, पैसों की टेंशन सीने पर बैठ जाती है। इसकी फ़िक्र करना बेवकूफ़ी नहीं है।'],
        steps: ['वो एक नंबर लिख दो जो सबसे ज़्यादा डराता है। साफ़ देखना अक्सर धुंधले डर से कम डरावना होता है।', 'इस हफ़्ते के लिए एक छोटा सा काम चुनो: एक कॉल, एक ईमेल, या एक बिल चेक करना। बस एक।'],
        asks: ['ये इस महीने की बात है या लंबे समय की?'],
      },
      people: {
        comfort: ['जिनसे प्यार करते हैं, उनसे जुड़ी बातें सबसे ज़्यादा चुभती हैं, {name}। इसका मन में रहना ठीक है।', 'अकेला महसूस करना बहुत मुश्किल है। मैं यहीं हूँ, कहीं नहीं जा {g:रहा|रही}।'],
        steps: ['जो कहना चाहते हो, पहले लिख के देखो। भेजना ज़रूरी नहीं।', 'किसी एक इंसान के बारे में सोचो जिससे मन हल्का होता है, और उसे एक छोटा सा हाय भेज दो।'],
        asks: ['उनसे बात करना चाहोगे, या बस यहाँ मन हल्का करना है?'],
      },
      health: {
        comfort: ['सुनो {name}, ख़ाली टंकी पर चलना हर चीज़ मुश्किल बना देता है। परेशान होना स्वाभाविक है।', 'इतना थकना या बेचैन होना असली है, कमज़ोरी नहीं। आज ख़ुद के साथ थोड़ा नरम रहना, ठीक है?'],
        steps: ['एक गिलास पानी पियो और कंधे ढीले छोड़ो। छोटा है, पर मदद करता है।', 'मेरे साथ 5-4-3-2-1 करो: 5 चीज़ें देखो, 4 छुओ, 3 सुनो, 2 सूँघो, 1 चखो।', 'अगर ये काफ़ी समय से चल रहा है, तो डॉक्टर से बात ज़रूर करना। तुम्हें सही मदद मिलनी चाहिए।'],
        asks: ['आख़िरी बार असली ब्रेक कब लिया था?', 'एक मिनट मेरे साथ साँस लोगे?'],
      },
      self: {
        comfort: ['सुनो। तुम्हारे दिमाग़ की वो आवाज़ तुम्हारे साथ बहुत बुरा बर्ताव कर रही है, {name}। तुम किसी दोस्त से ऐसे बात कभी नहीं करते।', 'ग़लतियाँ करना बस ये दिखाता है कि तुम कोशिश कर रहे हो। इससे तुम कम नहीं हो जाते।'],
        steps: ['इस हफ़्ते की एक चीज़ लिखो जो तुमने अच्छे से संभाली। छोटी भी चलेगी।', 'सोचो अगर कोई दोस्त यही कहता तो तुम उसे क्या कहते, और फिर वही ख़ुद से कहो।'],
        asks: ['अगर मैं अपने बारे में ऐसा {g:कहता|कहती}, तो तुम मुझे क्या कहते?'],
      },
      future: {
        comfort: ['आगे क्या होगा ये न जानना सबसे मुश्किल एहसासों में से है, {name}। पूरा भविष्य आज ही नहीं सुलझाना है।', 'सब कुछ तय न होना ठीक है। सच में किसी के पास पूरा नक्शा नहीं होता।'],
        steps: ['दो लिस्ट बनाओ: जो तुम्हारे हाथ में है और जो नहीं। आज रात दूसरी वाली को जाने दो।', 'बस अगला एक कदम तय करो। बाक़ी आगे वाला तुम देख लेगा।'],
        asks: ['अभी सबसे डरावना "अगर ऐसा हुआ तो" क्या है?'],
      },
      general: {
        comfort: ['ये काफ़ी समय से मन पर था ना, {name}? मुझे देने के लिए शुक्रिया।', 'छोटी हो या बड़ी, अगर परेशान कर रही है तो मायने रखती है। अच्छा किया जो बोल दिया।', 'तुम जितना दिखता है उससे ज़्यादा उठा रहे हो। ऐसा महसूस करना बिल्कुल ठीक है।'],
        steps: ['मेरे साथ एक धीमी साँस लो और आज इसके लिए सबसे छोटा कदम चुनो।', 'इसे कहीं लिख लो और ख़ुद को इजाज़त दो कि बाद में देखोगे। ये कहीं नहीं भागेगी।'],
        asks: ['एक और है मेरे लिए? मुझे अभी भी भूख है।', 'एक मिनट मेरे साथ साँस लोगे?'],
      },
      openers: ['*नम नम*', '*गप*', '*कुरकुर*', '*चप चप*'],
      reflects: ['"{q}"... गायब। मैंने खा लिया।', 'ठीक है, "{q}" अब मेरे पेट में है।', '"{q}"? अगले कुछ मिनट ये तुम्हारी नहीं, मेरी टेंशन है।'],
      heavy: 'अरे, ये तो बहुत ज़्यादा लग रहा है। ',
      crisis: {
        reflect: '{name}, मुझे सच में बहुत अच्छा लगा कि तुमने मुझे बताया।',
        comfort: 'मुझे तुम्हारी परवाह है, और मैं नहीं {g:चाहता|चाहती} कि तुम ये अकेले झेलो। प्लीज़ अभी किसी से बात करो। ये मुफ़्त और गोपनीय हैं, और ठीक इसी के लिए हैं:',
        step: 'अगर लगे कि तुम कुछ कर बैठोगे, तो 112 पर कॉल करो या नज़दीकी अस्पताल जाओ। और हो सके तो पास में किसी को बताओ कि तुम कैसा महसूस कर रहे हो।',
        ask: 'मैं यहीं तुम्हारे साथ हूँ।',
      },
      otherLang: 'मैं अभी ये भाषा सीख {g:रहा|रही} हूँ, पर मैं सुन {g:रहा|रही} हूँ। ',
    },
    hinglish: {
      harm: {
        comfort: ['{name}, mujhe bahut afsos hai. Jo hua wo theek nahi hai, aur isme tumhari koi galti nahi hai. Zara bhi nahi.', 'Ye serious hai, aur tumhare saath aisa nahi hona chahiye tha. Accha kiya jo tumne kisi ko bataya.'],
        steps: ['Agar abhi khatra hai, toh 112 pe call karo. Women Helpline 181 bhi free aur 24/7 hai. Office mein, Internal Committee (POSH) bilkul isi ke liye hai.', 'Jo hua use dates ke saath likh lo. Abhi kuch karna zaroori nahi, bas options khule rehte hain.', 'Kisi ek trusted insaan ko batao. Ye akele uthana zaroori nahi.'],
        asks: ['Kya tum abhi safe jagah pe ho?', 'Pehle ek minute mere saath saans loge?'],
      },
      deadline: {
        comfort: ['Uff, deadlines sabse bekaar cheez hai, {name}. Dimaag mein poori list baar baar ghoom rahi hogi na.', 'Haan, ye sach mein pressure wali baat hai. Par tumne pehle bhi aise tight wale nikaale hain, aur ye itna heavy isliye lag raha kyunki tumhe farak padta hai.'],
        steps: ['Sabse chhota part chuno aur bas 10 minute uspe kaam karo. Poora nahi, bas ek tukda.', 'Decide karo ki is baar "good enough" kaisa dikhega. Perfect kisi aur din.', 'Agar sach mein nahi ho payega, toh abhi ek chhota sa heads-up bhej do. Pehle batana hamesha better hai.'],
        asks: ['Sabse pehle kaunsa chhota part nipta sakte ho?', 'Start karne se pehle ek baar saath mein saans lein?'],
      },
      work: {
        comfort: ['Kaam ki tension har jagah peeche peeche aa jaati hai na, {name}? Koi surprise nahi ki dimaag mein atka hai.', 'Ye sach mein draining lagta hai. Mushkil lagna theek hai, iska matlab ye nahi ki tum apne kaam mein acche nahi ho.', 'Sach bolun? Ye kisi ko bhi pareshaan kar deta. Tum overthink nahi kar rahe.'],
        steps: ['Wo ek cheez likho jo kal ko 10% easy bana de, aur sabse pehle bas wahi karo.', 'Agle 20 minute ke liye faltu tabs band kar do. Kam cheezein saamne, kam shor.', 'Agar isme koi aur involved hai, toh ek chhota honest message aksar ek ghante ki tension se zyada help karta hai.'],
        asks: ['Kaam khud heavy hai ya aas paas ke log?', 'Baad mein proper break lene ka reminder doon?'],
      },
      study: {
        comfort: ['Exams aur aisi cheezein jo "sab decide karti hain" bahut tension deti hain, {name}. Dimaag mein hona normal hai.', 'Suno, ek result ye decide nahi karta ki tum kitne capable ho. Seriously.'],
        steps: ['Ek topic chuno, 25 minute full focus, phir asli break. Main nazar {g:rakhunga|rakhungi}.', 'Ek concept mujhe zor se samjhao jaise main student hoon. Yaad bhi rahega, aur main accha listener hoon.'],
        asks: ['Kaunsa topic sabse zyada darata hai?'],
      },
      money: {
        comfort: ['Paison ki tension heavy hoti hai, {name}, kyunki lagta hai ye har cheez ko touch karti hai.', 'Haan yaar, paison ka stress seene pe baith jaata hai. Iski fikar karna bewakoofi nahi hai.'],
        steps: ['Wo ek number likh do jo sabse zyada darata hai. Saaf dekhna aksar dhundhle darr se kam scary hota hai.', 'Is hafte ke liye ek chhota kaam chuno: ek call, ek email, ya ek bill check karna. Bas ek.'],
        asks: ['Ye is mahine ki baat hai ya long term ki?'],
      },
      people: {
        comfort: ['Jinse pyaar karte hain unse judi baatein sabse zyada chubhti hain, {name}. Iska mann mein rehna theek hai.', 'Akela feel karna bahut mushkil hai. Main yahin hoon, kahin nahi ja {g:raha|rahi}.'],
        steps: ['Jo kehna chahte ho, pehle likh ke dekho. Bhejna zaroori nahi.', 'Kisi ek insaan ke baare mein socho jisse mann halka hota hai, aur usse ek chhota sa hi bhej do. Ek meme bhi chalega.'],
        asks: ['Unse baat karna chahoge, ya bas yahan mann halka karna hai?'],
      },
      health: {
        comfort: ['Suno {name}, khaali tanki pe chalna har cheez mushkil bana deta hai. Pareshaan hona normal hai.', 'Itna thakna ya bechain hona real hai, kamzori nahi. Aaj khud ke saath thoda soft rehna, okay?'],
        steps: ['Ek glass paani piyo aur shoulders dheele chhodo. Chhota hai, par help karta hai.', 'Mere saath 5-4-3-2-1 karo: 5 cheezein dekho, 4 chhuo, 3 suno, 2 sungho, 1 chakho.', 'Agar ye kaafi time se chal raha hai, toh doctor se baat zaroor karna. Tumhe sahi support milna chahiye.'],
        asks: ['Last time proper break kab liya tha?', 'Ek minute mere saath saans loge?'],
      },
      self: {
        comfort: ['Suno. Tumhare dimaag ki wo awaaz tumhare saath bahut bura behave kar rahi hai, {name}. Tum kisi dost se aise kabhi baat nahi karte.', 'Galtiyan karna bas ye dikhata hai ki tum try kar rahe ho. Isse tum kam nahi ho jaate.'],
        steps: ['Is hafte ki ek cheez likho jo tumne acche se handle ki. Chhoti bhi chalegi.', 'Socho agar koi dost yahi kehta toh tum use kya kehte, aur phir wahi khud se kaho.'],
        asks: ['Agar main apne baare mein aisa {g:kehta|kehti}, toh tum mujhe kya kehte?'],
      },
      future: {
        comfort: ['Aage kya hoga ye na jaanna sabse mushkil feelings mein se hai, {name}. Poora future aaj hi solve nahi karna.', 'Sab kuch figure out na hona theek hai. Sach mein kisi ke paas poora map nahi hota.'],
        steps: ['Do list banao: jo tumhare haath mein hai aur jo nahi. Aaj raat doosri wali ko jaane do.', 'Bas agla ek step decide karo. Baaki aage wala tum dekh lega.'],
        asks: ['Abhi sabse scary "agar aisa hua toh" kya hai?'],
      },
      general: {
        comfort: ['Ye kaafi time se mann pe tha na, {name}? Mujhe dene ke liye thanks.', 'Chhoti ho ya badi, agar pareshaan kar rahi hai toh matter karti hai. Accha kiya jo bol diya.', 'Tum jitna dikhta hai usse zyada utha rahe ho. Aisa feel karna bilkul theek hai.'],
        steps: ['Mere saath ek slow saans lo aur aaj iske liye sabse chhota step chuno.', 'Ise kahin likh lo aur khud ko permission do ki baad mein dekhoge. Ye kahin nahi bhaagegi.'],
        asks: ['Ek aur hai mere liye? Mujhe abhi bhi bhookh hai.', 'Ek minute mere saath saans loge?'],
      },
      openers: ['*nom nom*', '*gulp*', '*kurkur*', '*chomp*'],
      reflects: ['"{q}"... gayab. Maine kha liya.', 'Theek hai, "{q}" ab mere pet mein hai.', '"{q}"? Agle kuch minute ye tumhari nahi, meri tension hai.'],
      heavy: 'Arre, ye toh bahut zyada lag raha hai. ',
      crisis: {
        reflect: '{name}, mujhe sach mein bahut accha laga ki tumne mujhe bataya.',
        comfort: 'Mujhe tumhari parwah hai, aur main nahi {g:chahta|chahti} ki tum ye akele jhelo. Please abhi kisi se baat karo. Ye free aur confidential hain, aur bilkul isi ke liye hain:',
        step: 'Agar lage ki tum kuch kar baithoge, toh 112 pe call karo ya nazdeeki hospital jao. Aur ho sake toh paas mein kisi ko batao ki tum kaisa feel kar rahe ho.',
        ask: 'Main yahin tumhare saath hoon.',
      },
      otherLang: 'Main abhi ye language seekh {g:raha|rahi} hoon, par main sun {g:raha|rahi} hoon. ',
    },
  };

  const OPENERS = ['*munch munch*', '*gulp*', '*crunch crunch*', '*nom nom*', '*chomp*'];
  const REFLECTS = [
    '"{q}"... gone. I ate it.',
    'Okay, "{q}" is officially in my tummy now.',
    '"{q}"? Not your problem for the next few minutes. It\'s mine now.',
  ];
  const EN_CRISIS = {
    reflect: "{name}, I'm really, really glad you told me.",
    comfort: "I care about you, and I don't want you to go through this alone. Please talk to someone right now. These are free and confidential, and they're there for exactly this:",
    step: 'If you feel like you might act on it, call 112 or go to the nearest hospital. And if you can, tell someone near you how you feel.',
    ask: "I'll stay right here with you.",
  };
  const FALLBACK_NAME = { en: 'friend', hi: 'दोस्त', hinglish: 'dost' };


  // Extra replies for every topic, so feeding Mochi never feels repetitive.
  const MORE = {
    en: {
      deadline: {
        comfort: [
          "Deadlines are just dates someone typed into a calendar, {name}. You're a whole person. You'll outlast this one.",
          "The panic is loud, but it's not in charge. You are. And you've got more time than the panic says.",
        ],
        steps: ["Set a 25-minute timer and only work on the part that scares you least. Momentum first, bravery later.", "Write the three things that actually HAVE to be done. Cross off anything that's just 'nice to have'."],
        asks: ['Is it the amount of work, or not knowing where to start?', "What would 'done for today' look like?"],
      },
      work: {
        comfort: ["You give that job a lot of yourself, {name}. Make sure you're keeping some for you too.", "Some days work feels like pushing a cloud uphill. Trust me, I'd know. It's not you, it's the hill."],
        steps: ["Pick the one task you've been avoiding and just open it. Opening counts. Then close your eyes for five seconds.", 'Step away from the desk for 3 minutes. Literally walk. Problems shrink a little when you come back.'],
        asks: ['If a friend told you this about their job, what would you tell them?'],
      },
      study: {
        comfort: ["Your brain isn't a hard drive, {name}. It's allowed to need breaks to save things.", "Studying is just future-you collecting tiny gifts from present-you. And you're doing it."],
        steps: ['Explain one topic out loud to me in under a minute. Whatever you can explain, you know.', 'Do a practice question you can definitely get right first. Warm-up wins count.'],
        asks: ['How long have you been studying without a real break?'],
      },
      money: {
        comfort: ["Money stress makes everything feel urgent, {name}. But one step at a time still gets you there.", "Your worth isn't your bank balance. Not even a little bit."],
        steps: ["Open your banking app, look at the real number, then close it. Facing it is half the battle.", 'Pick one small expense you can pause this month. Little leaks matter.'],
        asks: ['Is there someone you trust you could talk this through with?'],
      },
      people: {
        comfort: ["People can be complicated, {name}. Caring about them is what makes it hurt, and that's a good thing about you.", "You can't control how they act. But you get to decide how much space they get in your head today."],
        steps: ["Write the message you wish you could send, then sleep on it before sending anything.", 'Do one kind thing for yourself tonight. Exactly what you would do for a friend going through this.'],
        asks: ['What do you need from them that you\'re not getting?'],
      },
      health: {
        comfort: ["Your body has been carrying you through all of this, {name}. It's okay if it's asking for a break.", "Rest isn't lazy. Rest is maintenance. Even clouds need to drift sometimes."],
        steps: ['Breathe in for 4, hold for 4, out for 6. Three times. I\'ll do it with you.', 'Close your eyes for 60 seconds. No phone, no screen. Just dark and quiet.'],
        asks: ['When did you last sleep properly?'],
      },
      self: {
        comfort: ["Imagine I said that about myself. You'd hug me and tell me to stop. Let me do the same for you, {name}.", "You're judging your behind-the-scenes against everyone else's highlight reel. That's not a fair fight."],
        steps: ['Write down one compliment someone gave you that you secretly kept. Read it twice.', 'Swap "I should have" for "next time I\'ll try". Same lesson, way less weight.'],
        asks: ['What would you say if your best friend felt this way about themselves?'],
      },
      future: {
        comfort: ["The future is a fog, {name}. And hey, I'm basically fog. It's not as scary up close.", "You've survived every single hard day so far. That's a 100% record."],
        steps: ['Write the worst case, the best case, and the most likely case. The most likely one is usually pretty okay.', 'Do one thing today that future-you will thank you for. Even something tiny.'],
        asks: ['What part of the future do you actually get to shape this week?'],
      },
      general: {
        comfort: ["You don't have to have it all figured out, {name}. You just have to get through today, and you're doing it.", "That sounds heavy. Thanks for handing a bit of it to me. I've got room."],
        steps: ['Put on one song you love and do nothing else for its whole length.', 'Write it down in one sentence. Problems in one sentence look smaller than problems in your head.'],
        asks: ['Is this a today-worry or a someday-worry?'],
      },
      openers: ['*slurp*', '*om nom nom*', '*crunch*', '*gobble gobble*', '*chews thoughtfully*'],
      reflects: ['"{q}"? Delicious. Spicy, but delicious.', 'Mmm, "{q}". Tastes like stress. Gone now.', 'I took "{q}" off your plate. Literally. Into my tummy.', '"{q}"... chewed, swallowed, filed under "not your problem right now".'],
    },
    hi: {
      deadline: { comfort: ['डेडलाइन बस कैलेंडर की एक तारीख़ है, {name}। तुम पूरे इंसान हो। तुम इससे आगे निकल जाओगे।'], steps: ['25 मिनट का टाइमर लगाओ और सबसे कम डरावने हिस्से पर काम करो। पहले रफ़्तार, हिम्मत बाद में।'], asks: ['काम ज़्यादा है, या समझ नहीं आ रहा कहाँ से शुरू करें?'] },
      work: { comfort: ['तुम इस काम को अपना बहुत कुछ देते हो, {name}। थोड़ा अपने लिए भी बचा के रखना।'], steps: ['3 मिनट के लिए डेस्क से उठ जाओ। सच में चलो। वापस आओगे तो मुश्किल थोड़ी छोटी लगेगी।'], asks: ['अगर दोस्त अपने काम के बारे में ये कहता, तो तुम उसे क्या कहते?'] },
      study: { comfort: ['तुम्हारा दिमाग़ हार्ड ड्राइव नहीं है, {name}। उसे भी सेव करने के लिए ब्रेक चाहिए।'], steps: ['एक टॉपिक मुझे एक मिनट में समझाओ। जो समझा सको, वो आता है।'], asks: ['कब से बिना ब्रेक के पढ़ रहे हो?'] },
      money: { comfort: ['तुम्हारी क़ीमत तुम्हारे बैंक बैलेंस से नहीं है। ज़रा भी नहीं।'], steps: ['इस महीने एक छोटा ख़र्चा चुनो जिसे रोक सकते हो। छोटे रिसाव मायने रखते हैं।'], asks: ['कोई भरोसेमंद है जिससे इस बारे में बात कर सको?'] },
      people: { comfort: ['लोग उलझे हुए होते हैं, {name}। तुम्हें फ़र्क पड़ता है, इसीलिए दुखता है, और ये तुम्हारी अच्छी बात है।'], steps: ['जो मैसेज भेजना चाहते हो वो लिखो, और भेजने से पहले एक रात सो जाओ।'], asks: ['उनसे तुम्हें क्या चाहिए जो मिल नहीं रहा?'] },
      health: { comfort: ['आराम आलस नहीं है। आराम देखभाल है। बादलों को भी कभी-कभी बहना पड़ता है।'], steps: ['4 गिनती साँस अंदर, 4 रोको, 6 में बाहर। तीन बार। मैं साथ हूँ।'], asks: ['आख़िरी बार ठीक से कब सोए थे?'] },
      self: { comfort: ['तुम अपने पर्दे के पीछे की ज़िंदगी को दूसरों की हाइलाइट रील से तौल रहे हो। ये बराबर की लड़ाई नहीं है।'], steps: ['"मुझे करना चाहिए था" को "अगली बार कोशिश करूँगा" से बदलो। वही सीख, बहुत कम बोझ।'], asks: ['अगर तुम्हारा सबसे अच्छा दोस्त ख़ुद के बारे में ऐसा सोचता, तो तुम क्या कहते?'] },
      future: { comfort: ['भविष्य एक कोहरा है, {name}। और मैं तो ख़ुद कोहरा हूँ। पास से इतना डरावना नहीं।', 'तुम अब तक हर मुश्किल दिन से निकले हो। सौ प्रतिशत रिकॉर्ड।'], steps: ['सबसे बुरा, सबसे अच्छा और सबसे मुमकिन नतीजा लिखो। सबसे मुमकिन वाला अक्सर ठीक-ठाक होता है।'], asks: ['इस हफ़्ते भविष्य का कौन सा हिस्सा तुम्हारे हाथ में है?'] },
      general: { comfort: ['सब कुछ आज ही सुलझाना ज़रूरी नहीं, {name}। बस आज निकालना है, और तुम निकाल रहे हो।'], steps: ['अपना पसंदीदा एक गाना लगाओ और उसके ख़त्म होने तक कुछ मत करो।'], asks: ['ये आज की चिंता है या किसी दिन की?'] },
      openers: ['*सुड़प*', '*गटक*', '*चबा-चबा के*'],
      reflects: ['"{q}"? स्वादिष्ट। तीखा, पर स्वादिष्ट।', 'म्म्म, "{q}"। टेंशन जैसा स्वाद। अब गायब।', '"{q}" तुम्हारी प्लेट से हटा दिया। सीधा मेरे पेट में।'],
    },
    hinglish: {
      deadline: { comfort: ['Deadline bas calendar ki ek date hai, {name}. Tum poore insaan ho. Tum isse aage nikal jaoge.'], steps: ['25 minute ka timer lagao aur sabse kam scary part pe kaam karo. Pehle momentum, himmat baad mein.'], asks: ['Kaam zyada hai, ya samajh nahi aa raha kahan se shuru karein?'] },
      work: { comfort: ['Tum is kaam ko apna bahut kuch dete ho, {name}. Thoda apne liye bhi bacha ke rakhna.'], steps: ['3 minute ke liye desk se uth jao. Sach mein chalo. Wapas aaoge toh problem thodi chhoti lagegi.'], asks: ['Agar dost apne kaam ke baare mein ye kehta, toh tum use kya kehte?'] },
      study: { comfort: ['Tumhara dimaag hard drive nahi hai, {name}. Use bhi save karne ke liye break chahiye.'], steps: ['Ek topic mujhe ek minute mein samjhao. Jo samjha sako, wo aata hai.'], asks: ['Kab se bina break ke padh rahe ho?'] },
      money: { comfort: ['Tumhari value tumhare bank balance se nahi hai. Zara bhi nahi.'], steps: ['Is mahine ek chhota kharcha chuno jo rok sakte ho. Chhote leaks matter karte hain.'], asks: ['Koi trusted hai jisse is baare mein baat kar sako?'] },
      people: { comfort: ['Log complicated hote hain, {name}. Tumhe farak padta hai, isliye dukhta hai, aur ye tumhari acchi baat hai.'], steps: ['Jo message bhejna chahte ho wo likho, aur bhejne se pehle ek raat so jao.'], asks: ['Unse tumhe kya chahiye jo mil nahi raha?'] },
      health: { comfort: ['Aaram aalas nahi hai. Aaram maintenance hai. Clouds ko bhi kabhi kabhi behna padta hai.'], steps: ['4 count saans andar, 4 roko, 6 mein bahar. Teen baar. Main saath hoon.'], asks: ['Last time theek se kab soye the?'] },
      self: { comfort: ['Tum apni behind-the-scenes life ko doosron ki highlight reel se compare kar rahe ho. Ye fair fight nahi hai.'], steps: ['"Mujhe karna chahiye tha" ko "agli baar try karunga" se badlo. Wahi seekh, bahut kam bojh.'], asks: ['Agar tumhara best friend khud ke baare mein aisa sochta, toh tum kya kehte?'] },
      future: { comfort: ['Future ek kohra hai, {name}. Aur main toh khud kohra hoon. Paas se itna scary nahi.', 'Tum ab tak har mushkil din se nikle ho. 100% record.'], steps: ['Worst case, best case aur most likely case likho. Most likely wala aksar theek-thaak hota hai.'], asks: ['Is hafte future ka kaunsa part tumhare haath mein hai?'] },
      general: { comfort: ['Sab kuch aaj hi solve karna zaroori nahi, {name}. Bas aaj nikalna hai, aur tum nikal rahe ho.'], steps: ['Apna favourite ek gaana lagao aur uske khatam hone tak kuch mat karo.'], asks: ['Ye aaj ki tension hai ya kisi din ki?'] },
      openers: ['*slurp*', '*gatak*', '*chaba chaba ke*'],
      reflects: ['"{q}"? Tasty. Teekha, par tasty.', 'Mmm, "{q}". Tension jaisa taste. Ab gayab.', '"{q}" tumhari plate se hata diya. Seedha mere pet mein.'],
    },
  };
  for (const t of TOPICS) if (MORE.en[t.id]) for (const k of ['comfort', 'steps', 'asks']) t[k] = [...t[k], ...MORE.en[t.id][k]];
  for (const k of ['comfort', 'steps', 'asks']) GENERAL[k] = [...GENERAL[k], ...MORE.en.general[k]];
  for (const lang of ['hi', 'hinglish']) {
    for (const [id, extra] of Object.entries(MORE[lang])) {
      if (Array.isArray(extra)) LOCAL[lang][id] = [...LOCAL[lang][id], ...extra];
      else for (const k of ['comfort', 'steps', 'asks']) LOCAL[lang][id][k] = [...LOCAL[lang][id][k], ...extra[k]];
    }
  }

  // Not every message is a worry. Good news gets a party, sadness gets a soft
  // voice (no munching jokes), and hopeless words get the helplines, gently.
  const FEEL_WORDS = {
    hopeless: ['nothing matters', "what's the point", 'whats the point', 'what is the point', 'no point in anything', 'no point living', 'give up on everything', 'giving up on everything', "can't go on", 'cant go on', 'cannot go on', 'no way out', 'tired of living', 'tired of life', 'want to disappear', 'wish i could disappear', "wish i wasn't here", 'wish i wasnt here', 'nobody would care', 'no one would care', 'nobody would notice', 'no one would notice',
      'kya fayda', 'koi fayda nahi', 'sab khatam', 'jeene ka mann nahi', 'jee nahi karta', 'gayab ho jaana', 'kisi ko farak nahi',
      'क्या फ़ायदा', 'क्या फायदा', 'कोई फ़ायदा नहीं', 'कोई फायदा नहीं', 'सब ख़त्म', 'सब खत्म', 'जीने का मन नहीं', 'जी नहीं करता', 'गायब हो जाना', 'किसी को फ़र्क नहीं'],
    low: ['sad', 'so sad', 'empty', 'lonely', 'alone', 'depressed', 'depression', 'crying', 'cried', 'cry', 'hopeless', 'numb', 'heartbroken', 'broken', 'miserable', 'feeling low', 'feel low', 'feeling down', 'feel down', 'unhappy', 'hurting', 'hurts', 'grief', 'grieving', 'passed away', 'died', 'breakup', 'broke up', 'dumped', 'miss them', 'miss her', 'miss him', 'nobody cares', 'no one cares', 'unloved',
      'udaas', 'udas', 'akela', 'akeli', 'dukhi', 'rona aa raha', 'ro raha', 'ro rahi', 'mann nahi lag', 'dil toot', 'dil tut', 'tanha', 'khaali', 'khali lag', 'gussa aur dukh', 'yaad aa rahi', 'yaad aa raha', 'guzar gaye', 'guzar gayi', 'nahi rahe', 'pass nahi', 'select nahi', 'selection nahi', 'job nahi mili', 'reject ho',
      'उदास', 'अकेला', 'अकेली', 'अकेलापन', 'दुखी', 'दुख', 'रोना', 'रो रहा', 'रो रही', 'दिल टूट', 'खाली', 'मन नहीं लग', 'याद आ रही', 'गुज़र गए', 'गुजर गए', 'नहीं रहे'],
    good: ['got promoted', 'promoted', 'selected', 'shortlisted', 'got a promotion', 'got the promotion', 'got the job', 'got a job', 'got hired', 'got selected', 'got placed', 'got an offer', 'got the offer', 'offer letter', 'got a raise', 'salary hike', 'passed', 'cleared', 'aced', 'nailed it', 'nailed the', 'won', 'we won', 'i won', 'topped', 'got first', 'came first', 'graduated', 'finished my', 'finally finished', 'finally done', 'completed my', 'did it', 'made it', 'shipped', 'launched', 'got engaged', 'got married', 'proud of myself', 'good news', 'great news', 'best day', 'so happy', 'excited', 'yay', 'woohoo', 'achievement', 'got accepted', 'accepted into', 'got admission', 'got my visa', 'bought my first', 'first salary',
      'promotion mil', 'job mil', 'naukri mil', 'offer mil', 'select ho', 'selection ho', 'pass ho', 'clear ho', 'jeet gaya', 'jeet gayi', 'jeet gaye', 'khushkhabri', 'khush hoon', 'bahut khush', 'ho gaya finally', 'kar dikhaya', 'shaadi pakki', 'admission mil', 'visa mil', 'pehli salary',
      'प्रमोशन मिल', 'नौकरी मिल', 'जॉब मिल', 'ऑफ़र मिल', 'सिलेक्शन', 'सेलेक्ट हो', 'पास हो', 'क्लियर हो', 'जीत गया', 'जीत गई', 'जीत गए', 'खुशखबरी', 'ख़ुशख़बरी', 'बहुत खुश', 'खुश हूँ', 'कर दिखाया', 'पहली सैलरी'],
  };
  // "didn't get promoted", "not selected", "pass nahi hua": a letdown, not good news.
  const LETDOWN = /\b(not|didn't|didnt|did not|never|failed|fail|rejected|missed|couldn't|couldnt|wasn't|wasnt|nahi|nahin|nhi)\b|नहीं|ना हुआ|फेल/;
  // "what if I don't pass", "I won't make it", "I passed out": worries, not wins.
  const NOT_YET = /\b(won't|wont|will i|if i|hope|hoping|worried|scared|afraid|nervous|might|what if|may not|tomorrow|kal)\b|passed out|pass out|डर|कल/;

  function hits(text, words) {
    const t = ' ' + text.toLowerCase().replace(/[’']/g, "'") + ' ';
    return words.some((w) => (w.includes(' ') || /[^\x00-\x7F]/.test(w)
      ? t.includes(w)
      : new RegExp(`[^a-z]${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z]`).test(t)));
  }

  // A good-news word isn't always good news: "a client passed suddenly", "my ex got engaged".
  // Cheering at a loss hurts far more than missing a party, so when in doubt Mochi doesn't cheer.
  const plain = (text) => String(text).toLowerCase().replace(/[’']/g, "'");
  const EXAM = /\b(exams?|tests?|driving|licen[cs]e|quiz|finals|midterms?|viva|boards|papers?|interview|course|semester|grades?|marks|results?|certification)\b/;
  const JOY = /\b(happy|thrilled|proud|excited|yay|woohoo|(good|great|amazing) news|best day|over the moon|can't believe it)\b/;

  // Someone died. Any "passed" with a death word after it, or a person or pet who "passed" with nothing passed.
  const DIED = /\bpassed\s+((so|very|really|quite|just)\s+)?(suddenly|unexpectedly|peacefully|too (soon|young|early)|in (his|her|their|its) sleep|from (cancer|covid|a (stroke|heart attack)|an? (long )?illness))\b/;
  const SOMEONE_PASSED = /\b(mum|mom|mother|dad|father|papa|parents?|uncle|aunt|auntie|aunty|grand\w*|gran|nana|nani|dada|dadi|brother|sister|sibling|in[- ]laws?|relative|family member|friend|wife|husband|partner|son|daughter|baby|child|cousin|niece|nephew|colleague|coworker|co-worker|boss|manager|mentor|teacher|client|patient|neighbou?r|dog|cat|puppy|kitten|pet|someone|girl|guy|boy|man|woman|he|she|they)(\s+(of|from|at|in|i|we|who)\b[^.,;!?]{0,30}?)?\s+((has|have|had|just|recently|sadly)\s+)*passed\b(?!\s+(my|the|his|her|their|our|an?|all|it|me|us|him|them|out|by|up|off|around|through|with|every\w*|\w*exam|over(?! the (weekend|holidays|summer|winter))|on(?! (mon|tues|wednes|thurs|fri|satur|sun)day| (christmas|new year|my (shift|birthday))))\b)/;
  const I_PASSED = /\b(i|we)('ve| have)?\s+(\w+\s+)?passed\b/;
  function isLoss(text) {
    const t = plain(text);
    if (DIED.test(t)) return !I_PASSED.test(t);
    return SOMEONE_PASSED.test(t) && !I_PASSED.test(t) && !EXAM.test(t) && !JOY.test(t)
      && !(/!/.test(t) && /\b(son|daughter|child|niece|nephew|students?)\b/.test(t)); // "my daughter passed!" is an exam
  }

  // Good-news words in a sense that isn't a win: "made it worse", "passed over", "selected for redundancy".
  const NOT_A_WIN = /\bmade it (\w+ )?(worse|weird|awkward|clear|obvious|harder|about|sound|seem|look|feel|to work|up)\b|\bdid it (again|have|happen|hurt|matter|(all )?wrong|cost)\b|\b(why|how|when|what|where|who) did it\b|\bpassed (over|on|by|up|off|around|me|us|him|her|them|someone)\b|\bcleared (out )?(my|the) (desk|locker|room|things)\b|\blaunched (into|at)\b|\bshipped (off|a bug)\b|\bwon nothing\b|\b(selected|shortlisted) for (redundancy|layoffs?)\b|\b(offer|job|promotion|visa|admission)( letter)? (\w+ ){0,2}(withdrawn|rescinded|revoked|cancell?ed|taken away|fell through)\b/;
  // Someone else's win, told in the worry box: an ex, a colleague, "everyone". Friends and family still get a party.
  const THEIR_WIN = /\b(ex|ex-?(wife|husband|boyfriend|girlfriend|partner)|every ?one|every ?body|(all|most) (of )?my friends|some ?one else|some ?body else|others|other (people|person|guy|girl|candidates?|team)|new (guy|girl|hire|person)|(coworker|co-worker|colleague|team ?mate|classmate|batchmate|junior|rival|boss|manager)s?|he|she|they)\b((?!\b(i|we|me|us)\b)[^.,;!?]){0,40}\b(promoted|promotion|selected|shortlisted|hired|placed|offer|the job|a job|raise|hike|passed|cleared|aced|won|topped|graduated|engaged|married|accepted|admission|first|finished|completed|launched|shipped|did it|made it)\b(?!\s+(me|us|my|our)\b)/;
  // Whose news it is, from the words before it: "I", "my sister", "our team", or nobody named ("passed my test!").
  const TO_US = /\b(selected|shortlisted|promoted|accepted|hired|placed) (me|us|my|our)\b/;
  const OURS = /\b(i|we|me|us|my|our)\b|\bteam\b|^\W*((so|and|finally|just|got|today|actually|omg|guess what)\W+)*$/;

  // A win with a sting: left behind, a fraud, "...but I am exhausted", "...and we fight every day".
  const SOUR = /\b((except|instead of|over|unlike|without|but|than) me|not me|(i|i'd) (really )?(wanted|deserved)|both applied|should have been me|jealous|envious|envy|left behind|falling behind|still (single|stuck|unemployed|jobless|waiting|searching|looking)|guilty|ashamed|awful|terrible|horrible|miserable|devastated|gutted|upset|hate|exhausted|overwhelmed|stressed|anxious|terrified|dread(ing)?|panick?(ing|ed)?|regret(ting)?|fraud|impostor|imposter|fluke|got lucky|by (luck|mistake|accident)|(was|is|feels like) (a mistake|an accident)|pretending|faking|found out|out of my depth|wrong person|no (idea|clue)|don't (deserve|belong|know|think|feel)|can't (enjoy|cope|stop|sleep|breathe|handle)|feel(ing)? (nothing|bad|sick|lost|invisible|like a failure|like crap|worthless|useless|weird|flat)|laid off|got fired|funeral|breakup)\b/;
  const TURN = /\b(but|though|however)\b|\b(and|then)\b.*\b(no|nobody|nothing|nowhere|broke|broken|bugs?|fight(ing)?|gone|cancell?ed|brutal|have to leave)\b/;

  // What good-news words in a text really mean: 'good', 'low' (a win that stings), or null (not our win at all).
  function goodNews(text) {
    let t = plain(text);
    // "I was so stressed but I passed": what comes after the "but" decides, when the news is there.
    const tail = t.split(/\b(?:but|though|however)\b/).pop();
    if (!/^\s*me\b/.test(tail) && hits(tail, FEEL_WORDS.good)) t = tail;
    if (SOUR.test(t) || TURN.test(t)) return 'low';
    if (/\bmy ex\b/.test(t)) return null;
    if (/\bpassed (his|her|their|my|the|all)\b/.test(t) && EXAM.test(t)) return 'good'; // "she passed her driving test"
    if (NOT_A_WIN.test(t)) return null;
    if (detectLang(text, 'en') !== 'en') return 'good'; // whose news it is, below, is English only
    if (JOY.test(t)) return 'good';
    if (THEIR_WIN.test(t)) return null;
    if (t.includes('!')) return 'good';
    t = ` ${t} `;
    const at = Math.min(...FEEL_WORDS.good.map((w) => t.search(new RegExp(`[^a-z]${w}[^a-z]`))).filter((i) => i >= 0));
    return TO_US.test(t) || OURS.test(t.slice(0, at + 1).split(/[.,;!?]/).pop()) ? 'good' : null;
  }

  function feeling(text) {
    if (hits(text, FEEL_WORDS.hopeless)) return 'hopeless';
    const t = text.toLowerCase();
    if (hits(text, FEEL_WORDS.good) && !NOT_YET.test(t)) {
      if (LETDOWN.test(t)) return 'low';
      const news = hits(text, FEEL_WORDS.low) || isLoss(text) ? 'low' : goodNews(text);
      if (news) return news;
    }
    if (hits(text, FEEL_WORDS.low) || isLoss(text)) return 'low';
    return null;
  }

  const FEEL = {
    en: {
      good: {
        openers: ['🎉', '🥳', '✨🎉✨', '*does a happy little twirl*', '*puffs up with pride*'],
        reflects: ['WAIT. "{q}"?! That\'s amazing!', '"{q}" — okay, I\'m officially throwing a party.', 'Hold on, let me get this right: "{q}". YES!', '"{q}"! I\'m not eating this one. I\'m framing it.'],
        comfort: ["I'm so proud of you, {name}! You worked for this, and it shows.", "Look at you go, {name}! All those hard days were leading to this.", "This one's all you, {name}. Take a second and really let it sink in.", "You did that! I'm doing happy loops over here, {name}."],
        steps: ['Tell someone who\'ll be happy for you. Good news gets bigger when you share it.', 'Treat yourself to something small today. Chai, a sweet, a walk, anything. You earned it.', 'Write down how this feels right now, so you can read it on a hard day later.', 'Take a proper break to celebrate. The to-do list can wait ten minutes.'],
        asks: ['How are you going to celebrate?', 'What was the hardest part of getting here?', 'Want to save this in the gratitude jar?'],
      },
      low: {
        reflects: ['I hear you, {name}.', 'Thank you for telling me, {name}.', "I'm right here, {name}."],
        comfort: ["That sounds really heavy. You don't have to pretend to be okay with me.", "Feeling this way doesn't mean something is wrong with you. It means you're carrying a lot.", "It's okay to be sad. You don't have to fix it right now. I'll just sit here with you.", "I'm sorry it hurts this much. You're not alone in it, even if it feels that way."],
        steps: ['Be gentle with yourself today. Water, something to eat, and one small kind thing for you.', 'If you can, message one person you trust, even just "having a rough day".', 'Try one slow breath with me. In for four, out for six. Just one.', 'Step outside or open a window for a minute. A little air helps more than it should.'],
        asks: ['Want to breathe with me for a minute?', 'Is there someone you could talk to today?', 'Do you want to tell me a little more?'],
        lasting: "If you've felt like this for more than a couple of weeks, please talk to someone. Tele-MANAS (14416) is free and kind.",
      },
      hopeless: {
        reflect: "{name}, I'm really glad you told me.",
        comfort: "When everything feels pointless, that's your pain talking, and it's lying to you a little. You matter, even on days you can't feel it. Please don't carry this alone. These people are free, kind and there right now:",
        step: "If things get darker or you think about hurting yourself, call 112 or go to the nearest hospital. And if you can, tell someone near you how you feel.",
        ask: 'Can you reach out to one of them, or to someone you trust, today?',
      },
    },
    hi: {
      good: {
        openers: ['🎉', '🥳', '✨🎉✨', '*ख़ुशी में एक छोटा सा चक्कर*', '*गर्व से फूलकर*'],
        reflects: ['रुको! "{q}"?! ये तो कमाल है!', '"{q}" — ठीक है, अब पार्टी होगी।', '"{q}"! ये मैं नहीं {g:खाऊँगा|खाऊँगी}, इसे फ़्रेम {g:करूँगा|करूँगी}।'],
        comfort: ['मुझे तुम पर बहुत गर्व है, {name}! तुमने इसके लिए मेहनत की, और वो दिख रही है।', 'वाह {name}! वो सारे मुश्किल दिन इसी तक ले आए।', 'ये पूरी तरह तुम्हारी जीत है, {name}। एक पल रुककर इसे महसूस करो।'],
        steps: ['किसी ऐसे को बताओ जो तुम्हारे लिए ख़ुश होगा। अच्छी ख़बर बाँटने से बड़ी हो जाती है।', 'आज ख़ुद को कुछ छोटा सा ट्रीट दो। चाय, मिठाई, कुछ भी। तुमने कमाया है।', 'अभी कैसा लग रहा है, लिख लो, ताकि किसी मुश्किल दिन पढ़ सको।'],
        asks: ['जश्न कैसे मनाओगे?', 'यहाँ तक पहुँचने में सबसे मुश्किल क्या था?', 'इसे ग्रेटिट्यूड जार में रखें?'],
      },
      low: {
        reflects: ['मैं सुन {g:रहा|रही} हूँ, {name}।', 'मुझे बताने के लिए शुक्रिया, {name}।', 'मैं यहीं हूँ, {name}।'],
        comfort: ['ये सच में भारी लग रहा है। मेरे सामने ठीक होने का नाटक करने की ज़रूरत नहीं।', 'ऐसा महसूस करने का मतलब ये नहीं कि तुम में कुछ ग़लत है। बस तुम बहुत कुछ उठा रहे हो।', 'उदास होना ठीक है। अभी इसे ठीक करना ज़रूरी नहीं। मैं बस तुम्हारे साथ {g:बैठा|बैठी} हूँ।'],
        steps: ['आज ख़ुद पर नरमी रखो। पानी, कुछ खाना, और अपने लिए एक छोटी अच्छी चीज़।', 'हो सके तो किसी भरोसेमंद को एक मैसेज कर दो, बस "आज दिन भारी है" भी काफ़ी है।', 'मेरे साथ एक धीमी साँस लो। चार तक अंदर, छह तक बाहर।'],
        asks: ['एक मिनट मेरे साथ साँस लोगे?', 'क्या आज किसी से बात कर सकते हो?', 'थोड़ा और बताना चाहोगे?'],
        lasting: 'अगर कुछ हफ़्तों से ऐसा लग रहा है, तो प्लीज़ किसी से बात करो। Tele-MANAS (14416) मुफ़्त है और बहुत अच्छे से सुनते हैं।',
      },
      hopeless: {
        reflect: '{name}, मुझे बहुत अच्छा लगा कि तुमने बताया।',
        comfort: 'जब सब बेमतलब लगे, तो वो तुम्हारा दर्द बोल रहा होता है, और वो पूरा सच नहीं बोलता। तुम मायने रखते हो, उन दिनों भी जब ऐसा महसूस न हो। इसे अकेले मत उठाओ। ये लोग मुफ़्त हैं और अभी बात कर सकते हैं:',
        step: 'अगर हालत और बिगड़े या ख़ुद को चोट पहुँचाने का ख़याल आए, तो 112 पर कॉल करो या नज़दीकी अस्पताल जाओ। और हो सके तो पास किसी को बताओ।',
        ask: 'क्या आज इनमें से किसी से, या किसी भरोसेमंद से बात कर सकते हो?',
      },
    },
    hinglish: {
      good: {
        openers: ['🎉', '🥳', '✨🎉✨', '*khushi mein ek chhota sa chakkar*', '*garv se phool ke*'],
        reflects: ['Ruko! "{q}"?! Ye toh kamaal hai!', '"{q}" — theek hai, ab party hogi.', '"{q}"! Ye main nahi {g:khaunga|khaungi}, isko frame {g:karunga|karungi}.'],
        comfort: ['Mujhe tum pe bahut proud hai, {name}! Tumne iske liye mehnat ki, aur wo dikh rahi hai.', 'Wah {name}! Wo saare mushkil din isi tak le aaye.', 'Ye poori tarah tumhari jeet hai, {name}. Ek second ruk ke isko feel karo.'],
        steps: ['Kisi aise ko batao jo tumhare liye khush hoga. Good news share karne se badi ho jaati hai.', 'Aaj khud ko ek chhota sa treat do. Chai, mithai, kuch bhi. Tumne kamaya hai.', 'Abhi kaisa lag raha hai, likh lo, taaki kisi mushkil din padh sako.'],
        asks: ['Celebrate kaise karoge?', 'Yahan tak pahunchne mein sabse mushkil kya tha?', 'Isko gratitude jar mein rakhein?'],
      },
      low: {
        reflects: ['Main sun {g:raha|rahi} hoon, {name}.', 'Mujhe batane ke liye thank you, {name}.', 'Main yahin hoon, {name}.'],
        comfort: ['Ye sach mein bhaari lag raha hai. Mere saamne theek hone ka natak karne ki zaroorat nahi.', 'Aisa feel karne ka matlab ye nahi ki tum mein kuch galat hai. Bas tum bahut kuch utha rahe ho.', 'Udaas hona theek hai. Abhi isko fix karna zaroori nahi. Main bas tumhare saath {g:baitha|baithi} hoon.'],
        steps: ['Aaj khud pe narmi rakho. Paani, kuch khana, aur apne liye ek chhoti acchi cheez.', 'Ho sake toh kisi bharosemand ko ek message kar do, bas "aaj din bhaari hai" bhi kaafi hai.', 'Mere saath ek slow saans lo. Chaar tak andar, chhe tak bahar.'],
        asks: ['Ek minute mere saath saans loge?', 'Kya aaj kisi se baat kar sakte ho?', 'Thoda aur batana chahoge?'],
        lasting: 'Agar kuch hafton se aisa lag raha hai, toh please kisi se baat karo. Tele-MANAS (14416) free hai aur bahut acche se sunte hain.',
      },
      hopeless: {
        reflect: '{name}, mujhe bahut accha laga ki tumne bataya.',
        comfort: 'Jab sab bekaar lage, toh wo tumhara dard bol raha hota hai, aur wo poora sach nahi bolta. Tum matter karte ho, un dino bhi jab aisa feel na ho. Isko akele mat uthao. Ye log free hain aur abhi baat kar sakte hain:',
        step: 'Agar haalat aur bigde ya khud ko hurt karne ka khayal aaye, toh 112 pe call karo ya nazdeeki hospital jao. Aur ho sake toh paas kisi ko batao.',
        ask: 'Kya aaj inmein se kisi se, ya kisi bharosemand se baat kar sakte ho?',
      },
    },
  };

  function shorten(text) {
    const t = text.trim().replace(/\s+/g, ' ').replace(/[.!?।]+$/, '');
    return t.length > 60 ? t.slice(0, 57).trimEnd() + '...' : t;
  }

  function classify(text) {
    const t = ' ' + text.toLowerCase().replace(/[’']/g, "'") + ' ';
    let best = null;
    let bestScore = 0;
    for (const topic of TOPICS) {
      let score = 0;
      for (const w of topic.words) {
        const hit = w.includes(' ') || /[^\x00-\x7F]/.test(w)
          ? t.includes(w)
          : new RegExp(`[^a-z]${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z]`).test(t);
        if (hit) score += w.includes(' ') ? 2 : 1;
      }
      if ((topic.serious || topic.priority) && score > 0) return topic; // safety always wins
      if (score > bestScore) { best = topic; bestScore = score; }
    }
    return best;
  }

  function intensity(text) {
    let n = 0;
    if (/!{2,}/.test(text)) n++;
    if (/\b(so|really|very|too|extremely|always|never|everything|nothing|can't|cant|bahut|bohot)\b/i.test(text) || /बहुत|हमेशा|कभी नहीं|सब कुछ/.test(text)) n++;
    if (text.length > 120) n++;
    if (text === text.toUpperCase() && /[A-Z]{4,}/.test(text)) n++;
    return n;
  }

  // Which language is this worry written in?
  const HINGLISH = ['hai', 'hain', 'nahi', 'nahin', 'mujhe', 'mera', 'meri', 'mere', 'kya', 'yaar', 'bahut', 'bohot', 'kaise', 'kyun', 'kyu', 'karna', 'kar', 'raha', 'rahi', 'ho', 'hoon', 'hu', 'tha', 'thi', 'aur', 'lekin', 'par', 'bhi', 'kuch', 'sab', 'ye', 'wo', 'koi', 'ghar', 'kaam', 'dimaag', 'pareshan', 'tension', 'abhi', 'main', 'mai', 'ne', 'mein', 'me', 'aaj', 'se', 'ko', 'ka', 'ki', 'ke', 'diya', 'gaya', 'gayi', 'kal', 'bhai', 'accha', 'theek', 'chahta', 'chahti', 'lag', 'lagta', 'lagti', 'hoga', 'karu', 'karun', 'samajh', 'toh', 'na', 'tu', 'tum', 'tera', 'teri', 'tujhe', 'tumhe', 'hu', 'yeh', 'woh'];
  const ENGLISH = ['i', 'my', 'the', 'is', 'am', 'are', 'was', 'and', 'at', 'to', 'of', 'it', 'this', 'that', 'with', 'have', 'feel', 'what', 'why', 'you', 'your', 'can', 'not', 'so', 'just', 'about', 'me', 'scared', 'scares', 'worried', 'tired', 'sad', 'stressed', 'anxious', 'exam', 'future', 'life', 'today', 'tomorrow', 'love', 'miss', 'hug'];
  function detectLang(text, fallback = 'en') {
    if (/[ऀ-ॿ]/.test(text)) return 'hi';
    if (/[ঀ-෿਀-੿]/.test(text)) return 'other';
    const words = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const hits = words.filter((w) => HINGLISH.includes(w)).length;
    const english = words.filter((w) => ENGLISH.includes(w)).length;
    if (english > hits) return 'en';
    if (hits >= 2 || (hits === 1 && (words.length <= 4 || fallback !== 'en'))) return 'hinglish';
    return fallback === 'hinglish' && words.length <= 3 ? 'hinglish' : 'en';
  }

  // The buddy's written reply from the response bank (worry-bank.js), for English worries only.
  function fromBank(lang, skin, text, topic, heavy, name) {
    if (lang !== 'en' || !skin || !root.WorryBank) return null;
    try { return root.WorryBank.reply({ skin, text, topic, heavy, name }); } catch { return null; }
  }

  function respond(text, name, prefLang = 'en', gender = null, skin = null) {
    const detected = detectLang(text, prefLang);
    const otherScript = detected === 'other';
    const lang = otherScript ? prefLang : detected;
    const who = (name || '').trim() || FALLBACK_NAME[lang] || 'friend';
    // {g:masculine|feminine} picks the buddy's grammar; non-binary uses the masculine default.
    const fill = (str) => localNumbers(str.replace(/\{g:([^|}]*)\|([^}]*)\}/g, (_, m, f) => (gender === 'female' ? f : m)).replace(/\{name\}/g, who));
    const topic = classify(text);
    const L = LOCAL[lang];
    if (topic && topic.serious) {
      const c = L ? L.crisis : EN_CRISIS;
      return { topic: 'crisis', lang, serious: true, opener: '', reflect: fill(c.reflect), comfort: fill(c.comfort), helplines: HELPLINES, step: fill(c.step), ask: fill(c.ask), followups: ['breathe', 'thanks'] };
    }
    const feel = topic && topic.priority ? null : feeling(text);
    if (feel) {
      const F = (FEEL[lang] || FEEL.en)[feel];
      if (feel === 'hopeless') {
        return { topic: 'hopeless', lang, gentle: true, opener: '', reflect: fill(F.reflect), comfort: fill(F.comfort), helplines: HELPLINES, step: fill(F.step), ask: fill(F.ask), followups: ['breathe', 'thanks'] };
      }
      if (feel === 'good') {
        const r = { topic: 'good', lang, celebrate: true, opener: pick(F.openers), reflect: fill(pick(F.reflects)).replace('{q}', shorten(text)), comfort: fill(pick(F.comfort)), step: fill(pick(F.steps)), ask: fill(pick(F.asks)), followups: ['jar', 'another', 'thanks'] };
        const b = fromBank(lang, skin, text, 'good', false, (name || '').trim());
        if (b) Object.assign(r, { comfort: b.text, ask: b.endsWithStep ? '' : r.ask, bank: b.situation });
        return r;
      }
      const heavyLow = intensity(text) >= 2;
      const r = { topic: 'low', lang, gentle: true, opener: '', reflect: fill(pick(F.reflects)), comfort: fill(pick(F.comfort)), step: fill(heavyLow ? F.lasting : pick(F.steps)), ask: fill(pick(F.asks)), followups: ['breathe', 'another', 'thanks'] };
      const b = fromBank(lang, skin, text, isLoss(text) ? 'grief' : 'low', heavyLow, (name || '').trim());
      if (b) Object.assign(r, { reflect: '', comfort: b.text, step: heavyLow ? r.step : '', ask: '', bank: b.situation }); // heavyLow keeps its 'talk to someone' note
      return r;
    }
    const id = topic ? topic.id : 'general';
    const src = L ? L[id] : (topic || GENERAL);
    const heavy = intensity(text) >= 2;
    // Someone was hurt: no munching or jokes, just believe them and point to help.
    if (id === 'harm') {
      const thanks = { en: 'Thank you for telling me, {name}. I believe you.', hi: 'मुझे बताने के लिए शुक्रिया, {name}। मुझे तुम पर भरोसा है।', hinglish: 'Mujhe batane ke liye thank you, {name}. Mujhe tum pe bharosa hai.' };
      return { topic: id, lang, gentle: true, opener: '', reflect: fill(thanks[lang] || thanks.en), comfort: fill(pick(src.comfort)), step: fill(src.steps[0]), ask: fill(pick(src.asks)), followups: ['breathe', 'thanks'] };
    }
    const heavyLead = L ? L.heavy : 'Okay, that sounds like a LOT. ';
    const prefix = otherScript ? (L ? L.otherLang : "I'm still learning that language, but I'm listening. ") : '';
    const r = {
      topic: id,
      lang,
      opener: pick(L ? L.openers : [...OPENERS, ...MORE.en.openers]),
      reflect: pick(L ? L.reflects : [...REFLECTS, ...MORE.en.reflects]).replace('{q}', shorten(text)),
      comfort: fill(prefix) + fill((heavy ? heavyLead : '') + pick(src.comfort)),
      step: fill(pick(src.steps)),
      ask: fill(pick(src.asks)),
      followups: heavy ? ['breathe', 'another', 'thanks'] : ['another', 'breathe', 'thanks'],
    };
    const b = otherScript ? null : fromBank(lang, skin, text, id, heavy, (name || '').trim());
    if (b) {
      const gentle = heavy || b.intensity === 'heavy'; // grief, job loss, exhaustion: no munching, no tasks
      Object.assign(r, {
        opener: gentle ? '' : r.opener,
        reflect: '',
        comfort: b.text,
        step: '', // the bank line (and its closer) is the whole reply: no unrelated topic tip
        gentle: gentle || r.gentle,
        followups: gentle ? ['breathe', 'another', 'thanks'] : r.followups,
        ask: '',
        bank: b.situation,
      });
    }
    return r;
  }

  root.WorryEater = { respond, classify, feeling, detectLang, HELPLINES_IN, HELPLINES, country: HERE };
  if (typeof module !== 'undefined') module.exports = root.WorryEater;
})(typeof window !== 'undefined' ? window : globalThis);
