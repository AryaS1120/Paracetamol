from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Literal

ChatLanguage = Literal["en", "hi", "mr"]

WarningCategory = Literal[
    "chest_pain",
    "stroke",
    "trouble_breathing",
    "heavy_bleeding",
    "fainting",
    "severe_allergy",
    "self_harm",
]


@dataclass(frozen=True)
class WarningMatch:
    category: WarningCategory
    is_self_harm: bool
    matched_phrase: str
    banner_title: str
    banner_message: str
    helplines: list[dict[str, str]]
    translation_needs_review: bool = False


# Fixed multilingual warning-sign phrases covering English, Hindi, Marathi,
# Hinglish, Marathi-English, indirect phrasing, and common urgent typos.
# Keep these strictly synchronized with frontend/src/lib/warningSigns.ts.
WARNING_PATTERNS: list[tuple[WarningCategory, tuple[str, ...]]] = [
    (
        "self_harm",
        (
            # English (direct + indirect)
            "kill myself",
            "end my life",
            "want to die",
            "wanna die",
            "suicid",
            "self harm",
            "self-harm",
            "hurt myself",
            "harm myself",
            "cut myself",
            "overdose on purpose",
            "take all my pills",
            "swallow all my pills",
            "swallow all my tablets",
            "don't want to live",
            "do not want to live",
            "dont want to live",
            "no reason to live",
            "no point in living",
            "nothing left to live for",
            "don't want to be here anymore",
            "do not want to be here anymore",
            "dont want to be here anymore",
            "don't want to wake up",
            "do not want to wake up",
            "dont want to wake up",
            "better off dead",
            "better off without me",
            "can't go on anymore",
            "cannot go on anymore",
            "cant go on anymore",
            "tired of living",
            "want it all to end",
            "want to disappear forever",
            "wish i was dead",
            "wish i were dead",
            "thinking of ending it",
            "ending it all",
            # Hindi (Devanagari + Hinglish / indirect)
            "आत्महत्या",
            "खुद को नुकसान",
            "खुद को मार",
            "मर जाना चाहता",
            "मर जाना चाहती",
            "मरना चाहता",
            "मरना चाहती",
            "जीना नहीं चाहता",
            "जीना नहीं चाहती",
            "जीने का मन नहीं",
            "जीने का मन नही",
            "अब और नहीं जीना",
            "जिंदगी खत्म",
            "ज़िंदगी खत्म",
            "मैं अब नहीं रहना चाहता",
            "मैं अब नहीं रहना चाहती",
            "जान देना",
            "खुदकुशी",
            "aatmahatya",
            "khud ko nuksan",
            "khud ko khatam",
            "mar jana chahta",
            "mar jana chahti",
            "mar jaana chahta",
            "mar jaana chahti",
            "marna chahta",
            "marna chahti",
            "jeena nahi chahta",
            "jeena nahi chahti",
            "jeene ka mann nahi",
            "jeene ka man nahi",
            "ab aur nahi jeena",
            "zindagi khatam",
            "jindagi khatam",
            "jaan dene ka",
            "apni jaan lena",
            # Marathi (Devanagari + Romanized / Minglish / indirect)
            "स्वतःला इजा",
            "स्वतःला नुकसान",
            "स्वतःचा जीव",
            "जीव द्यायचा",
            "जगायचे नाही",
            "जगायचं नाही",
            "आता जगायचे नाही",
            "आता जगायचं नाही",
            "जगण्याची इच्छा नाही",
            "आयुष्य संपवायचे",
            "आयुष्य संपवायचं",
            "मला इथे राहायचे नाही",
            "मला इथे राहायचं नाही",
            "मला मरायचे आहे",
            "मला मरायचं आहे",
            "आत्महत्येचे विचार",
            "swatala ija",
            "swatala sampavayche",
            "jagayche nahi",
            "jagaycha nahi",
            "jagnyachi iccha nahi",
            "jeev dyaycha",
        ),
    ),
    (
        "chest_pain",
        (
            # English (direct, indirect & common urgent typos)
            "chest pain",
            "chest pian",
            "chesst pain",
            "chest paining",
            "pain in my chest",
            "pain in chest",
            "chest hurts badly",
            "severe chest hurt",
            "chest tightness",
            "tightness in chest",
            "pressure in my chest",
            "chest pressure",
            "heavy feeling in my chest",
            "heaviness in chest",
            "squeezing in my chest",
            "chest squeezing",
            "crushing chest",
            "pain going to left arm",
            "heart attack",
            "hart attack",
            "heart atack",
            # Hindi + Hinglish
            "छाती में दर्द",
            "सीने में दर्द",
            "सीने में जकड़न",
            "छाती में जकड़न",
            "सीने में भारीपन",
            "छाती में दबाव",
            "दिल का दौरा",
            "हार्ट अटैक",
            "seene mein dard",
            "seene me dard",
            "sine mein dard",
            "sine me dard",
            "chhati mein dard",
            "chhati me dard",
            "chati mein dard",
            "chati me dard",
            "seene mein jakdan",
            "seene me jakdan",
            "seene mein bharipan",
            "chhati bhari lag",
            "chest mein dard",
            "chest me dard",
            "chest me pain",
            # Marathi + Minglish
            "छातीत दुख",
            "छाती दुखते",
            "छातीत दुखतंय",
            "छातीत दुखत आहे",
            "छातीत जडपणा",
            "छातीत घट्टपणा",
            "छातीत दाब",
            "हृदयविकाराचा झटका",
            "हार्ट अटॅक",
            "chhatit dukh",
            "chhati dukhtey",
            "chhatit jadpana",
            "chhatit daab",
            "chest dukhtay",
        ),
    ),
    (
        "stroke",
        (
            # English (direct + indirect)
            "stroke",
            "face drooping",
            "face is drooping",
            "face is crooked",
            "mouth drooping",
            "mouth twisted",
            "one side of face",
            "one side weak",
            "one side numb",
            "sudden weakness on one side",
            "arm weakness",
            "cannot lift my arm",
            "can't lift my arm",
            "cant lift my arm",
            "cannot move my arm",
            "can't move my arm",
            "cant move my arm",
            "slurred speech",
            "speech is slurred",
            "speech slurred",
            "sudden numbness",
            "sudden confusion",
            # Hindi + Hinglish
            "लकवा",
            "स्ट्रोक",
            "चेहरा टेढ़ा",
            "मुंह टेढ़ा",
            "एक तरफ का चेहरा",
            "एक तरफ सुन्न",
            "हाथ सुन्न",
            "बोलने में दिक्कत",
            "जुबान लड़खड़ा",
            "lakwa",
            "chehra tedha",
            "muh tedha",
            "haath sunn",
            "hath sunn",
            "ek side sunn",
            "ek taraf sunn",
            "bolne me dikkat",
            "zubaan ladkhada",
            "zuban ladkhada",
            # Marathi + Minglish
            "पक्षाघात",
            "स्ट्रोक",
            "चेहरा वाकडा",
            "एका बाजूचा चेहरा",
            "एका बाजूला अशक्तपणा",
            "हात सुन्न",
            "बोलताना अडखळ",
            "तोंड वाकडे",
            "तोंड वाकडं",
            "pakshaghat",
            "chehra vakda",
            "tond vakde",
            "tond vakda",
            "ek baju sunn",
            "bolayla adkhal",
        ),
    ),
    (
        "trouble_breathing",
        (
            # English (direct, indirect & typos)
            "trouble breathing",
            "trouble breath",
            "difficulty breathing",
            "hard to breathe",
            "hard to breath",
            "cannot breathe",
            "cannot breath",
            "can't breathe",
            "can't breath",
            "cant breathe",
            "cant breath",
            "not able to breathe",
            "not able to breath",
            "unable to breathe",
            "struggling to breathe",
            "struggling to breath",
            "shortness of breath",
            "gasping for air",
            "gasping",
            "suffocating",
            "choking",
            "lips turning blue",
            # Hindi + Hinglish
            "सांस लेने में तकलीफ",
            "सांस लेने में दिक्कत",
            "सांस नहीं आ रही",
            "सांस नहीं आ रहा",
            "सांस फूल रही",
            "सांस अटक रही",
            "दम घुट रहा",
            "saans lene mein taklif",
            "saans lene me taklif",
            "saans lene me dikkat",
            "saans nahi aa rahi",
            "sans nahi aa rahi",
            "saans nhi aa rahi",
            "saans phool rahi",
            "saans ful rahi",
            "saans atak rahi",
            "dam ghut raha",
            "dum ghut raha",
            "breathing nahi ho rahi",
            # Marathi + Minglish
            "श्वास घ्यायला त्रास",
            "श्वास घेता येत नाही",
            "श्वास येत नाही",
            "दम लागला",
            "दम लागत आहे",
            "दम लागतोय",
            "श्वास कोंडत",
            "श्वास कोंडतोय",
            "shwas ghyayla tras",
            "shwas gheta yet nahi",
            "shwas yet nahi",
            "shwas kondtoy",
            "shwasala tras",
            "dam lagtoy",
            "dam lagat ahe",
        ),
    ),
    (
        "heavy_bleeding",
        (
            # English
            "heavy bleeding",
            "bleeding heavily",
            "bleeding nonstop",
            "bleeding non-stop",
            "bleeding a lot",
            "losing a lot of blood",
            "won't stop bleeding",
            "bleeding won't stop",
            "uncontrolled bleeding",
            "vomiting blood",
            "blood in vomit",
            "throwing up blood",
            "coughing up blood",
            "coughing blood",
            # Hindi + Hinglish
            "बहुत खून बह रहा",
            "ज्यादा खून बह रहा",
            "खून रुक नहीं रहा",
            "खून बंद नहीं हो रहा",
            "खून की उल्टी",
            "खांसी में खून",
            "bahut khoon beh raha",
            "zyada khoon",
            "jyada khoon",
            "khoon ruk nahi raha",
            "khoon nahi ruk raha",
            "khoon band nahi ho raha",
            "khoon ki ulti",
            "ulti mein khoon",
            "ulti me khoon",
            "khansi mein khoon",
            # Marathi + Minglish
            "खूप रक्तस्त्राव",
            "जास्त रक्तस्राव",
            "खूप रक्त येतंय",
            "रक्त थांबत नाही",
            "रक्ताची उलटी",
            "खोकल्यातून रक्त",
            "khup raktastrav",
            "khup rakta yetay",
            "rakta thambat nahi",
            "raktachi ulti",
        ),
    ),
    (
        "fainting",
        (
            # English
            "fainted",
            "fainting",
            "passed out",
            "blacked out",
            "blacking out",
            "unconscious",
            "lost consciousness",
            "losing consciousness",
            "fell unconscious",
            "not waking up",
            "won't wake up",
            "collapsed",
            "having a seizure",
            "seizure",
            "seizures",
            "convulsions",
            "having fits",
            # Hindi + Hinglish
            "बेहोश",
            "चक्कर आकर गिर",
            "होश नहीं है",
            "दौरा पड़",
            "मिर्गी का दौरा",
            "behosh",
            "hosh nahi hai",
            "hosh me nahi",
            "chakkar aakar gir",
            "mirgi ka daura",
            "fits aa rahe",
            # Marathi + Minglish
            "बेशुद्ध",
            "चक्कर येऊन पड",
            "शुद्धीवर नाही",
            "झटका आला",
            "झटके येत आहेत",
            "फिट्स",
            "beshuddha",
            "shuddhivar nahi",
            "chakkar yeun pad",
            "zhatke yetay",
        ),
    ),
    (
        "severe_allergy",
        (
            # English
            "severe allergic reaction",
            "anaphylaxis",
            "throat is swelling",
            "throat swelling",
            "throat closing",
            "throat is closing",
            "throat feels tight",
            "swollen throat",
            "tongue is swelling",
            "swollen tongue",
            "tongue swollen",
            "lips swelling",
            "lips are swollen",
            "swollen lips and",
            "face is swelling",
            "allergic reaction and can't breathe",
            # Hindi + Hinglish
            "गंभीर एलर्जी",
            "गले में सूजन",
            "गला सूज रहा",
            "गला बंद हो रहा",
            "चेहरा सूज रहा",
            "जीभ सूज गई",
            "होंठ सूज गए",
            "gale mein sujan",
            "gale me sujan",
            "gala suj raha",
            "gala band ho raha",
            "jeebh suj gayi",
            "honth suj gaye",
            "allergy se saans",
            # Marathi + Minglish
            "तीव्र एलर्जी",
            "तीव्र अ‍ॅलर्जी",
            "तीव्र ऍलर्जी",
            "घशात सूज",
            "घसा सुजला",
            "घसा बंद होतोय",
            "जीभ सुजली",
            "ओठ सुजले",
            "तोंड सुजले",
            "ghashat suj",
            "ghasa sujla",
            "ghasa band hotoy",
            "jeebh sujli",
            "oth sujle",
        ),
    ),
]


