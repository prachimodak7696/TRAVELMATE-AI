import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'mr' | 'hi';

export interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Nav
    'nav.home': 'Home',
    'nav.planner': 'Plan Trip',
    'nav.smart_tourism': 'Smart Tourism',
    'nav.destinations': 'Destinations',
    'nav.itinerary': 'Itinerary',
    'nav.digital_twin': '3D Digital Twin',
    'nav.budget': 'Budget & What-If',
    'nav.expenses': 'Split Expenses',
    'nav.safety': 'Safety Radar',
    'nav.map': 'Map',
    'nav.assistant': 'AI Companion',
    'nav.saved': 'Saved Trips',
    'nav.tagline': 'Explore More. Plan Less.',
    'nav.theme_dark': 'Dark Mode',
    'nav.theme_light': 'Light Mode',

    // Hero
    'hero.badge': 'LangGraph Multi-Agent Architecture',
    'hero.title_part1': 'Your Journey,',
    'hero.title_part2': 'Planned by AI.',
    'hero.subtitle': 'Experience next-generation travel planning. 8 specialized AI agents collaborate in real time to curate personalized itineraries, calculate realistic budgets, and dynamically replan around weather.',
    'hero.cta_plan': 'Start Planning My Trip',
    'hero.cta_flagship': 'Launch Flagship Mahabaleshwar Demo (₹20k)',
    'hero.cta_twin': '3D Digital Twin',
    'hero.agents_count': 'Specialized Agents',
    'hero.budget_aligned': '100% Budget Aligned',
    'hero.dynamic_weather': 'Dynamic Weather Replanning',

    // 5 Core Project Pillars
    'core.badge': 'Project Vision • 5 Core Pillars',
    'core.title': '5 Foundational Architectural Pillars',
    'core.subtitle': 'The core differentiators that set TRAVELMATE AI apart as a full-stack multi-agent system:',
    'core.p1_name': '1. Agentic AI',
    'core.p1_desc': 'Multiple specialized agents collaborate autonomously to make travel decisions.',
    'core.p2_name': '2. Digital Twin',
    'core.p2_desc': 'A virtual 3D representation of the tourist destination that users can explore.',
    'core.p3_name': '3. Dynamic Replanning',
    'core.p3_desc': 'The system updates travel plans selectively when conditions or preferences change.',
    'core.p4_name': '4. Smart Optimization',
    'core.p4_desc': 'The system balances budget, distance, travel time, and user preferences.',
    'core.p5_name': '5. Group Intelligence',
    'core.p5_desc': 'Multiple travellers can collaboratively plan a trip with 95% satisfaction consensus.',

    // 5 Signature Points
    'points.section_badge': 'Core Architectural Highlights',
    'points.section_title': '5 Signature Innovations & Flagship Capabilities',
    'points.section_subtitle': 'Explore how TRAVELMATE AI bridges LangGraph multi-agent decision systems with Three.js 3D spatial digital twins, dynamic what-if simulation, and group intelligence.',
    'points.p1_title': '1. 3D Destination Digital Twin & Route Simulation',
    'points.p1_desc': 'Interactive Three.js WebGL terrain of Mahabaleshwar (1,080m–1,439m MSL) with 3D landmark models for Pratapgad Fort, Lingmala Waterfall, Venna Lake, Arthur\'s Seat, and Mapro Garden.',
    'points.p1_cta': 'Launch 3D Destination Explorer',
    'points.p2_title': '2. Dynamic What-If Travel Simulator',
    'points.p2_desc': 'Interactive scenario controls for testing budget variations (₹12,000–₹45,000), duration extensions, squad sizes (2–10 friends), transit modes, and rain alerts with real-time cost delta.',
    'points.p2_cta': 'Test What-If Scenarios',
    'points.p3_title': '3. Smart Group Expense Splitter & Math',
    'points.p3_desc': 'Splitwise-style collaborative bill tracker for 5 friends. Computes individual fair shares, assigns net balance badges (+₹ to receive / -₹ to pay), and resolves multi-party debts with greedy math.',
    'points.p3_cta': 'Open Group Expense Ledger',
    'points.p4_title': '4. Voice AI Companion & Group Consensus',
    'points.p4_desc': 'Hands-free voice recognition (Web Speech API) and natural audio speech synthesis connected to active trip state with transparent 95% Group Consensus Score.',
    'points.p4_cta': 'Talk with Voice AI Companion',
    'points.p5_title': '5. Pune to Mahabaleshwar Flagship Live Execution',
    'points.p5_desc': 'Executes all 8 LangGraph agents. Reconciles total expenses to ₹19,834 (₹166 surplus, zero deficit) recommending MSRTC Shivshahi AC Bus and Zostel rooms for 5 friends.',
    'points.p5_cta': 'Execute Pune to Mahabaleshwar Plan',
    'points.p5_safety_cta': 'View 24x7 Safety Radar',

    // Expense Splitter
    'exp.badge': 'Module D • Smart Group Expense Splitter',
    'exp.title': 'Group Expense Ledger & Splitwise Math',
    'exp.desc': 'Automatic equal and custom bill splitting for 5 friends. Minimum-transaction algorithm resolves who owes whom with zero friction.',
    'exp.total_spend': 'Total Group Spend',
    'exp.fair_share': 'Per Person Fair Share',
    'exp.transactions': 'Settlement Transactions',
    'exp.active_bills': 'Active Bills Logged',
    'exp.member_balances': 'Member Balances & Individual Net Share',
    'exp.settlement_plan': 'Settlement Plan (Who Pays Whom)',
    'exp.add_bill_btn': 'Add Group Bill',
    'exp.to_receive': 'to receive',
    'exp.to_pay': 'to pay',
    'exp.settled': 'Settled',

    // Safety Radar
    'safe.badge': 'Module D • 24x7 Travel Safety & Hazard Assistant',
    'safe.title': 'Safety Radar & Emergency Services',
    'safe.desc': 'Real-time Ghat road safety advisories, 24x7 verified helplines, nearby trauma hospitals, and pre-departure safety checklist.',
    'safe.safety_score': 'Destination Safety Score',
    'safe.helplines': 'Verified Emergency & Tourist Helplines (Tap to Call)',
    'safe.hazards': 'Live Terrain & Weather Hazard Advisories',
    'safe.hospitals': 'Nearest Hospitals & Trauma Units',
    'safe.checklist': 'Pre-Departure Ghat Safety Checklist',

    // Voice Assistant
    'voice.badge': 'Module B • Voice-Enabled AI Travel Companion',
    'voice.title': 'Conversational Agent Assistant',
    'voice.desc': 'Hands-free voice and text chat synced with active LangGraph trip state.',
    'voice.listening': 'Listening to your voice input...',
    'voice.send': 'Send',
    'voice.listen': 'Listen',
    'voice.stop': 'Stop',
    'voice.speaking': 'Speaking...',
    'voice.try_asking': 'Try Asking:',

    // What-If
    'whatif.title': 'Dynamic What-If Travel Simulator',
    'whatif.desc': 'Test alternative budget limits, group sizes, weather conditions, and transport modes with real-time impact delta.',
    'whatif.budget': 'Target Group Budget',
    'whatif.group_size': 'Group Size',
    'whatif.duration': 'Trip Duration',
    'whatif.transit': 'Simulate Transit Option from Pune',
    'whatif.rain_toggle': 'Simulate Monsoon / Heavy Fog Alert',
    'whatif.apply_btn': 'Apply What-If Scenario to Master Plan'
  },

  mr: {
    // Nav
    'nav.home': 'मुख्यपृष्ठ',
    'nav.planner': 'सहल नियोजन',
    'nav.smart_tourism': 'स्मार्ट पर्यटन AI',
    'nav.destinations': 'गंतव्ये',
    'nav.itinerary': 'प्रवास योजना',
    'nav.digital_twin': '३D डिजिटल ट्विन',
    'nav.budget': 'बजेट आणि सिम्युलेटर',
    'nav.expenses': 'खर्च वाटणी',
    'nav.safety': 'सुरक्षा रडार',
    'nav.map': 'नकाशा',
    'nav.assistant': 'AI प्रवासी मित्र',
    'nav.saved': 'जतन सहली',
    'nav.tagline': 'अधिक फिरा. कमी चिंता करा.',
    'nav.theme_dark': 'डार्क मोड',
    'nav.theme_light': 'लाईट मोड',

    // Hero
    'hero.badge': 'लँगग्राफ मल्टी-एजंट आर्किटेक्चर',
    'hero.title_part1': 'तुमचा प्रवास,',
    'hero.title_part2': 'AI द्वारे नियोजित.',
    'hero.subtitle': 'पुढील पिढीचा प्रवास नियोजनाचा अनुभव घ्या. ८ विशेष AI एजंट रिअल-टाईममध्ये वैयक्तिक प्रवास योजना तयार करण्यासाठी, वाजवी बजेट ठरवण्यासाठी आणि हवामानानुसार पुन्हा नियोजन करण्यासाठी एकत्र काम करतात.',
    'hero.cta_plan': 'माझी सहल नियोजित करा',
    'hero.cta_flagship': 'पुणे ते महाबळेश्वर फ्लॅगशिप सहल (५ मित्र, ₹२०,०००)',
    'hero.cta_twin': '३D डिजिटल ट्विन',
    'hero.agents_count': 'विशेष AI एजंट',
    'hero.budget_aligned': '१००% बजेटमध्ये',
    'hero.dynamic_weather': 'हवामान आधारित नियोजन',

    // 5 Core Project Pillars
    'core.badge': 'प्रकल्प उद्दिष्ट • ५ प्रमुख खांब',
    'core.title': '५ मूलभूत तंत्रज्ञान स्तंभ',
    'core.subtitle': 'TRAVELMATE AI ला संपूर्ण मल्टी-एजंट सिस्टीम म्हणून वेगळे ठरवणारे ५ मुख्य पैलू:',
    'core.p1_name': '१. एजंटिक AI (Agentic AI)',
    'core.p1_desc': 'प्रवासाचे सर्व निर्णय घेण्यासाठी अनेक विशेष AI एजंट स्वायत्तपणे एकत्र काम करतात.',
    'core.p2_name': '२. डिजिटल ट्विन (Digital Twin)',
    'core.p2_desc': 'पर्यटन स्थळाचे परस्परसंवादी आभासी ३D रूप जे युजर्स स्वतः ३D मध्ये एक्सप्लोर करू शकतात.',
    'core.p3_name': '३. डायनॅमिक पुन्हा नियोजन (Dynamic Replanning)',
    'core.p3_desc': 'हवामान किंवा आवडीनिवडी बदलल्यास सिस्टीम संपूर्ण ट्रिप न बदलता निवडक भाग तत्काळ अद्ययावत करते.',
    'core.p4_name': '४. स्मार्ट ऑप्टिमायझेशन (Smart Optimization)',
    'core.p4_desc': 'बजेट, अंतर, प्रवासाची वेळ आणि पर्यटकांच्या आवडी यामध्ये अचूक संतुलन राखते.',
    'core.p5_name': '५. ग्रुप बुद्धिमत्ता (Group Intelligence)',
    'core.p5_desc': 'अनेक मित्र एकत्र येऊन ९५% सहमतीने आणि समान समाधानाने सहल नियोजित करू शकतात.',

    // 5 Signature Points
    'points.section_badge': 'महत्त्वाची वैशिष्ट्ये',
    'points.section_title': '५ प्रमुख तंत्रज्ञान वैशिष्ट्ये आणि फ्लॅगशिप क्षमता',
    'points.section_subtitle': 'TRAVELMATE AI लँगग्राफ मल्टी-एजंट निर्णय प्रणालीला Three.js 3D डिजिटल ट्विन, व्हॉट-इफ सिम्युलेटर आणि ग्रुप बुद्धिमत्तेशी कसे जोडते ते पहा.',
    'points.p1_title': '१. ३D डिजिटल ट्विन आणि रूट सिम्युलेशन',
    'points.p1_desc': 'महाबळेश्वरचे परस्परसंवादी Three.js WebGL थ्रीडी भूदृश्य (१०८०मी–१४३९मी). प्रतापगड किल्ला, लिंगमळा धबधबा, वेण्णा तलाव, आर्थर्स सीट आणि मॅप्रो गार्डनचे थ्रीडी मॉडेल्स, थेट मार्ग ट्रॅकर आणि पाऊस-धुक्याचे वातावरण नियंत्रक.',
    'points.p1_cta': '३D डिजिटल ट्विन सुरू करा',
    'points.p2_title': '२. डायनॅमिक व्हॉट-इफ ट्रॅव्हल सिम्युलेटर',
    'points.p2_desc': 'बजेट बदल (₹१२,००० ते ₹४५,०००), दिवसांची संख्या, मित्रांची संख्या (२ ते १०), बस/कॅब प्रवास आणि पावसाचा इशारा यावर त्वरित खर्चातील फरक तपासण्यासाठी थेट स्लाइडर्स.',
    'points.p2_cta': 'व्हॉट-इफ परिस्थिती तपासा',
    'points.p3_title': '३. स्मार्ट ग्रुप खर्च वाटणी (स्प्लिटव्हाइस गणित)',
    'points.p3_desc': '५ मित्रांसाठी स्प्लिटव्हाइस पद्धतीचे बिल ट्रॅकर. प्रत्येकाचा योग्य हिस्सा, कोणाला किती पैसे मिळायचे (+₹) किंवा द्यायचे (-₹) आणि कमीत कमी व्यवहारांमध्ये कर्ज निवारण.',
    'points.p3_cta': 'ग्रुप खर्च वही उघडा',
    'points.p4_title': '४. व्हॉईस AI साथी आणि ग्रुप सहमती',
    'points.p4_desc': 'बोलून संवाद साधण्यासाठी वेब स्पीच API (आवाज ओळख आणि बोलून दाखवणे) सह थेट सहलीमध्ये बदल आणि सर्व मित्रांच्या आवडीनुसार ९५% ग्रुप सहमती स्कोअर.',
    'points.p4_cta': 'व्हॉईस AI मित्राशी बोला',
    'points.p5_title': '५. पुणे ते महाबळेश्वर थेट अंमलबजावणी (शून्य तूट)',
    'points.p5_desc': 'सर्व ८ लँगग्राफ एजंट्स चालवून एकूण अंदाजित खर्च ₹१९,८३४ वर मर्यादित केला जातो (₹१६६ शिल्लक, शून्य तूट). MSRTC शिवशाही एसी बस आणि झोस्टेल महाबळेश्वर रूम्सची शिफारस.',
    'points.p5_cta': 'पुणे ते महाबळेश्वर योजना चालवा',
    'points.p5_safety_cta': '२४x७ सुरक्षा रडार पहा',

    // Expense Splitter
    'exp.badge': 'मॉड्यूल D • स्मार्ट ग्रुप खर्च वाटणी',
    'exp.title': 'ग्रुप खर्च वही आणि स्प्लिटव्हाइस गणित',
    'exp.desc': '५ मित्रांसाठी समान आणि सानुकूल बिल वाटणी. कोण कोणाला किती पैसे देणार हे विना अडथळा ठरवा.',
    'exp.total_spend': 'एकूण ग्रुप खर्च',
    'exp.fair_share': 'प्रत्येक व्यक्तीचा हिस्सा',
    'exp.transactions': 'सेटलमेंट व्यवहार',
    'exp.active_bills': 'नोंदवलेली बिले',
    'exp.member_balances': 'मित्रांचे बॅलन्स आणि वैयक्तिक हिस्सा',
    'exp.settlement_plan': 'सेटलमेंट प्लॅन (कोणी कोणाला द्यावे)',
    'exp.add_bill_btn': 'नवीन खर्च जोडा',
    'exp.to_receive': 'मिळायचे आहेत',
    'exp.to_pay': 'द्यायचे आहेत',
    'exp.settled': 'पूर्ण सेटल झाले',

    // Safety Radar
    'safe.badge': 'मॉड्यूल D • २४x७ प्रवास सुरक्षा आणि मदत',
    'safe.title': 'सुरक्षा रडार आणि आपत्कालीन सेवा',
    'safe.desc': 'पसरणी घाटातील रस्ते सुरक्षा इशारे, २४x७ प्रमाणित हेल्पलाइन, जवळचे अतिदक्षता रुग्णालये आणि चेकलिस्ट.',
    'safe.safety_score': 'गंतव्य सुरक्षा स्कोअर',
    'safe.helplines': 'प्रमाणित आपत्कालीन आणि पर्यटक हेल्पलाइन (कॉल करण्यासाठी टॅप करा)',
    'safe.hazards': 'थेट भूभाग आणि हवामान धोक्याचे इशारे',
    'safe.hospitals': 'जवळची रुग्णालये आणि ट्रॉमा सेंटर्स',
    'safe.checklist': 'घाटात जाण्यापूर्वी सुरक्षा चेकलिस्ट',

    // Voice Assistant
    'voice.badge': 'मॉड्यूल B • व्हॉईस-सक्षम AI प्रवासी साथीदार',
    'voice.title': 'संभाषणक्षम AI प्रवासी सहाय्यक',
    'voice.desc': 'बोलून किंवा टाईप करून तुमच्या सक्रिय सहलीमध्ये रिअल-टाइम बदल करा.',
    'voice.listening': 'तुमचा आवाज ऐकत आहे...',
    'voice.send': 'पाठवा',
    'voice.listen': 'ऐका',
    'voice.stop': 'थांबवा',
    'voice.speaking': 'बोलत आहे...',
    'voice.try_asking': 'असे विचारून पहा:',

    // What-If
    'whatif.title': 'डायनॅमिक व्हॉट-इफ ट्रॅव्हल सिम्युलेटर',
    'whatif.desc': 'पर्यायी बजेट, मित्रांची संख्या, हवामान आणि वाहतुकीचे पर्याय तपासून रिअल-टाइम फरक पहा.',
    'whatif.budget': 'लक्ष्य ग्रुप बजेट',
    'whatif.group_size': 'मित्रांची संख्या',
    'whatif.duration': 'सहलीचा कालावधी (दिवस)',
    'whatif.transit': 'पुण्यावरून प्रवासाचा पर्याय निवडा',
    'whatif.rain_toggle': 'पाऊस / दाट धुक्याची चेतावणी सिम्युलेट करा',
    'whatif.apply_btn': 'मास्टर प्लॅनवर लागू करा'
  },

  hi: {
    // Nav
    'nav.home': 'होम',
    'nav.planner': 'ट्रिप प्लान करें',
    'nav.smart_tourism': 'स्मार्ट पर्यटन AI',
    'nav.destinations': 'गंतव्य',
    'nav.itinerary': 'यात्रा कार्यक्रम',
    'nav.digital_twin': '3D डिजिटल ट्विन',
    'nav.budget': 'बजट और वॉट-इफ',
    'nav.expenses': 'खर्च विभाजन',
    'nav.safety': 'सुरक्षा रडार',
    'nav.map': 'मानचित्र',
    'nav.assistant': 'AI साथी',
    'nav.saved': 'सहेजी गई ट्रिप्स',
    'nav.tagline': 'अधिक घूमें। कम योजना बनाएं।',
    'nav.theme_dark': 'डार्क मोड',
    'nav.theme_light': 'लाइट मोड',

    // Hero
    'hero.badge': 'लैंगग्राफ मल्टी-एजेंट आर्किटेक्चर',
    'hero.title_part1': 'आपकी यात्रा,',
    'hero.title_part2': 'AI द्वारा नियोजित।',
    'hero.subtitle': 'अगली पीढ़ी की यात्रा योजना का अनुभव लें। 8 विशेषज्ञ AI एजेंट रीयल-टाइम में व्यक्तिगत यात्रा कार्यक्रम तैयार करने, यथार्थवादी बजट की गणना करने और मौसम के अनुसार फिर से योजना बनाने के लिए सहयोग करते हैं।',
    'hero.cta_plan': 'मेरी यात्रा प्लान करें',
    'hero.cta_flagship': 'पुणे से महाबलेश्वर फ्लैगशिप ट्रिप (५ दोस्त, ₹२०,०००)',
    'hero.cta_twin': '3D डिजिटल ट्विन',
    'hero.agents_count': 'विशेषज्ञ एजेंट',
    'hero.budget_aligned': '100% बजट के अनुसार',
    'hero.dynamic_weather': 'मौसम आधारित पुनर्नियोजन',

    // 5 Core Project Pillars
    'core.badge': 'परियोजना विज़न • ५ प्रमुख स्तंभ',
    'core.title': '५ मूलभूत वास्तुशिल्प स्तंभ',
    'core.subtitle': 'TRAVELMATE AI को एक पूर्ण मल्टी-एजेंट सिस्टम के रूप में सबसे अलग बनाने वाले ५ प्रमुख स्तंभ:',
    'core.p1_name': '1. एजेंटिक AI (Agentic AI)',
    'core.p1_desc': 'यात्रा के सभी निर्णय लेने के लिए कई विशेषज्ञ AI एजेंट स्वायत्त रूप से सहयोग करते हैं।',
    'core.p2_name': '2. डिजिटल ट्विन (Digital Twin)',
    'core.p2_desc': 'पर्यटन स्थल का वर्चुअल 3D रूप जिसे उपयोगकर्ता 3D में स्वयं एक्सप्लोर कर सकते हैं।',
    'core.p3_name': '3. डायनामिक पुनर्नियोजन (Dynamic Replanning)',
    'core.p3_desc': 'मौसम या प्राथमिकताएं बदलने पर सिस्टम पूरी योजना को दोबारा बनाए बिना चुनिंदा अपडेट करता है।',
    'core.p4_name': '4. स्मार्ट ऑप्टिमाइज़ेशन (Smart Optimization)',
    'core.p4_desc': 'बजट, दूरी, यात्रा समय और व्यक्तिगत प्राथमिकताओं के बीच सटीक संतुलन स्थापित करता है।',
    'core.p5_name': '5. समूह बुद्धिमत्ता (Group Intelligence)',
    'core.p5_desc': 'कई दोस्त 95% आम सहमति और निष्पक्ष हिस्सेदारी के साथ मिलकर ट्रिप प्लान कर सकते हैं।',

    // 5 Signature Points
    'points.section_badge': 'मुख्य तकनीकी विशेषताएं',
    'points.section_title': '5 प्रमुख नवाचार और फ्लैगशिप क्षमताएं',
    'points.section_subtitle': 'देखें कि TRAVELMATE AI लैंगग्राफ मल्टी-एजेंट निर्णय प्रणाली को Three.js 3D डिजिटल ट्विन, वॉट-इफ सिम्युलेटर और ग्रुप इंटेलिजेंस के साथ कैसे जोड़ता है।',
    'points.p1_title': '1. 3D डिजिटल ट्विन और रूट सिमुलेशन',
    'points.p1_desc': 'महाबलेश्वर का इंटरएक्टिव Three.js WebGL 3D इलाके का दृश्य (1,080m–1,439m MSL)। प्रतापगढ़ किला, लिंगमाला झरना, वेन्ना झील, आर्थर्स सीट और मैप्रो गार्डन के 3D मॉडल और बारिश/कोहरे का वातावरण नियंत्रण।',
    'points.p1_cta': '3D डिजिटल ट्विन शुरू करें',
    'points.p2_title': '2. डायनामिक वॉट-इफ ट्रैवल सिम्युलेटर',
    'points.p2_desc': 'बजट में बदलाव (₹12,000 से ₹45,000), अवधि, दोस्तों की संख्या (2 से 10), बस/कैब विकल्प और बारिश अलर्ट के साथ रीयल-टाइम लागत अंतर का त्वरित परीक्षण।',
    'points.p2_cta': 'वॉट-इफ परिदृश्यों का परीक्षण करें',
    'points.p3_title': '3. स्मार्ट ग्रुप खर्च विभाजन (स्प्लिटवाइज़ गणित)',
    'points.p3_desc': '5 दोस्तों के लिए स्प्लिटवाइज़-शैली का सहयोगी बिल ट्रैकर। व्यक्तिगत उचित हिस्सेदारी की गणना, नेट बैलेंस बैज (+₹ पाने हैं / -₹ देने हैं), और न्यूनतम लेनदेन में कर्ज निपटान।',
    'points.p3_cta': 'ग्रुप खर्च बहीखाता खोलें',
    'points.p4_title': '4. वॉयस AI साथी और समूह सहमति',
    'points.p4_desc': 'हैंड्स-फ्री वॉयस रिकग्निशन (Web Speech API) और प्राकृतिक ऑडियो वाक् संश्लेषण के साथ सक्रिय ट्रिप स्टेट में रीयल-टाइम बदलाव और 95% ग्रुप सहमति स्कोर।',
    'points.p4_cta': 'वॉयस AI साथी से बात करें',
    'points.p5_title': '5. पुणे से महाबलेश्वर लाइव निष्पादन (शून्य घाटा)',
    'points.p5_desc': 'सभी 8 लैंगग्राफ एजेंटों को निष्पादित करता है। कुल अनुमानित खर्च ₹19,834 तक सीमित (₹166 अधिशेष, शून्य घाटा)। 5 दोस्तों के लिए MSRTC शिवशाही एसी बस और ज़ोस्टेल रूम्स की सिफारिश।',
    'points.p5_cta': 'पुणे से महाबलेश्वर योजना चलाएं',
    'points.p5_safety_cta': '24x7 सुरक्षा रडार देखें',

    // Expense Splitter
    'exp.badge': 'मॉड्यूल D • स्मार्ट ग्रुप खर्च विभाजन',
    'exp.title': 'ग्रुप खर्च बहीखाता और स्प्लिटवाइज़ गणित',
    'exp.desc': '5 दोस्तों के लिए स्वचालित समान और कस्टम बिल विभाजन। न्यूनतम लेनदेन एल्गोरिदम शून्य घर्षण के साथ तय करता है कि किसे किसको देना है।',
    'exp.total_spend': 'कुल ग्रुप खर्च',
    'exp.fair_share': 'प्रति व्यक्ति हिस्सा',
    'exp.transactions': 'निपटान लेनदेन',
    'exp.active_bills': 'दर्ज किए गए बिल',
    'exp.member_balances': 'सदस्य बैलेंस और व्यक्तिगत शुद्ध हिस्सा',
    'exp.settlement_plan': 'निपटान योजना (किसे किसको देना है)',
    'exp.add_bill_btn': 'नया खर्च जोड़ें',
    'exp.to_receive': 'पाने हैं',
    'exp.to_pay': 'देने हैं',
    'exp.settled': 'निपटान पूर्ण',

    // Safety Radar
    'safe.badge': 'मॉड्यूल D • 24x7 यात्रा सुरक्षा और सहायता',
    'safe.title': 'सुरक्षा रडार और आपातकालीन सेवाएं',
    'safe.desc': 'पसरणी घाट सड़क सुरक्षा सलाह, 24x7 सत्यापित हेल्पलाइन, निकटतम ट्रॉमा अस्पताल और प्रस्थान-पूर्व चेकलिस्ट।',
    'safe.safety_score': 'गंतव्य सुरक्षा स्कोर',
    'safe.helplines': 'सत्यापित आपातकालीन और पर्यटक हेल्पलाइन (कॉल करने के लिए टैप करें)',
    'safe.hazards': 'लाइव इलाका और मौसम खतरा सलाह',
    'safe.hospitals': 'निकटतम अस्पताल और ट्रॉमा यूनिट्स',
    'safe.checklist': 'घाट पर जाने से पहले सुरक्षा चेकलिस्ट',

    // Voice Assistant
    'voice.badge': 'मॉड्यूल B • वॉयस-सक्षम AI यात्रा साथी',
    'voice.title': 'संवादात्मक AI यात्रा सहायक',
    'voice.desc': 'हैंड्स-फ्री वॉयस और टेक्स्ट चैट जो सक्रिय लैंगग्राफ ट्रिप स्टेट के साथ समन्वयित है।',
    'voice.listening': 'आपकी आवाज़ सुन रहा हूँ...',
    'voice.send': 'भेजें',
    'voice.listen': 'सुनें',
    'voice.stop': 'रोकें',
    'voice.speaking': 'बोल रहा हूँ...',
    'voice.try_asking': 'ऐसे पूछकर देखें:',

    // What-If
    'whatif.title': 'डायनामिक वॉट-इफ ट्रैवल सिम्युलेटर',
    'whatif.desc': 'रीयल-टाइम प्रभाव अंतर के साथ वैकल्पिक बजट सीमा, समूह आकार, मौसम और परिवहन विकल्पों का परीक्षण करें।',
    'whatif.budget': 'टारगेट ग्रुप बजट',
    'whatif.group_size': 'ग्रुप का आकार (दोस्त)',
    'whatif.duration': 'यात्रा की अवधि (दिन)',
    'whatif.transit': 'पुणे से यात्रा विकल्प का चयन करें',
    'whatif.rain_toggle': 'बारिश / घने कोहरे का अलर्ट सिम्युलेट करें',
    'whatif.apply_btn': 'मास्टर प्लान पर लागू करें'
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('travelmate_lang') as Language;
    if (saved === 'en' || saved === 'mr' || saved === 'hi') return saved;
    return 'en';
  });

  useEffect(() => {
    localStorage.setItem('travelmate_lang', language);
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    const dict = translations[language] || translations.en;
    if (dict[key]) return dict[key];
    if (translations.en[key]) return translations.en[key];
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
