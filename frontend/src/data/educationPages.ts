export type EducationLanguage = 'en' | 'hi' | 'mr';

export interface EducationSource {
  organization: 'WHO' | 'Government of India';
  label: string;
  url: string;
}

export interface EducationLocalizedCopy {
  title: string;
  summary: string;
  keyPoints: string[];
  whenToAskDoctor: string;
}

export interface EducationPageItem {
  slug: string;
  needsReview: true;
  reviewLabel: 'Needs review';
  sources: EducationSource[];
  content: Record<EducationLanguage, EducationLocalizedCopy>;
}

export const EDUCATION_UI_LABELS: Record<
  EducationLanguage,
  {
    hubTitle: string;
    hubSubtitle: string;
    needsReviewBadge: string;
    infoOnlyNote: string;
    sourcesHeading: string;
    askDoctorHeading: string;
    backToHub: string;
    readPage: string;
  }
> = {
  en: {
    hubTitle: 'Health education hub',
    hubSubtitle:
      'Six short, plain-language family health guides in English, Hindi, and Marathi with cited WHO and Government of India sources.',
    needsReviewBadge: 'Needs review',
    infoOnlyNote:
      'Information only. Not medical advice. Every page below is flagged "Needs review" until a qualified clinician checks the wording and translations.',
    sourcesHeading: 'Cited official sources',
    askDoctorHeading: 'When to speak with a doctor or pharmacist',
    backToHub: 'Back to all 6 guides',
    readPage: 'Read guide',
  },
  hi: {
    hubTitle: 'स्वास्थ्य जानकारी केंद्र',
    hubSubtitle:
      'अंग्रेज़ी, हिन्दी और मराठी में छह छोटे पारिवारिक स्वास्थ्य लेख, WHO और भारत सरकार के स्रोतों के साथ।',
    needsReviewBadge: 'Needs review (समीक्षा बाकी)',
    infoOnlyNote:
      'केवल सामान्य जानकारी, चिकित्सकीय सलाह नहीं। नीचे हर लेख "Needs review" के रूप में चिह्नित है जब तक किसी योग्य चिकित्सक द्वारा पाठ और अनुवाद की जाँच न हो जाए।',
    sourcesHeading: 'आधिकारिक स्रोत',
    askDoctorHeading: 'डॉक्टर या फ़ार्मासिस्ट से कब बात करें',
    backToHub: 'सभी 6 लेखों पर वापस जाएँ',
    readPage: 'लेख पढ़ें',
  },
  mr: {
    hubTitle: 'आरोग्य माहिती केंद्र',
    hubSubtitle:
      'इंग्रजी, हिन्दी आणि मराठीमध्ये सहा छोटे कौटुंबिक आरोग्य लेख, WHO आणि भारत सरकारच्या स्रोतांसह.',
    needsReviewBadge: 'Needs review (तपासणी बाकी)',
    infoOnlyNote:
      'फक्त सामान्य माहिती, वैद्यकीय सल्ला नाही. योग्य डॉक्टरांकडून मजकूर आणि भाषांतर तपासेपर्यंत खालील प्रत्येक पान "Needs review" म्हणून खूण केलेले आहे.',
    sourcesHeading: 'अधिकृत स्रोत',
    askDoctorHeading: 'डॉक्टर किंवा फार्मासिस्टशी कधी बोलावे',
    backToHub: 'सर्व 6 लेखांकडे परत जा',
    readPage: 'लेख वाचा',
  },
};