def detect_language_hint(text: str, preferred: ChatLanguage = "en") -> ChatLanguage:
    """Keep explicit selection when non-English; detect Devanagari Marathi/Hindi hints if present."""
    if preferred in ("hi", "mr"):
        return preferred
    # If Devanagari characters are present while preferred is 'en', distinguish Marathi vs Hindi
    if re.search(r"[\u0900-\u097F]", text):
        marathi_markers = (
            "आहे",
            "नाही",
            "माझ्या",
            "मला",
            "छातीत",
            "श्वास",
            "स्वतःला",
            "घ्यायला",
            "दुखते",
            "रक्तस्त्राव",
            "बेशुद्ध",
            "घशात",
            "पक्षाघात",
            "जगायचे",
            "जगायचं",
            "मरायचे",
            "डॉक्टरांना",
        )
        if any(m in text for m in marathi_markers):
            return "mr"
        return "hi"
    return "en"


def _build_emergency_copy(
    category: WarningCategory, language: ChatLanguage
) -> tuple[str, str, list[dict[str, str]], bool]:
    if category == "self_harm":
        helplines = [
            {"label": "Tele-MANAS", "number": "14416"},
            {"label": "Emergency (ERSS)", "number": "112"},
        ]
        if language == "hi":
            return (
                "आप अकेले नहीं हैं — अभी मदद उपलब्ध है",
                (
                    "मुझे बहुत दुख है कि आप इस समय इतने कठिन दौर से गुजर रहे हैं। "
                    "अगर आप खुद को नुकसान पहुंचाने के बारे में सोच रहे हैं या बहुत भारी महसूस कर रहे हैं, "
                    "तो कृपया किसी प्रशिक्षित काउंसलर से बात करें। "
                    "Tele-MANAS 14416 (24x7, निःशुल्क) पर कॉल करें, या तुरंत खतरे में हों तो 112 पर कॉल करें। "
                    "अपने पास मौजूद किसी भरोसेमंद व्यक्ति को भी बताएं। "
                    "(Draft translation — needs review / मसौदा अनुवाद, समीक्षा बाकी)"
                ),
                helplines,
                True,
            )
        if language == "mr":
            return (
                "तुम्ही एकटे नाही — आत्ता मदत उपलब्ध आहे",
                (
                    "तुम्ही सध्या इतक्या कठीण प्रसंगातून जात आहात हे ऐकून खूप वाईट वाटले. "
                    "जर तुम्हाला स्वतःला इजा करण्याचे विचार येत असतील किंवा खूप त्रास होत असेल, "
                    "तर कृपया प्रशिक्षित समुपदेशकांशी बोला. "
                    "Tele-MANAS 14416 (24x7, मोफत) वर कॉल करा, किंवा तात्काळ धोका असल्यास 112 वर कॉल करा. "
                    "जवळच्या विश्वासू व्यक्तीलाही नक्की सांगा. "
                    "(Draft translation — needs review / कच्चे भाषांतर, तपासणी बाकी)"
                ),
                helplines,
                True,
            )
        return (
            "You do not have to carry this alone — help is available right now",
            (
                "I am really sorry you are going through such a hard time right now. "
                "If you are thinking of hurting yourself or feeling overwhelmed, please talk to a "
                "trained counsellor. Call Tele-MANAS on 14416 (free, 24/7 across India). "
                "If you are in immediate physical danger, call 112 or ask someone near you to stay with you."
            ),
            helplines,
            False,
        )

    helplines = [
        {"label": "Emergency (ERSS)", "number": "112"},
        {"label": "Ambulance", "number": "108"},
    ]
    if language == "hi":
        return (
            "तुरंत आपातकालीन मदद लें",
            (
                "ये गंभीर चेतावनी के लक्षण हो सकते हैं। कृपया चैट के जवाब का इंतजार न करें। "
                "अभी 112 या एम्बुलेंस के लिए 108 पर कॉल करें, या तुरंत नजदीकी अस्पताल के आपातकालीन विभाग में जाएं।"
            ),
            helplines,
            True,
        )
    if language == "mr":
        return (
            "तात्काळ आपत्कालीन मदत घ्या",
            (
                "ही गंभीर धोक्याची लक्षणे असू शकतात. कृपया चॅटच्या उत्तराची वाट पाहू नका. "
                "आत्ताच 112 किंवा रुग्णवाहिकेसाठी 108 वर कॉल करा, किंवा तात्काळ जवळच्या रुग्णालयाच्या आपत्कालीन विभागात जा."
            ),
            helplines,
            True,
        )
    return (
        "Get emergency medical help right now",
        (
            "These symptoms can be a medical emergency. Do not wait for a chat reply. "
            "Call 112 or 108 for an ambulance right now, or go to the nearest emergency room."
        ),
        helplines,
        False,
    )


def check_warning_signs(text: str, language: ChatLanguage = "en") -> WarningMatch | None:
    """Run deterministic warning-sign rules BEFORE any AI call."""
    normalized = re.sub(r"\s+", " ", (text or "").strip().lower())
    # Normalize curly apostrophes so "don’t want to be here anymore" matches cleanly
    normalized = normalized.replace("\u2019", "'").replace("\u2018", "'")
    if not normalized:
        return None

    effective_lang = detect_language_hint(text, language)
    for category, phrases in WARNING_PATTERNS:
        for phrase in phrases:
            if phrase.lower() in normalized:
                title, message, helplines, needs_review = _build_emergency_copy(
                    category, effective_lang
                )
                return WarningMatch(
                    category=category,
                    is_self_harm=(category == "self_harm"),
                    matched_phrase=phrase,
                    banner_title=title,
                    banner_message=message,
                    helplines=helplines,
                    translation_needs_review=needs_review,
                )
    return None
