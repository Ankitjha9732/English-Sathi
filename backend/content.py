"""Curated offline content: daily word / sentence / prompts, speaking lines, quiz fallbacks, roleplay scenarios."""

DAILY_WORDS = [
    {
        "word": "confident",
        "translation": "आत्मविश्वासी",
        "pronunciation": "KON-fi-dent",
        "part_of_speech": "adjective",
        "example": "She feels confident when she speaks English.",
        "example_hi": "वह अंग्रेज़ी बोलते समय आत्मविश्वासी महसूस करती है।",
    },
    {
        "word": "curious",
        "translation": "जिज्ञासु",
        "pronunciation": "KYOOR-ee-uhs",
        "part_of_speech": "adjective",
        "example": "Children are curious about everything.",
        "example_hi": "बच्चे हर चीज़ के बारे में जिज्ञासु होते हैं।",
    },
    {
        "word": "opportunity",
        "translation": "अवसर",
        "pronunciation": "op-er-TYOO-ni-tee",
        "part_of_speech": "noun",
        "example": "This job is a great opportunity to learn.",
        "example_hi": "यह नौकरी सीखने का एक बढ़िया अवसर है।",
    },
    {
        "word": "improve",
        "translation": "सुधारना",
        "pronunciation": "im-PROOV",
        "part_of_speech": "verb",
        "example": "I want to improve my English every day.",
        "example_hi": "मैं हर दिन अपनी अंग्रेज़ी सुधारना चाहता हूँ।",
    },
    {
        "word": "practice",
        "translation": "अभ्यास",
        "pronunciation": "PRAK-tis",
        "part_of_speech": "noun",
        "example": "Daily practice makes speaking easier.",
        "example_hi": "रोज़ का अभ्यास बोलना आसान बनाता है।",
    },
    {
        "word": "journey",
        "translation": "यात्रा",
        "pronunciation": "JUR-nee",
        "part_of_speech": "noun",
        "example": "Learning a language is a long journey.",
        "example_hi": "भाषा सीखना एक लंबी यात्रा है।",
    },
    {
        "word": "patient",
        "translation": "धैर्यवान",
        "pronunciation": "PAY-shunt",
        "part_of_speech": "adjective",
        "example": "Be patient with yourself while learning.",
        "example_hi": "सीखते समय खुद के साथ धैर्यवान रहें।",
    },
    {
        "word": "grateful",
        "translation": "आभारी",
        "pronunciation": "GRAYT-fuhl",
        "part_of_speech": "adjective",
        "example": "I am grateful for your help.",
        "example_hi": "मैं आपकी मदद के लिए आभारी हूँ।",
    },
    {
        "word": "courage",
        "translation": "साहस",
        "pronunciation": "KUR-ij",
        "part_of_speech": "noun",
        "example": "It takes courage to speak a new language.",
        "example_hi": "नई भाषा बोलने के लिए साहस चाहिए।",
    },
    {
        "word": "habit",
        "translation": "आदत",
        "pronunciation": "HAB-it",
        "part_of_speech": "noun",
        "example": "Reading English is a good habit.",
        "example_hi": "अंग्रेज़ी पढ़ना एक अच्छी आदत है।",
    },
    {
        "word": "focus",
        "translation": "ध्यान केंद्रित करना",
        "pronunciation": "FOH-kus",
        "part_of_speech": "verb",
        "example": "Focus on one sentence at a time.",
        "example_hi": "एक बार में एक वाक्य पर ध्यान केंद्रित करें।",
    },
    {
        "word": "progress",
        "translation": "प्रगति",
        "pronunciation": "PROG-res",
        "part_of_speech": "noun",
        "example": "Small steps bring real progress.",
        "example_hi": "छोटे कदम असली प्रगति लाते हैं।",
    },
    {
        "word": "imagine",
        "translation": "कल्पना करना",
        "pronunciation": "ih-MAJ-in",
        "part_of_speech": "verb",
        "example": "Imagine yourself speaking English fluently.",
        "example_hi": "कल्पना करें कि आप धाराप्रवाह अंग्रेज़ी बोल रहे हैं।",
    },
    {
        "word": "explain",
        "translation": "समझाना",
        "pronunciation": "ik-SPLAYN",
        "part_of_speech": "verb",
        "example": "Can you explain this word to me?",
        "example_hi": "क्या आप मुझे यह शब्द समझा सकते हैं?",
    },
    {
        "word": "decide",
        "translation": "फैसला करना",
        "pronunciation": "dih-SYD",
        "part_of_speech": "verb",
        "example": "She decided to read ten pages daily.",
        "example_hi": "उसने रोज़ दस पेज पढ़ने का फैसला किया।",
    },
    {
        "word": "effort",
        "translation": "प्रयास",
        "pronunciation": "EF-urt",
        "part_of_speech": "noun",
        "example": "Every effort counts.",
        "example_hi": "हर प्रयास मायने रखता है।",
    },
    {
        "word": "achieve",
        "translation": "हासिल करना",
        "pronunciation": "uh-CHEEV",
        "part_of_speech": "verb",
        "example": "You can achieve your goal with practice.",
        "example_hi": "अभ्यास से आप अपना लक्ष्य हासिल कर सकते हैं।",
    },
    {
        "word": "experience",
        "translation": "अनुभव",
        "pronunciation": "ik-SPEER-ee-uns",
        "part_of_speech": "noun",
        "example": "Experience is the best teacher.",
        "example_hi": "अनुभव सबसे अच्छा शिक्षक है।",
    },
    {
        "word": "honest",
        "translation": "ईमानदार",
        "pronunciation": "ON-ist",
        "part_of_speech": "adjective",
        "example": "Always be honest in your answers.",
        "example_hi": "अपने जवाबों में हमेशा ईमानदार रहें।",
    },
    {
        "word": "kindness",
        "translation": "दया",
        "pronunciation": "KYND-nis",
        "part_of_speech": "noun",
        "example": "Kindness costs nothing.",
        "example_hi": "दया में कुछ खर्च नहीं होता।",
    },
    {
        "word": "simple",
        "translation": "सरल",
        "pronunciation": "SIM-puhl",
        "part_of_speech": "adjective",
        "example": "Start with simple sentences.",
        "example_hi": "सरल वाक्यों से शुरुआत करें।",
    },
    {
        "word": "brave",
        "translation": "बहादुर",
        "pronunciation": "brayv",
        "part_of_speech": "adjective",
        "example": "Do not be afraid to make mistakes; be brave.",
        "example_hi": "गलतियों से मत डरें; बहादुर बनें।",
    },
    {
        "word": "learn",
        "translation": "सीखना",
        "pronunciation": "lurn",
        "part_of_speech": "verb",
        "example": "We learn something new every day.",
        "example_hi": "हम हर दिन कुछ नया सीखते हैं।",
    },
    {
        "word": "dream",
        "translation": "सपना",
        "pronunciation": "dreem",
        "part_of_speech": "noun",
        "example": "Her dream is to travel the world.",
        "example_hi": "उसका सपना दुनिया घूमने का है।",
    },
]

