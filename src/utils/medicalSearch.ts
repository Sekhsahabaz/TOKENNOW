import type { Doctor, Chamber } from '../types/index';
import type { LanguageCode } from './i18n';

export interface SymptomMapping {
  id: string;
  specialtyTargets: string[]; // standard specialty strings like 'General Physician', 'Orthopedics', etc.
  keywords: string[]; // multi-lingual keywords and phrases
  labels: {
    en: string;
    bn: string;
    hi: string;
  };
  icon: string;
}

export const SYMPTOM_DATABASE: SymptomMapping[] = [
  {
    id: 'fever_general',
    specialtyTargets: ['General Physician', 'Internal Medicine', 'Family Medicine', 'Pediatrics'],
    keywords: [
      // Hindi / Hinglish
      'bukhar', 'bukhar ka doctor', 'bukhar ke doctor', 'bukhaar', 'sardi', 'jukam', 'zukham', 'khansi',
      'badan dard', 'kamjori', 'kamzori', 'viral', 'typhoid', 'malaria', 'dengue', 'dava', 'davai',
      'dawa ka doctor', 'infections', 'chilled', 'gala kharab', 'thand lagna',
      // Bengali / Benglish
      'jor', 'jorer daktar', 'jorer doctor', 'sordi', 'kashi', 'thanda laga', 'shorir kharap', 'shorir betha',
      'betha bedona', 'medicine daktar', 'medicine doctor', 'daktarbabu', 'daktar', 'ghuroni',
      // English
      'fever', 'cold', 'cough', 'flu', 'general physician', 'medicine', 'internal medicine', 'weakness',
      'infection', 'viral fever', 'headache', 'bp', 'blood pressure'
    ],
    labels: {
      en: 'Fever, Cold & General Medicine',
      bn: 'জ্বর, সর্দি, কাশি ও মেডিসিন',
      hi: 'बुखार, सर्दी, खांसी व जनरल फिजिशियन'
    },
    icon: '🤒'
  },
  {
    id: 'bone_joint',
    specialtyTargets: ['Orthopedics', 'Orthopedic Surgeon', 'Joint Specialist'],
    keywords: [
      // Hindi / Hinglish
      'haddi', 'haddi ka doctor', 'haddi ke doctor', 'hadi', 'haddiyo ka doctor', 'jodo ka dard', 'jod dard',
      'ghutna dard', 'ghutne ka dard', 'kamar dard', 'peeth dard', 'hath pair dard', 'chot', 'fracture',
      'plaster', 'tuti haddi', 'gathiya', 'spine', 'slip disc', 'neck pain', 'shoulder pain', 'ligament',
      // Bengali / Benglish
      'hader daktar', 'had er daktar', 'had', 'hader doctor', 'had betha', 'hat betha', 'pa betha',
      'pither betha', 'komor betha', 'ghutnar betha', 'joint betha', 'bather daktar', 'bath', 'osteo',
      'gathiya betha', 'plaster', 'chot', 'morcha',
      // English
      'bone', 'bone doctor', 'bones', 'ortho', 'orthopedic', 'orthopedics', 'orthopaedics', 'joint',
      'knee pain', 'back pain', 'fracture', 'spine', 'arthritis', 'ligament', 'slip disc'
    ],
    labels: {
      en: 'Bone, Joint & Orthopedics',
      bn: 'হাড়, জয়েন্ট ও অর্থোপেডিক',
      hi: 'हड्डी, जोड़ व ऑर्थोपेडिक'
    },
    icon: '🦴'
  },
  {
    id: 'stomach_digestive',
    specialtyTargets: ['Gastroenterology', 'General Physician', 'General Surgery'],
    keywords: [
      // Hindi / Hinglish
      'pet', 'pet ka doctor', 'pet ke doctor', 'pet dard', 'pet me jalan', 'pet kharab', 'pet phoolna',
      'gas', 'acidity', 'ulti', 'dast', 'loose motion', 'kabz', 'bawasir', 'bawaseer', 'piles',
      'liver ka doctor', 'piliya', 'jaundice', 'bhookh na lagna', 'digestion problem', 'stomach doctor',
      'apach', 'khana na pachna', 'pet saaf na hona',
      // Bengali / Benglish
      'peter daktar', 'peter doctor', 'pet betha', 'pete jala', 'gas', 'acidity', 'bok jala', 'ombol',
      'jhoril pet', 'bhabashir', 'piles', 'liver er daktar', 'jaundice', 'bomi', 'pet kharap', 'hajom somoshya',
      'paykhana problem', 'pet phapa',
      // English
      'stomach', 'stomach doctor', 'stomach ache', 'belly', 'tummy', 'gas', 'acidity', 'gastro',
      'gastroenterology', 'gastroenterologist', 'liver', 'jaundice', 'digestion', 'constipation',
      'diarrhea', 'vomiting', 'piles', 'endoscopy', 'abdomen'
    ],
    labels: {
      en: 'Stomach, Gas & Gastroenterology',
      bn: 'পেট ব্যথা, গ্যাস ও গ্যাস্ট্রো',
      hi: 'पेट दर्द, गैस व गैस्ट्रो'
    },
    icon: '🫄'
  },
  {
    id: 'heart_cardio',
    specialtyTargets: ['Cardiology', 'Cardiologist', 'Cardiac Specialist'],
    keywords: [
      // Hindi / Hinglish
      'dil', 'dil ka doctor', 'dil ke doctor', 'chhati me dard', 'seene me dard', 'ghabrahat', 'dhadkan',
      'heart attack', 'bp badhna', 'blood pressure ka doctor', 'heart specialist', 'chhati ka doctor',
      'saans fulna', 'cholesterol', 'cardio', 'cardiology',
      // Bengali / Benglish
      'hater daktar', 'heart daktar', 'heart er daktar', 'buker betha', 'chhatir betha', 'dhadkani',
      'book dhorfor', 'high bp', 'cardiology daktar', 'heart rog',
      // English
      'heart', 'heart doctor', 'cardio', 'cardiology', 'cardiologist', 'chest pain', 'palpitations',
      'hypertension', 'blood pressure', 'cardiac', 'ecg', 'angioplasty'
    ],
    labels: {
      en: 'Heart & Cardiology',
      bn: 'হার্ট ও কার্ডিওলজি',
      hi: 'दिल व कार्डियोलॉजी'
    },
    icon: '❤️'
  },
  {
    id: 'child_pediatric',
    specialtyTargets: ['Pediatrics', 'Child Specialist', 'Pediatrician'],
    keywords: [
      // Hindi / Hinglish
      'bacho ka doctor', 'bachon ka doctor', 'bacha', 'bachhe', 'chhota bacha', 'shishu doctor',
      'shishu rog visheshagya', 'newborn baby', 'tika', 'vaccination', 'bache ko bukhar', 'bache ki khansi',
      'bacho ke daant', 'pediatrician',
      // Bengali / Benglish
      'bachader daktar', 'bachader doctor', 'shishu daktar', 'shishu bisheshoggo', 'choto bacha',
      'bachar jor', 'bachar kashi', 'tika', 'nabojatok', 'shishu rog', 'shishuder daktar',
      // English
      'child', 'children', 'kids', 'baby', 'newborn', 'infant', 'pediatric', 'pediatrics',
      'pediatrician', 'child specialist', 'toddler', 'vaccine'
    ],
    labels: {
      en: 'Child Specialist & Pediatrics',
      bn: 'শিশু বিশেষজ্ঞ ও পেডিয়াট্রিক্স',
      hi: 'बच्चों के डॉक्टर व पीडियाट्रिक्स'
    },
    icon: '👶'
  },
  {
    id: 'women_gynecology',
    specialtyTargets: ['Gynecology', 'Obstetrics & Gynecology', 'Gynaecologist', 'Lady Doctor'],
    keywords: [
      // Hindi / Hinglish
      'aurat ka doctor', 'auraton ka doctor', 'mahila doctor', 'mahilaon ki doctor', 'lady doctor',
      'delivery', 'delivery ka doctor', 'garbhvati', 'pregnancy ka doctor', 'mahavari', 'periods ki samasya',
      'bacha dani', 'stri rog', 'pcod', 'pcos', 'white discharge', 'banchpan', 'infertility', 'gynae',
      // Bengali / Benglish
      'mohila daktar', 'mohilader daktar', 'stri rog', 'garbhoboti', 'pregnancy', 'period somoshya',
      'bachadanir daktar', 'delivery daktar', 'lady specialist', 'banchatwo', 'gynaecology',
      // English
      'women', 'female', 'lady doctor', 'pregnancy', 'pregnant', 'delivery', 'periods', 'menstruation',
      'gynecology', 'gynaecology', 'gynecologist', 'obstetrics', 'pcod', 'pcos', 'infertility'
    ],
    labels: {
      en: 'Women Health & Gynecology',
      bn: 'মহিলা ও প্রসূতি রোগ (গাইনোকোলজি)',
      hi: 'महिला व प्रसूति रोग (गाइनेकोलॉजी)'
    },
    icon: '👩‍⚕️'
  },
  {
    id: 'skin_hair',
    specialtyTargets: ['Dermatology', 'Dermatologist', 'Skin Specialist'],
    keywords: [
      // Hindi / Hinglish
      'chamdi ka doctor', 'chamdi ke doctor', 'twacha rog', 'skin specialist', 'daad', 'khujli',
      'pimple', 'muhase', 'bal jhadna', 'dandruff', 'rashed', 'fungal', 'allergy', 'safed daag',
      'skin doctor', 'hair fall', 'eczema', 'psoriasis',
      // Bengali / Benglish
      'chamrar daktar', 'chamrar doctor', 'twak bisheshoggo', 'chul pora', 'khujli', 'dad', 'rash',
      'pimple', 'allergy', 'twaker daktar', 'dermatologist', 'chul betha', 'shoker daag',
      // English
      'skin', 'skin doctor', 'dermatology', 'dermatologist', 'hair', 'hair fall', 'dandruff',
      'acne', 'pimples', 'rash', 'itching', 'allergy', 'eczema', 'psoriasis', 'fungal'
    ],
    labels: {
      en: 'Skin, Hair & Dermatology',
      bn: 'চামড়া, চুল ও ডার্মাটোলজি',
      hi: 'त्वचा, बाल व डर्मेटोलॉजी'
    },
    icon: '🧴'
  },
  {
    id: 'eye_vision',
    specialtyTargets: ['Ophthalmology', 'Eye Specialist', 'Ophthalmologist'],
    keywords: [
      // Hindi / Hinglish
      'aankh ka doctor', 'aankhon ka doctor', 'aankh me jalan', 'chashma', 'motiyabind', 'roshni',
      'dhoondhla dikhna', 'eye specialist', 'aankh lal hona', 'aankh se pani', 'retina',
      // Bengali / Benglish
      'chokher daktar', 'chokher doctor', 'chokh jala', 'chashma', 'chani', 'cataract', 'dristi somoshya',
      'eye specialist', 'chokh lal', 'chokh theke jol',
      // English
      'eye', 'eyes', 'vision', 'sight', 'eye doctor', 'ophthalmology', 'ophthalmologist', 'cataract',
      'glaucoma', 'spectacles', 'glasses', 'blurry vision', 'lasik'
    ],
    labels: {
      en: 'Eye Care & Ophthalmology',
      bn: 'চোখের চিকিৎসা ও অপথ্যালমোলজি',
      hi: 'आँखों का इलाज व नेत्र रोग'
    },
    icon: '👁️'
  },
  {
    id: 'dental_teeth',
    specialtyTargets: ['Dental', 'Dentistry', 'Dental Surgeon', 'Dentist'],
    keywords: [
      // Hindi / Hinglish
      'dant ka doctor', 'danto ka doctor', 'dant dard', 'masudo me khoon', 'danto me keeda', 'rct',
      'root canal', 'daant hilna', 'braces', 'dental specialist', 'teeth doctor',
      // Bengali / Benglish
      'daant', 'danter daktar', 'danter doctor', 'daant betha', 'marir betha', 'daante poka',
      'dental surgeon', 'daant tola',
      // English
      'dental', 'dentist', 'dentistry', 'tooth', 'teeth', 'toothache', 'gums', 'bleeding gums',
      'root canal', 'cavity', 'braces', 'mouth'
    ],
    labels: {
      en: 'Dental & Tooth Care',
      bn: 'দাঁত ও ডেন্টাল কেয়ার',
      hi: 'दाँत व डेंटल केयर'
    },
    icon: '🦷'
  },
  {
    id: 'ent_ear_nose_throat',
    specialtyTargets: ['ENT', 'Otorhinolaryngology', 'ENT Specialist'],
    keywords: [
      // Hindi / Hinglish
      'kaan naak gala', 'kaan ka doctor', 'naak ka doctor', 'gale ka doctor', 'kaan dard', 'naak behna',
      'gala kharab', 'tonsil', 'sinus', 'ent specialist', 'kam sunai dena', 'kaan se peep',
      // Bengali / Benglish
      'kan nak gola', 'kaner daktar', 'naker daktar', 'golar daktar', 'kan betha', 'nak bondho',
      'sinus', 'tonsil', 'gola betha', 'ent bisheshoggo', 'kaner doctor',
      // English
      'ent', 'ear', 'nose', 'throat', 'sinus', 'tonsils', 'sore throat', 'hearing', 'ear pain',
      'otorhinolaryngology', 'blocked nose'
    ],
    labels: {
      en: 'ENT (Ear, Nose, Throat)',
      bn: 'ইএনটি (কান, নাক, গলা)',
      hi: 'ईएनटी (कान, नाक, गला)'
    },
    icon: '👂'
  },
  {
    id: 'neuro_psychiatry',
    specialtyTargets: ['Neurology', 'Psychiatry', 'Neuro Specialist', 'Brain Specialist'],
    keywords: [
      // Hindi / Hinglish
      'dimag ka doctor', 'dimag ke doctor', 'nason ka doctor', 'mansik doctor', 'sar dard', 'migraine',
      'chakkar aana', 'lakwa', 'paralysis', 'mirgi', 'fits', 'depression', 'tension', 'neend na aana',
      // Bengali / Benglish
      'mathar daktar', 'snayur daktar', 'nerve er daktar', 'mansik daktar', 'matha betha', 'migraine',
      'matha ghora', 'paralysis', 'brain specialist', 'chinta', 'anxiety',
      // English
      'brain', 'nerve', 'neurology', 'neurologist', 'migraine', 'headache', 'paralysis', 'stroke',
      'epilepsy', 'seizure', 'psychiatrist', 'depression', 'insomnia', 'neuro'
    ],
    labels: {
      en: 'Brain, Nerve & Mental Health',
      bn: 'স্নায়ু, মস্তিষ্ক ও মানসিক স্বাস্থ্য',
      hi: 'नसों, दिमाग व मानसिक स्वास्थ्य'
    },
    icon: '🧠'
  },
  {
    id: 'diabetes_endocrine',
    specialtyTargets: ['General Physician', 'Internal Medicine', 'Endocrinology', 'Diabetologist'],
    keywords: [
      // Hindi / Hinglish
      'sugar', 'sugar ka doctor', 'diabetes', 'madhumeha', 'thyroid', 'insulin', 'sugar badhna', 'endocrinologist',
      // Bengali / Benglish
      'sugar er daktar', 'diabetes daktar', 'madhumeho', 'thyroid daktar', 'sugar rog',
      // English
      'sugar', 'diabetes', 'thyroid', 'endocrine', 'endocrinology', 'diabetologist', 'hormone'
    ],
    labels: {
      en: 'Diabetes & Thyroid',
      bn: 'ডায়াবেটিস ও থাইরয়েড',
      hi: 'शुगर, डायबिटीज व थायरॉइड'
    },
    icon: '🩸'
  },
  {
    id: 'kidney_urology',
    specialtyTargets: ['Urology', 'Nephrology', 'General Surgery'],
    keywords: [
      // Hindi / Hinglish
      'kidney', 'kidney ka doctor', 'gurde ka doctor', 'peshab me jalan', 'pathri', 'stone', 'kidney stone',
      'urology', 'urologist', 'mutra rog', 'peshab me khoon', 'prostate',
      // Bengali / Benglish
      'kidney daktar', 'kidney er daktar', 'pathorer daktar', 'peshab jala', 'mutro rog', 'urologist', 'stone rog',
      // English
      'kidney', 'kidney stone', 'stone', 'urology', 'urologist', 'nephrology', 'nephrologist', 'urine', 'prostate'
    ],
    labels: {
      en: 'Kidney, Stone & Urology',
      bn: 'কিডনি, পাথর ও ইউরোলজি',
      hi: 'किडनी, पथरी व मूत्र रोग'
    },
    icon: '💧'
  },
  {
    id: 'chest_pulmonology',
    specialtyTargets: ['Pulmonology', 'Chest Specialist', 'General Physician', 'Respiratory Medicine'],
    keywords: [
      // Hindi / Hinglish
      'saans ki bimari', 'saans fulna', 'dama', 'asthma', 'chest doctor', 'fephde ka doctor', 'tb', 'cough',
      // Bengali / Benglish
      'haphani', 'saas kosto', 'asthma daktar', 'buker daktar', 'chest specialist', 'tb daktar',
      // English
      'lungs', 'pulmonology', 'pulmonologist', 'asthma', 'breathing', 'respiratory', 'tb', 'bronchitis'
    ],
    labels: {
      en: 'Lungs, Asthma & Pulmonology',
      bn: 'ফুসফুস, হাঁপানি ও বক্ষব্যাধি',
      hi: 'फेफड़े, सांस व दमा रोग'
    },
    icon: '🫁'
  }
];