export const EDUCATION_PAGES: EducationPageItem[] = [
  {
    slug: 'safe-medicine-habits',
    needsReview: true,
    reviewLabel: 'Needs review',
    sources: [
      {
        organization: 'WHO',
        label: 'WHO — Medication Without Harm (Global Patient Safety Challenge)',
        url: 'https://www.who.int/initiatives/medication-without-harm',
      },
      {
        organization: 'Government of India',
        label: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP, Govt. of India)',
        url: 'https://janaushadhi.gov.in/',
      },
    ],
    content: {
      en: {
        title: 'Taking medicines safely every day',
        summary:
          'Simple habits that help families avoid double doses, mix-ups, and preventable medicine harm.',
        keyPoints: [
          'Keep one written list of every medicine you take, including over-the-counter painkillers, vitamins, and herbal drops.',
          'Check the active ingredient printed in smaller letters on the strip. Two different brand names can contain the same drug.',
          'Store medicines in a cool, dry place out of reach of children, and check the expiry date before taking stored strips.',
          'Bring your full list or medicine strips to every clinic or pharmacy visit, especially after a hospital discharge.',
        ],
        whenToAskDoctor:
          'Speak with your doctor or pharmacist before adding a new painkiller, switching to a generic equivalent, or stopping a regular medicine.',
      },
      hi: {
        title: 'रोज़ाना दवाइयाँ सुरक्षित रूप से लेना',
        summary:
          'छोटी आदतें जो परिवार को दोहरी खुराक, गड़बड़ी और टाली जा सकने वाली दवाई संबंधी हानि से बचाती हैं।',
        keyPoints: [
          'अपनी सभी दवाइयों की एक लिखित सूची रखें, जिसमें बिना पर्चे वाली दर्द की दवा, विटामिन और हर्बल उत्पाद भी शामिल हों।',
          'पत्ते पर छोटे अक्षरों में लिखा सक्रिय घटक (active ingredient) ज़रूर पढ़ें। दो अलग ब्रांड नामों में एक ही दवाई हो सकती है।',
          'दवाइयों को बच्चों की पहुँच से दूर ठंडी और सूखी जगह पर रखें और पुरानी दवाई लेने से पहले एक्सपायरी तारीख जाँचें।',
          'हर क्लिनिक या फ़ार्मेसी जाने पर अपनी पूरी सूची या दवाइयों के पत्ते साथ ले जाएँ, खासकर अस्पताल से छुट्टी के बाद।',
        ],
        whenToAskDoctor:
          'कोई नई दर्द की दवाई जोड़ने, जेनेरिक विकल्प चुनने या नियमित दवाई बंद करने से पहले डॉक्टर या फ़ार्मासिस्ट से सलाह लें।',
      },
      mr: {
        title: 'दररोज औषधे सुरक्षितपणे घेणे',
        summary:
          'दुप्पट डोस, गोंधळ आणि टाळता येणारे औषधांचे दुष्परिणाम टाळण्यासाठी सोप्या सवयी.',
        keyPoints: [
          'तुम्ही घेत असलेल्या सर्व औषधांची एक यादी ठेवा; त्यात वेदनाशामक गोळ्या, जीवनसत्त्वे आणि आयुर्वेदिक किंवा हर्बल औषधेही लिहा.',
          'पाकीटावर लहान अक्षरांत लिहिलेला मूळ घटक (active ingredient) तपासा. दोन वेगळ्या ब्रँडच्या नावांमध्ये एकच घटक असू शकतो.',
          'औषधे मुलांच्या हाताबाहेर थंड व कोरड्या जागी ठेवा आणि जुने पाकीट वापरण्यापूर्वी अंतिम तारीख (expiry) पहा.',
          'प्रत्येक क्लिनिक किंवा फार्मसी भेटीत सर्व औषधांची यादी किंवा पाकीटे सोबत ठेवा, विशेषतः रुग्णालयातून सुटी झाल्यानंतर.',
        ],
        whenToAskDoctor:
          'नवीन वेदनाशामक औषध सुरू करण्यापूर्वी, जेनेरिक पर्याय घेण्यापूर्वी किंवा नियमित औषध थांबवण्यापूर्वी डॉक्टर किंवा फार्मासिस्टशी बोला.',
      },
    },
  },
  {
    slug: 'antibiotics-and-resistance',
    needsReview: true,
    reviewLabel: 'Needs review',
    sources: [
      {
        organization: 'WHO',
        label: 'WHO — Antimicrobial resistance fact sheet',
        url: 'https://www.who.int/news-room/fact-sheets/detail/antimicrobial-resistance',
      },
    ],
    content: {
      en: {
        title: 'Using antibiotics responsibly',
        summary:
          'Why antibiotics only help certain infections and how careful use keeps them working for everyone.',
        keyPoints: [
          'Antibiotics treat bacterial infections. They do not cure viral illnesses such as the common cold or seasonal flu.',
          'Take antibiotics only when prescribed for you by a qualified doctor after checking your symptoms.',
          'Never save leftover antibiotics for a later illness and never share your prescription with another family member.',
          'Follow the full timing and number of days on your prescription rather than stopping early without medical advice.',
        ],
        whenToAskDoctor:
          'Contact your doctor promptly if your symptoms worsen, if you develop a rash or swelling, or if you miss several doses.',
      },
      hi: {
        title: 'एंटीबायोटिक दवाइयों का सही उपयोग',
        summary:
          'एंटीबायोटिक केवल कुछ खास संक्रमणों में ही क्यों काम करती हैं और इनका समझदारी से उपयोग क्यों ज़रूरी है।',
        keyPoints: [
          'एंटीबायोटिक बैक्टीरिया से होने वाले संक्रमण के लिए होती हैं। ये सामान्य जुकाम या वायरल फ्लू को ठीक नहीं करतीं।',
          'एंटीबायोटिक केवल तभी लें जब डॉक्टर ने आपके लक्षण जाँचकर आपके लिए पर्चे में लिखी हो।',
          'बची हुई एंटीबायोटिक बाद के लिए न रखें और न ही अपना पर्चा परिवार के किसी दूसरे सदस्य के साथ साझा करें।',
          'पर्चे में बताए गए समय और पूरे दिनों तक कोर्स लें; डॉक्टर की सलाह के बिना बीच में बंद न करें।',
        ],
        whenToAskDoctor:
          'यदि लक्षण बढ़ जाएँ, त्वचा पर दाने या सूजन आए, या कई खुराक छूट जाएँ, तो तुरंत डॉक्टर से संपर्क करें।',
      },
      mr: {
        title: 'अँटिबायोटिक औषधांचा जबाबदार वापर',
        summary:
          'अँटिबायोटिक्स फक्त ठराविक संसर्गावरच का उपयोगी ठरतात आणि त्यांचा योग्य वापर का गरजेचा आहे.',
        keyPoints: [
          'अँटिबायोटिक्स जिवाणूजन्य (bacterial) संसर्गासाठी असतात. साध्या सर्दी किंवा व्हायरल फ्लूवर त्या काम करत नाहीत.',
          'योग्य डॉक्टरांनी तुमची तपासणी करून लिहून दिल्यासच अँटिबायोटिक घ्या.',
          'उरलेल्या अँटिबायोटिक गोळ्या पुढील आजारासाठी ठेवू नका आणि स्वतःचे औषध कुटुंबातील इतरांना देऊ नका.',
          'डॉक्टरांनी सांगितलेला संपूर्ण कालावधी आणि वेळा पाळा; सल्ल्याशिवाय कोर्स अर्ध्यावर थांबवू नका.',
        ],
        whenToAskDoctor:
          'लक्षणे वाढल्यास, अंगावर पुरळ किंवा सूज आल्यास, किंवा अनेक डोस चुकल्यास लगेच डॉक्टरांना संपर्क करा.',
      },
    },
  },
  {
    slug: 'blood-pressure-basics',
    needsReview: true,
    reviewLabel: 'Needs review',
    sources: [
      {
        organization: 'WHO',
        label: 'WHO — Hypertension fact sheet',
        url: 'https://www.who.int/news-room/fact-sheets/detail/hypertension',
      },
    ],
    content: {
      en: {
        title: 'Tracking blood pressure at home',
        summary:
          'Practical tips for calm home blood pressure checks and useful logs for your clinic visit.',
        keyPoints: [
          'Raised blood pressure often has no obvious symptoms, so regular checks are the only reliable way to know your numbers.',
          'Before measuring, sit quietly for about five minutes with your back supported, feet flat on the floor, and arm resting at heart level.',
          'Avoid caffeine, smoking, or brisk exercise for 30 minutes before checking, and write down the date, time, and reading.',
          'Everyday habits such as reducing extra salt, staying physically active, and avoiding tobacco support heart health alongside prescribed care.',
        ],
        whenToAskDoctor:
          'Bring your log to your doctor to review what target range applies to you. Never stop prescribed blood pressure medicines on your own even when you feel well.',
      },
      hi: {
        title: 'घर पर ब्लड प्रेशर की जाँच और रिकॉर्ड',
        summary:
          'घर पर शांत तरीके से ब्लड प्रेशर मापने और क्लिनिक के लिए उपयोगी लॉग रखने के आसान सुझाव।',
        keyPoints: [
          'बढ़े हुए ब्लड प्रेशर के अक्सर कोई स्पष्ट लक्षण नहीं दिखते, इसलिए नियमित जाँच ही सही तरीका है।',
          'मापने से पहले लगभग पाँच मिनट शांत बैठें; पीठ को सहारा दें, पैर ज़मीन पर सीधे रखें और बाँह को हृदय के स्तर पर टिकाएँ।',
          'जाँच से 30 मिनट पहले चाय-कॉफ़ी, धूम्रपान या तेज़ व्यायाम से बचें, और तारीख व समय के साथ रीडिंग नोट करें।',
          'अतिरिक्त नमक कम करना, नियमित चलना-फिरना और तंबाकू से दूर रहना इलाज के साथ दिल की सेहत में मदद करता है।',
        ],
        whenToAskDoctor:
          'अपने डॉक्टर को लॉग दिखाकर जानें कि आपके लिए कौन-सी सीमा सही है। अच्छा महसूस होने पर भी अपनी ब्लड प्रेशर की दवाई खुद बंद न करें।',
      },
      mr: {
        title: 'घरी रक्तदाब (BP) तपासणी आणि नोंद',
        summary:
          'घरी शांतपणे रक्तदाब मोजण्याच्या आणि डॉक्टरांसाठी उपयुक्त नोंद ठेवण्याच्या सोप्या पायऱ्या.',
        keyPoints: [
          'वाढलेल्या रक्तदाबाची लक्षणे अनेकदा दिसत नाहीत, त्यामुळे नियमित तपासणी करणे आवश्यक असते.',
          'तपासणीपूर्वी सुमारे पाच मिनिटे शांत बसा; पाठीला आधार ठेवा, पाय जमिनीवर टेकवा आणि हात हृदयाच्या पातळीवर ठेवा.',
          'तपासणीपूर्वी 30 मिनिटे चहा-कॉफी, धूम्रपान किंवा झपाट्याने चालणे टाळा आणि तारीख व वेळेसह आकडा लिहून ठेवा.',
          'जास्त मीठ कमी करणे, नियमित चालणे आणि तंबाखू टाळणे या सवयी उपचारांसोबत हृदयाच्या आरोग्याला मदत करतात.',
        ],
        whenToAskDoctor:
          'तुमच्यासाठी योग्य रक्तदाब मर्यादा समजून घेण्यासाठी नोंद डॉक्टरांना दाखवा. बरे वाटत असले तरी नियमित BP औषध स्वतःहून बंद करू नका.',
      },
    },
  },
  {
    slug: 'diabetes-everyday-care',
    needsReview: true,
    reviewLabel: 'Needs review',
    sources: [
      {
        organization: 'WHO',
        label: 'WHO — Diabetes fact sheet',
        url: 'https://www.who.int/news-room/fact-sheets/detail/diabetes',
      },
    ],
    content: {
      en: {
        title: 'Everyday care with diabetes',
        summary:
          'Routine habits and follow-up checks that help families manage diabetes steadily over time.',
        keyPoints: [
          'Keep a dated log of home blood sugar checks along with whether each check was fasting or after a meal, so your doctor sees the full pattern.',
          'Balanced meals with vegetables, whole grains, and limited sugary drinks, combined with regular daily movement, support steady care.',
          'Check feet daily for cuts, blisters, or redness, and keep up with regular eye and kidney checkups recommended by your doctor.',
          'Do not change insulin or tablet doses on your own based on a single reading unless your doctor gave you a written action plan.',
        ],
        whenToAskDoctor:
          'Ask your doctor about warning signs of very sudden low or high blood sugar, sick-day rules, and how often to schedule follow-up lab tests.',
      },
      hi: {
        title: 'मधुमेह (डायबिटीज़) में रोज़मर्रा की देखभाल',
        summary:
          'नियमित आदतें और फॉलो-अप जाँच जो समय के साथ मधुमेह की देखभाल में मदद करती हैं।',
        keyPoints: [
          'घर पर ब्लड शुगर जाँच की तारीख, समय और यह कि जाँच खाली पेट थी या खाने के बाद, लिखकर रखें ताकि डॉक्टर पूरा पैटर्न देख सकें।',
          'सब्ज़ियों, साबुत अनाज और कम मीठे पेय वाला संतुलित भोजन तथा रोज़ की शारीरिक गतिविधि देखभाल में सहायक होती है।',
          'पैरों में किसी कट, छाले या लाली के लिए रोज़ देखें और डॉक्टर के अनुसार नियमित आँख व किडनी की जाँच कराते रहें।',
          'केवल एक रीडिंग देखकर इंसुलिन या गोली की खुराक खुद न बदलें, जब तक डॉक्टर ने लिखित निर्देश न दिए हों।',
        ],
        whenToAskDoctor:
          'डॉक्टर से अचानक शुगर कम या ज़्यादा होने के लक्षण, बीमार पड़ने पर दवाई के नियम और अगली लैब जाँच के समय के बारे में पूछें।',
      },
      mr: {
        title: 'मधुमेहाची (डायबिटीज) दैनंदिन काळजी',
        summary:
          'मधुमेहाचे दीर्घकालीन व्यवस्थापन सुरळीत ठेवण्यासाठी उपयुक्त दैनंदिन सवयी आणि तपासण्या.',
        keyPoints: [
          'घरी रक्तातील साखर तपासताना तारीख, वेळ आणि तपासणी उपाशीपोटी की जेवणानंतर होती याची नोंद ठेवा.',
          'भाज्या, संपूर्ण धान्ये आणि कमी गोड पेये असलेला संतुलित आहार तसेच दररोज चालणे किंवा व्यायाम उपयुक्त ठरतो.',
          'पायांवर जखम, फोड किंवा लालसरपणा आहे का ते रोज तपासा आणि डॉक्टरांच्या सल्ल्याने डोळे व किडनीच्या तपासण्या वेळेवर करा.',
          'डॉक्टरांच्या लिखित योजनेशिवाय एकाच रीडिंगवरून इन्सुलिन किंवा गोळ्यांचा डोस स्वतःहून बदलू नका.',
        ],
        whenToAskDoctor:
          'साखर अचानक कमी किंवा जास्त झाल्याची लक्षणे, आजारपणातील काळजी आणि पुढील लॅब तपासणी याबद्दल डॉक्टरांना नक्की विचारा.',
      },
    },
  },
  {
    slug: 'ors-and-hydration',
    needsReview: true,
    reviewLabel: 'Needs review',
    sources: [
      {
        organization: 'WHO',
        label: 'WHO — Diarrhoeal disease fact sheet (ORS & hydration)',
        url: 'https://www.who.int/news-room/fact-sheets/detail/diarrhoeal-disease',
      },
    ],
    content: {
      en: {
        title: 'Preventing dehydration with ORS',
        summary:
          'How Oral Rehydration Salts (ORS) replace lost water and salts safely during diarrhoea or heat.',
        keyPoints: [
          'Diarrhoea and repeated vomiting drain water and essential salts quickly, especially in young children and older adults.',
          'Use standard WHO-formula Oral Rehydration Salts (ORS) packets mixed in the exact amount of clean drinking water printed on the packet.',
          'Give small, frequent sips rather than forcing a full glass at once, and continue normal light feeding or breastfeeding.',
          'Wash hands with soap and clean water before preparing ORS or food and after using the toilet.',
        ],
        whenToAskDoctor:
          'Seek medical care urgently if there is blood in stool, persistent vomiting, very little urine, extreme thirst, sunken eyes, drowsiness, or if a child cannot drink.',
      },
      hi: {
        title: 'ORS से शरीर में पानी की कमी (डिहाइड्रेशन) से बचाव',
        summary:
          'दस्त या गर्मी में शरीर से कम हुए पानी और नमक की भरपाई के लिए ORS का सही उपयोग।',
        keyPoints: [
          'दस्त और बार-बार उल्टी से शरीर में पानी और ज़रूरी लवण तेज़ी से कम होते हैं, खासकर छोटे बच्चों और बुज़ुर्गों में।',
          'WHO मानक वाले ORS पैकेट को पैकेट पर लिखी ठीक मात्रा के साफ़ पीने के पानी में ही घोलें।',
          'एक साथ पूरा गिलास पिलाने के बजाय थोड़ी-थोड़ी देर में छोटे घूँट दें, और हल्का भोजन या स्तनपान जारी रखें।',
          'ORS या खाना बनाने से पहले और शौच के बाद साबुन व साफ़ पानी से हाथ अच्छी तरह धोएँ।',
        ],
        whenToAskDoctor:
          'मल में खून आना, लगातार उल्टी, पेशाब बहुत कम होना, बहुत अधिक प्यास, आँखें धँसना, सुस्ती या बच्चे द्वारा पी न पाना दिखे तो तुरंत डॉक्टर को दिखाएँ।',
      },
      mr: {
        title: 'ORS वापरून शरीरातील पाण्याची कमतरता टाळणे',
        summary:
          'जुलाब किंवा उष्णतेमुळे कमी झालेले पाणी आणि क्षार भरून काढण्यासाठी ORS चा सुरक्षित वापर.',
        keyPoints: [
          'जुलाब व वारंवार उलट्यांमुळे पाणी व आवश्यक क्षार वेगाने कमी होतात, विशेषतः लहान मुले आणि ज्येष्ठ नागरिकांमध्ये.',
          'WHO मानकानुसार असलेल्या ORS चे पाकीट पाकीटावर लिहिलेल्या अचूक प्रमाणातील स्वच्छ पिण्याच्या पाण्यातच मिसळा.',
          'एकदम पूर्ण पेला पाजण्याऐवजी थोड्या-थोड्या वेळाने छोटे घोट द्या आणि हलका आहार किंवा स्तनपान सुरू ठेवा.',
          'ORS तयार करण्यापूर्वी, जेवणापूर्वी आणि शौचालयानंतर साबण व स्वच्छ पाण्याने हात धुवा.',
        ],
        whenToAskDoctor:
          'शौचातून रक्त येणे, सतत उलट्या, लघवी खूप कमी होणे, तीव्र तहान, डोळे खोल जाणे, सुस्ती किंवा मुलाला पिता न येणे अशी लक्षणे दिसल्यास तात्काळ डॉक्टरांना भेटा.',
      },
    },
  },
  {
    slug: 'child-immunization-india',
    needsReview: true,
    reviewLabel: 'Needs review',
    sources: [
      {
        organization: 'WHO',
        label: 'WHO — Immunization coverage fact sheet',
        url: 'https://www.who.int/news-room/fact-sheets/detail/immunization-coverage',
      },
      {
        organization: 'Government of India',
        label: 'Ministry of Health and Family Welfare (MoHFW), Government of India',
        url: 'https://www.mohfw.gov.in/',
      },
    ],
    content: {
      en: {
        title: 'Childhood vaccination basics in India',
        summary:
          'How routine vaccines protect children and how families can keep track of scheduled doses.',
        keyPoints: [
          'Routine childhood vaccines help protect babies and children against serious preventable diseases such as polio, measles, tetanus, diphtheria, and hepatitis B.',
          'Under India’s Universal Immunization Programme (UIP), routine childhood and maternal vaccines are provided free at government health centres and immunization sessions.',
          'Keep your child’s immunization card safe and bring it to every health centre or paediatric visit so no scheduled dose is missed.',
          'If a scheduled vaccine date was missed, ask a doctor or local health worker about catch-up options rather than skipping it.',
        ],
        whenToAskDoctor:
          'Talk to your paediatrician or local government health centre if your child has a known severe allergy, is unwell on the day of vaccination, or needs a catch-up schedule.',
      },
      hi: {
        title: 'भारत में बच्चों के टीकाकरण की बुनियादी जानकारी',
        summary:
          'नियमित टीके बच्चों की रक्षा कैसे करते हैं और परिवार तय खुराकों का ध्यान कैसे रख सकते हैं।',
        keyPoints: [
          'नियमित टीके शिशुओं और बच्चों को पोलियो, खसरा, टिटनेस, डिप्थीरिया और हेपेटाइटिस-बी जैसी गंभीर बीमारियों से बचाते हैं।',
          'भारत के सार्वभौमिक टीकाकरण कार्यक्रम (UIP) के अंतर्गत सरकारी स्वास्थ्य केंद्रों और टीकाकरण सत्रों में तय टीके निःशुल्क उपलब्ध हैं।',
          'अपने बच्चे का टीकाकरण कार्ड संभालकर रखें और हर स्वास्थ्य केंद्र या बाल रोग विशेषज्ञ के पास साथ ले जाएँ।',
          'यदि किसी टीके की तारीख छूट गई हो, तो उसे छोड़ने के बजाय डॉक्टर या स्वास्थ्य कर्मी से अगली खुराक के बारे में पूछें।',
        ],
        whenToAskDoctor:
          'यदि बच्चे को किसी गंभीर एलर्जी की जानकारी हो, टीकाकरण के दिन तबीयत खराब हो या छूटे हुए टीके लगवाने हों, तो बाल रोग विशेषज्ञ या स्वास्थ्य केंद्र से सलाह लें।',
      },
      mr: {
        title: 'भारतातील बाल लसीकरणाची मूलभूत माहिती',
        summary:
          'नियमित लसी मुलांचे गंभीर आजारांपासून संरक्षण कसे करतात आणि वेळापत्रक कसे लक्षात ठेवावे.',
        keyPoints: [
          'नियमित लसी बाळांचे व मुलांचे पोलिओ, गोवर, धनुर्वात, घटसर्प आणि हिपॅटायटीस-बी सारख्या गंभीर आजारांपासून संरक्षण करतात.',
          'भारताच्या सार्वत्रिक लसीकरण कार्यक्रमांतर्गत (UIP) शासकीय आरोग्य केंद्रे व लसीकरण सत्रांत आवश्यक लसी मोफत दिल्या जातात.',
          'मुलाचे लसीकरण कार्ड जपून ठेवा आणि प्रत्येक आरोग्य केंद्र किंवा बालरोगतज्ज्ञ भेटीत सोबत न्या.',
          'एखाद्या लसीची तारीख चुकली असल्यास ती सोडून न देता डॉक्टर किंवा आरोग्य कर्मचाऱ्यांकडून पुढील वेळापत्रक विचारून घ्या.',
        ],
        whenToAskDoctor:
          'मुलाला तीव्र अ‍ॅलर्जी असल्यास, लसीकरणाच्या दिवशी आजारी असल्यास किंवा चुकलेल्या लसी पूर्ण करायच्या असल्यास बालरोगतज्ज्ञ किंवा शासकीय आरोग्य केंद्राशी संपर्क साधा.',
      },
    },
  },
];