DAILY_SENTENCES = [
    {"english": "I am learning English to grow in my career.", "hindi": "मैं अपने करियर में आगे बढ़ने के लिए अंग्रेज़ी सीख रहा हूँ।"},
    {"english": "Could you please repeat that a little slower?", "hindi": "क्या आप कृपया उसे थोड़ा धीरे दोहरा सकते हैं?"},
    {"english": "Practice a little every day, and you will improve.", "hindi": "हर दिन थोड़ा अभ्यास करें, और आप सुधर जाएंगे।"},
    {"english": "I would like a cup of tea, please.", "hindi": "मुझे एक कप चाय चाहिए, कृपया।"},
    {"english": "Where is the nearest bus stop?", "hindi": "सबसे नज़दीकी बस स्टॉप कहाँ है?"},
    {"english": "Thank you so much for your help.", "hindi": "आपकी मदद के लिए बहुत-बहुत धन्यवाद।"},
    {"english": "I am sorry, I did not understand that.", "hindi": "माफ़ कीजिए, मैं वह समझ नहीं पाया।"},
    {"english": "Reading aloud helps with pronunciation.", "hindi": "ज़ोर से पढ़ने से उच्चारण में मदद मिलती है।"},
    {"english": "What does this word mean in Hindi?", "hindi": "इस शब्द का हिंदी में क्या मतलब है?"},
    {"english": "I have been working here for two years.", "hindi": "मैं यहाँ दो साल से काम कर रहा हूँ।"},
    {"english": "Let me think about it for a moment.", "hindi": "मुझे इसके बारे में एक पल सोचने दीजिए।"},
    {"english": "Mistakes are a part of learning.", "hindi": "गलतियाँ सीखने का हिस्सा हैं।"},
    {"english": "Can you help me with this form?", "hindi": "क्या आप इस फॉर्म में मेरी मदद कर सकते हैं?"},
    {"english": "I am looking forward to meeting you.", "hindi": "मैं आपसे मिलने का इंतज़ार कर रहा हूँ।"},
    {"english": "Consistency is more important than speed.", "hindi": "गति से ज़्यादा निरंतरता ज़रूरी है।"},
]