export interface SearchMatchResult {
  doctor: Doctor;
  chamber?: Chamber;
  score: number;
  matchedSymptom?: SymptomMapping;
  matchedReason?: string;
}

/**
 * Normalizes strings by removing extra spaces, lowercase, and stripping simple diacritics
 */
export function normalizeSearchTerm(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .trim()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Intelligent Multi-Lingual Medical Search Algorithm
 */
export function searchDoctors(
  query: string,
  doctors: Doctor[],
  chambers: Chamber[],
  language: LanguageCode = 'en'
): SearchMatchResult[] {
  const q = normalizeSearchTerm(query);
  if (!q) {
    return doctors.map((doc) => ({
      doctor: doc,
      chamber: chambers.find((c) => c.id === doc.chamberId),
      score: 1
    }));
  }

  // 1. Check if the query matches any known symptom/colloquial phrase
  const matchedSymptoms: { symptom: SymptomMapping; matchWeight: number }[] = [];

  for (const symptom of SYMPTOM_DATABASE) {
    for (const kw of symptom.keywords) {
      const normalizedKw = normalizeSearchTerm(kw);
      if (q === normalizedKw) {
        matchedSymptoms.push({ symptom, matchWeight: 100 });
        break;
      } else if (q.includes(normalizedKw) || normalizedKw.includes(q)) {
        matchedSymptoms.push({ symptom, matchWeight: 75 });
        break;
      }
    }
  }

  const results: SearchMatchResult[] = [];

  for (const doc of doctors) {
    const chamber = chambers.find((c) => c.id === doc.chamberId);
    let score = 0;
    let bestMatchedSymptom: SymptomMapping | undefined;
    let matchedReason = '';

    const docName = normalizeSearchTerm(doc.name);
    const docSpecialty = normalizeSearchTerm(doc.specialty);
    const docQual = normalizeSearchTerm(doc.qualification);
    const chamberName = chamber ? normalizeSearchTerm(chamber.name) : '';
    const chamberArea = chamber ? normalizeSearchTerm(chamber.area) : '';

    // Direct Doctor Name Match (Highest Weight)
    if (docName.includes(q)) {
      score += 120;
      matchedReason = `Doctor Name: ${doc.name}`;
    }

    // Direct Specialty Match
    if (docSpecialty.includes(q) || q.includes(docSpecialty)) {
      score += 100;
      matchedReason = `Specialty: ${doc.specialty}`;
    }

    // Check Symptom Match
    for (const { symptom, matchWeight } of matchedSymptoms) {
      const isTargetSpecialty = symptom.specialtyTargets.some((target) =>
        docSpecialty.includes(normalizeSearchTerm(target)) ||
        normalizeSearchTerm(target).includes(docSpecialty)
      );

      if (isTargetSpecialty) {
        const bonus = matchWeight + 50;
        if (bonus > score) {
          score = bonus;
          bestMatchedSymptom = symptom;
          const label = symptom.labels[language] || symptom.labels.en;
          matchedReason = `${label}`;
        }
      }
    }

    // Chamber Name / Area Match
    if (chamberName.includes(q)) {
      score += 60;
      if (!matchedReason) matchedReason = `Clinic: ${chamber?.name}`;
    }
    if (chamberArea.includes(q)) {
      score += 50;
      if (!matchedReason) matchedReason = `Area: ${chamber?.area}`;
    }

    // Qualification Match (e.g. MBBS, MD, Ortho, DCH)
    if (docQual.includes(q)) {
      score += 40;
      if (!matchedReason) matchedReason = `Qualification: ${doc.qualification}`;
    }

    // Partial word token matches
    const tokens = q.split(' ').filter(t => t.length > 2);
    for (const t of tokens) {
      if (docName.includes(t)) score += 20;
      if (docSpecialty.includes(t)) score += 25;
      if (chamberName.includes(t)) score += 15;
      if (chamberArea.includes(t)) score += 15;
    }

    if (score > 0) {
      results.push({
        doctor: doc,
        chamber,
        score,
        matchedSymptom: bestMatchedSymptom,
        matchedReason
      });
    }
  }

  // Sort descending by relevance score
  return results.sort((a, b) => b.score - a.score);
}

/**
 * Returns popular one-tap symptom chips formatted for current language
 */
export function getPopularSymptomChips(language: LanguageCode = 'en') {
  return SYMPTOM_DATABASE.slice(0, 7).map((s) => ({
    id: s.id,
    label: s.labels[language] || s.labels.en,
    icon: s.icon,
    searchQuery: s.keywords[0] // top keyword (e.g. 'bukhar', 'haddi', 'pet')
  }));
}