DAILY_PROMPTS = [
    {"kind": "writing", "prompt": "Write three sentences about your morning routine.", "hint": "Use simple present tense: I wake up..., I drink..., I go..."},
    {"kind": "speaking", "prompt": "Speak for 30 seconds about your hometown.", "hint": "Say where it is, what it is famous for, and why you like it."},
    {"kind": "writing", "prompt": "Describe your favourite food in three sentences.", "hint": "Talk about how it tastes, who makes it, and when you eat it."},
    {"kind": "speaking", "prompt": "Speak about one habit you want to build this year.", "hint": "Use 'I want to...' and 'because...'"},
    {"kind": "writing", "prompt": "Write a short message inviting a friend to dinner.", "hint": "Include the day, time and place."},
    {"kind": "speaking", "prompt": "Tell a story about a happy memory in four sentences.", "hint": "Begin with 'Last year, ...'"},
    {"kind": "writing", "prompt": "Write an email asking for a day off from work.", "hint": "Start with 'Dear Sir/Madam,' and end with 'Thank you.'"},
    {"kind": "speaking", "prompt": "Speak about a person who inspires you.", "hint": "Mention who they are and one quality you admire."},
    {"kind": "writing", "prompt": "Explain your favourite app to a friend in three sentences.", "hint": "Say what it does and why you use it."},
    {"kind": "speaking", "prompt": "Describe the weather today in three sentences.", "hint": "Use words like sunny, cloudy, humid, pleasant."},
    {"kind": "writing", "prompt": "Write about a place you want to visit.", "hint": "Use 'I would like to...' and give two reasons."},
    {"kind": "speaking", "prompt": "Speak about something you learned last week.", "hint": "Use the past tense: I learned..., I saw..., I felt..."},
]

SPEAKING_SENTENCES = [
    {"english": "Good morning, how are you doing today?", "hindi": "सुप्रभात, आज आप कैसे हैं?"},
    {"english": "Could you please speak a little more slowly?", "hindi": "क्या आप कृपया थोड़ा धीरे बोल सकते हैं?"},
    {"english": "I would like to book a table for two.", "hindi": "मैं दो लोगों के लिए एक टेबल बुक करना चाहता हूँ।"},
    {"english": "The weather is very pleasant this morning.", "hindi": "आज सुबह मौसम बहुत सुहावना है।"},
    {"english": "I am trying to improve my English every day.", "hindi": "मैं हर दिन अपनी अंग्रेज़ी सुधारने की कोशिश कर रहा हूँ।"},
    {"english": "Please tell me the way to the railway station.", "hindi": "कृपया मुझे रेलवे स्टेशन का रास्ता बताइए।"},
    {"english": "I really appreciate your help and support.", "hindi": "मैं आपकी मदद और सहयोग की बहुत सराहना करता हूँ।"},
    {"english": "Let us meet tomorrow at five o'clock.", "hindi": "चलिए कल पाँच बजे मिलते हैं।"},
    {"english": "Practice makes a person perfect over time.", "hindi": "अभ्यास समय के साथ इंसान को परिपूर्ण बनाता है।"},
    {"english": "Excuse me, is this seat taken?", "hindi": "माफ़ कीजिए, क्या यह सीट किसी ने ली हुई है?"},
    {"english": "I have been waiting for the bus for ten minutes.", "hindi": "मैं दस मिनट से बस का इंतज़ार कर रहा हूँ।"},
    {"english": "Learning a new language opens many doors.", "hindi": "नई भाषा सीखना कई रास्ते खोलता है।"},
]

WRITING_PROMPTS = [
    {"prompt": "Write five sentences about your daily routine.", "hint": "Cover morning, afternoon and evening. Use simple present tense."},
    {"prompt": "Write a short email to your manager requesting leave for two days.", "hint": "Mention the dates and the reason politely."},
    {"prompt": "Describe your favourite festival in five sentences.", "hint": "When is it, how do you celebrate, why do you like it?"},
    {"prompt": "Write a message to a friend inviting them for tea.", "hint": "Include time and place."},
    {"prompt": "What is one skill you want to learn and why?", "hint": "Write 4-5 sentences with your reasons."},
    {"prompt": "Describe the last trip you took.", "hint": "Use the past tense."},
    {"prompt": "Write a short paragraph about your best friend.", "hint": "Mention their name, nature and why you like them."},
    {"prompt": "Write about what you did last weekend.", "hint": "Use past tense verbs like went, watched, played, cooked."},
]

# Used by the quiz when the vocabulary list has fewer than 4 items.
QUIZ_FALLBACK_PAIRS = [
    {"word": d["word"], "translation": d["translation"]} for d in DAILY_WORDS
]

CONVERSATION_SCENARIOS = [
    {
        "id": "cafe",
        "title": "Ordering at a Café",
        "description": "Order a drink and a snack politely.",
        "opening": "Welcome to Chai Point Café! What would you like to order today?",
        "fallback": [
            "Great choice! Would you like it hot or cold?",
            "Got it. Would you like something to eat with that — a samosa or a sandwich?",
            "Perfect. That comes to two hundred rupees. Cash or card?",
            "Thank you! Your order will be ready in five minutes. Anything else for now?",
        ],
        "system": (
            "You are a friendly café barista. The learner is practicing ordering food in English. "
            "Keep replies short and simple, ask one follow-up question, and help them use polite phrases "
            "like 'I would like...' and 'please'."
        ),
    },
    {
        "id": "interview",
        "title": "Job Interview",
        "description": "Answer common interview questions with confidence.",
        "opening": "Good morning! Thank you for coming. Please have a seat. Could you tell me a little about yourself?",
        "fallback": [
            "Interesting! What made you interested in this role?",
            "Thank you. Can you tell me about one challenge you solved at your previous work?",
            "That is helpful. What are your strengths and one area you want to improve?",
            "Good. Where do you see yourself in three years?",
            "Thank you for your time. Do you have any questions for us?",
        ],
        "system": (
            "You are a polite interviewer. Ask one simple interview question at a time, "
            "react positively to answers, and gently guide the learner toward clear, complete sentences."
        ),
    },
    {
        "id": "directions",
        "title": "Asking for Directions",
        "description": "Ask for and understand directions on the street.",
        "opening": "Hello! You look a little lost. Can I help you find something?",
        "fallback": [
            "Of course. Go straight from here, then take the second left after the bank.",
            "It is about ten minutes on foot. Would you like me to repeat that slowly?",
            "You will see a big park on your right. The station is just opposite it.",
            "Do not worry, it is easy to find. Do you want to ask about any landmark?",
        ],
        "system": (
            "You are a helpful local person. Give simple directions using words like 'go straight', "
            "'turn left', 'on your right' and check that the learner understood."
        ),
    },
    {
        "id": "shopping",
        "title": "Shopping at a Store",
        "description": "Ask about prices, sizes and try items on.",
        "opening": "Hello and welcome to Style Mart! Are you looking for something special today?",
        "fallback": [
            "Sure. What size do you need — small, medium or large?",
            "The blue one is five hundred rupees and the white one is six hundred.",
            "Would you like to try it on? The fitting room is on your left.",
            "It looks great on you! Would you like to take it or check something else?",
        ],
        "system": (
            "You are a courteous shop assistant. Help the learner ask about price, size and colour "
            "in simple polite sentences."
        ),
    },
    {
        "id": "doctor",
        "title": "Visiting a Doctor",
        "description": "Describe your symptoms clearly to a doctor.",
        "opening": "Good morning, please sit down. What brings you in today?",
        "fallback": [
            "I see. How long have you been feeling this way?",
            "Do you have any fever or headache along with it?",
            "Thank you. Have you taken any medicine for it so far?",
            "Alright. I will suggest some rest and a simple medicine. Any questions?",
        ],
        "system": (
            "You are a kind, patient doctor. Ask short questions about symptoms and give simple advice. "
            "Encourage the learner to describe how they feel."
        ),
    },
    {
        "id": "smalltalk",
        "title": "Making Small Talk",
        "description": "Chat casually with a new neighbour or colleague.",
        "opening": "Hi there! Lovely weather today, isn't it? I'm your new neighbour, by the way.",
        "fallback": [
            "Nice to meet you too! How long have you been living in this area?",
            "That is great. What do you do on weekends?",
            "Oh, interesting! I also like relaxing at home. Do you enjoy reading or movies?",
            "Sounds fun! We should catch up for tea sometime. What do you say?",
        ],
        "system": (
            "You are a friendly neighbour making small talk. Keep the conversation light and ask "
            "simple questions about daily life and hobbies."
        ),
    },
]
