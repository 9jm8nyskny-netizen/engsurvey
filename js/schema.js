// دليل مقابلة – مدير المشروع ومهندس المشروع، حديقة الأمير ماجد
// مصدر واحد تستخدمه صفحة المقابلة وصفحة النتائج

export const TITLE = {
  ar: 'دليل مقابلة – مدير المشروع ومهندس المشروع، حديقة الأمير ماجد',
  en: 'Interview Guide – Project Manager and Project Engineer, Prince Majid Park',
  study: 'Associations Between Path Shading, Thermal Exposure, and Walking Use in Prince Majid Park, Jeddah',
};

export const FOLLOW_UP = {
  ar: 'أسئلة متابعة: ممكن مثال؟ • لماذا؟ • هل يمكن أن توضّح أكثر؟',
  en: 'Follow-up questions: Can you give an example? • Why? • Can you explain more?',
};

// بيانات المقابلة (رأس الدليل)
export const INFO = [
  { id: 'name', ar: 'اسم المشارك', en: 'Interviewee', type: 'text' },
  { id: 'position', ar: 'المنصب', en: 'Position', type: 'text' },
  { id: 'datetime', ar: 'التاريخ / الوقت', en: 'Date / Time', type: 'datetime-local' },
  { id: 'place', ar: 'المكان', en: 'Place', type: 'text' },
  { id: 'duration', ar: 'المدة', en: 'Duration', type: 'text', placeholder: 'مثال: 30 دقيقة' },
];

const o = (v, ar, en, extra = {}) => ({ v, ar, en, ...extra });
const OTHER = o('other', 'أخرى', 'Other', { other: true });
const ROUTES = ['R1', 'R2', 'R3', 'R4'].map(r => o(r, r, r));

export const SECTIONS = [
  {
    id: 'A', role: 'both', ar: 'الجزء أ: للاثنين (المدير + المهندس)', en: 'Part A: Both (Manager + Engineer)',
    groups: [
      { ar: '1. عنك', en: '1. About You', questions: [
        { id: 'q1', n: 1, type: 'single', required: true, ar: 'ما هو دورك في حديقة الأمير ماجد؟', en: 'What is your role in Prince Majid Park?', options: [
          o('manager', 'مدير المشروع', 'Project manager'),
          o('engineer', 'مهندس المشروع', 'Project engineer'),
          OTHER,
        ]},
        { id: 'q2', n: 2, type: 'single', ar: 'منذ متى تعمل في الحديقة؟', en: 'How long have you worked on the park?', options: [
          o('lt1', 'أقل من سنة', 'Less than 1 year'),
          o('1_3', '1–3 سنوات', '1–3 years'),
          o('gt3', 'أكثر من 3 سنوات', 'More than 3 years'),
        ]},
        { id: 'q3', n: 3, type: 'multi', ar: 'في أي مراحل عملت؟', en: 'In which stages did you work?', options: [
          o('design', 'التصميم', 'Design'),
          o('construction', 'التنفيذ', 'Construction'),
          o('operation', 'التشغيل والصيانة', 'Operation and maintenance'),
        ]},
      ]},
      { ar: '2. مسارات المشي (انظر الخريطة)', en: '2. Walking Routes (see map)', map: true, questions: [
        { id: 'q4', n: 4, type: 'matrix', ar: 'كم التظليل في كل مسار؟', en: 'How much shade does each route have?',
          rows: ROUTES, options: [
            o('full', 'كامل', 'Full'),
            o('partial', 'جزئي', 'Partial'),
            o('none', 'بلا تظليل', 'No shade'),
          ]},
        { id: 'q5', n: 5, type: 'single', ar: 'أي مسار يستخدمه الناس أكثر؟', en: 'Which route do people use the most?', options: [...ROUTES, o('nodiff', 'لا يوجد فرق', 'No difference')] },
        { id: 'q6', n: 6, type: 'single', ar: 'أي مسار يستخدمه الناس أقل؟', en: 'Which route do people use the least?', options: [...ROUTES, o('nodiff', 'لا يوجد فرق', 'No difference')] },
        { id: 'q7', n: 7, type: 'multi', ar: 'لماذا يفضّل الناس بعض المسارات؟', en: 'Why do people prefer some routes?', options: [
          o('shade', 'التظليل', 'Shade'),
          o('short', 'المسافة القصيرة', 'Short distance'),
          o('entrance', 'القرب من المدخل', 'Near the entrance'),
          o('activities', 'القرب من الأنشطة (ألعاب، مطاعم)', 'Near activities (play, food)'),
          o('lighting', 'الإضاءة الجيدة', 'Good lighting'),
          OTHER,
        ]},
        { id: 'q8', n: 8, type: 'single', ar: 'أي مسار يحتاج تظليلاً أكثر؟', en: 'Which route needs more shade the most?', options: ROUTES },
      ]},
    ],
  },
  {
    id: 'B', role: 'manager', ar: 'الجزء ب: مدير المشروع', en: 'Part B: Project Manager',
    groups: [
      { ar: '3. قرارات التصميم', en: '3. Design Decisions', questions: [
        { id: 'q9', n: 9, type: 'single', ar: 'من صمّم مسارات المشي؟', en: 'Who designed the walking paths?', options: [
          o('municipality', 'أمانة جدة', 'Jeddah Municipality'),
          o('consultant', 'مكتب استشاري', 'Design consultant'),
          o('contractor', 'المقاول', 'Contractor'),
          OTHER,
        ]},
        { id: 'q10', n: 10, type: 'single', ar: 'ما أهمية التظليل في متطلبات التصميم؟', en: 'How important was shade in the design brief?', options: [
          o('very', 'مهم جداً', 'Very important'),
          o('little', 'مهم قليلاً', 'A little important'),
          o('not', 'غير مهم', 'Not important'),
        ]},
        { id: 'q11', n: 11, type: 'single', ar: 'ما السبب الرئيسي لاختيار أنواع الأشجار على المسارات؟', en: 'What was the main reason for the tree types on the paths?', options: [
          o('water', 'قلة استهلاك الماء', 'Low water use'),
          o('identity', 'الشكل والهوية المحلية', 'Look and local identity'),
          o('cost', 'التكلفة المنخفضة', 'Low cost'),
          o('shade', 'التظليل', 'Shade'),
          OTHER,
        ]},
      ]},
      { ar: '4. الزوار والحرارة', en: '4. Visitors and Heat', questions: [
        { id: 'q12', n: 12, type: 'single', ar: 'متى يأتي أغلب الناس للمشي؟', en: 'When do most people come to walk?', options: [
          o('early', 'الصباح الباكر', 'Early morning'),
          o('afternoon', 'الظهر / العصر', 'Afternoon'),
          o('evening', 'المغرب', 'Evening (after sunset)'),
          o('night', 'الليل', 'Night'),
        ]},
        { id: 'q13', n: 13, type: 'single', ar: 'في أي موسم يأتي أغلب الزوار؟', en: 'In which season do most visitors come?', options: [
          o('winter', 'الشتاء', 'Winter'),
          o('spring', 'الربيع', 'Spring'),
          o('summer', 'الصيف', 'Summer'),
          o('same', 'نفس العدد طوال السنة', 'Same all year'),
        ]},
        { id: 'q14', n: 14, type: 'single', ar: 'هل يقل عدد الزوار في الأيام الحارة؟', en: 'Do visitor numbers drop on hot days?', options: [
          o('alot', 'نعم، كثيراً', 'Yes, a lot'),
          o('little', 'نعم، قليلاً', 'Yes, a little'),
          o('nochange', 'لا يتغير', 'No change'),
        ]},
        { id: 'q15', n: 15, type: 'single', ar: 'هل يشتكي الزوار من الحرارة؟', en: 'Do visitors complain about the heat?', options: [
          o('often', 'كثيراً', 'Often'),
          o('sometimes', 'أحياناً', 'Sometimes'),
          o('rarely', 'نادراً', 'Rarely'),
          o('never', 'أبداً', 'Never'),
        ], subs: [
          { id: 'q15b', type: 'multi', ar: 'كيف؟', en: 'How?', options: [
            o('staff', 'الموظفون', 'Staff'),
            o('social', 'التواصل الاجتماعي', 'Social media'),
            o('surveys', 'الاستبيانات', 'Surveys'),
          ]},
        ]},
        { id: 'q16', n: 16, type: 'single', ar: 'كيف تسجّلون أعداد الزوار؟', en: 'How do you record visitor numbers?', options: [
          o('gates', 'عدّادات البوابات', 'Gate counters'),
          o('cameras', 'الكاميرات', 'Cameras'),
          o('staff', 'عدّ الموظفين', 'Staff counts'),
          o('none', 'لا توجد سجلات', 'No records'),
        ]},
      ]},
      { ar: '5. التغييرات والخطط', en: '5. Changes and Plans', questions: [
        { id: 'q17', n: 17, type: 'multi', exclusive: ['nochange'], ar: 'ما الذي غيّرتموه بعد الافتتاح (2022)؟', en: 'What did you change after opening (2022)?', options: [
          o('trees', 'أضفنا أشجاراً', 'Added trees'),
          o('shades', 'أضفنا مظلات', 'Added shade structures'),
          o('paths', 'عدّلنا المسارات', 'Changed paths'),
          o('nochange', 'لا تغيير', 'No changes'),
        ]},
        { id: 'q18', n: 18, type: 'multi', exclusive: ['noplans'], ar: 'ما خططكم المستقبلية للمسارات؟', en: 'What are your future plans for the paths?', options: [
          o('trees', 'أشجار أكثر', 'More trees'),
          o('shades', 'مظلات', 'Shade structures'),
          o('misting', 'رذاذ الماء', 'Water misting'),
          o('paving', 'أرضيات أبرد', 'Cooler paving'),
          o('noplans', 'لا توجد خطط', 'No plans'),
        ]},
        { id: 'q19', n: 19, type: 'single', ar: 'هل توجد ميزانية لتظليل إضافي؟', en: 'Is there a budget for more shade?', options: [
          o('approved', 'نعم، معتمدة', 'Yes, approved'),
          o('study', 'تحت الدراسة', 'Under study'),
          o('no', 'لا', 'No'),
        ]},
      ]},
    ],
  },
  {
    id: 'C', role: 'engineer', ar: 'الجزء ج: مهندس المشروع', en: 'Part C: Project Engineer',
    groups: [
      { ar: '6. التظليل والأشجار', en: '6. Shade and Trees', questions: [
        { id: 'q20', n: 20, type: 'multi', exclusive: ['none'], ar: 'ما أنواع التظليل على المسارات؟', en: 'What shade types are on the paths?', options: [
          o('palms', 'النخيل', 'Palm trees'),
          o('trees', 'أشجار ظل', 'Shade trees'),
          o('structures', 'مظلات / برجولات', 'Shade structures (pergolas, umbrellas)'),
          o('none', 'لا يوجد تظليل', 'No shade'),
        ]},
        { id: 'q21', n: 21, type: 'multi', ar: 'ما أنواع الأشجار على المسارات؟', en: 'Which tree species are on the paths?', options: [
          o('date', 'نخيل التمر', 'Date palm'),
          o('washingtonia', 'نخيل الواشنطونيا', 'Washingtonia palm'),
          o('ficus', 'الفيكس', 'Ficus'),
          o('neem', 'النيم', 'Neem'),
          OTHER,
        ]},
        { id: 'q22', n: 22, type: 'single', ar: 'ما المسافة المعتادة بين الأشجار على المسارات؟', en: 'What is the usual distance between trees on the paths?', options: [
          o('lt5', 'أقل من 5 م', 'Less than 5 m'),
          o('5_10', '5–10 م', '5–10 m'),
          o('gt10', 'أكثر من 10 م', 'More than 10 m'),
        ]},
        { id: 'q23', n: 23, type: 'single', ar: 'هل أُجريت دراسات للشمس أو الظل في التصميم؟', en: 'Were sun or shade studies done in the design?', options: [
          o('sun', 'دراسة شمس / ظل', 'Sun/shade study'),
          o('thermal', 'دراسة حرارية (مناخ محلي)', 'Thermal (microclimate) study'),
          o('none', 'لا توجد دراسة', 'No study'),
          o('unsure', 'غير متأكد', 'Not sure'),
        ]},
      ]},
      { ar: '7. المسارات والري', en: '7. Paths and Irrigation', questions: [
        { id: 'q24', n: 24, type: 'single', ar: 'ما مادة أرضيات المسارات؟', en: 'What is the paving material of the paths?', options: [
          o('pavers', 'بلاط خرساني (إنترلوك)', 'Concrete pavers'),
          o('stone', 'حجر طبيعي', 'Natural stone'),
          o('asphalt', 'أسفلت', 'Asphalt'),
          OTHER,
        ], subs: [
          { id: 'q24b', type: 'single', ar: 'اللون', en: 'Colour', options: [
            o('light', 'فاتح', 'Light'), o('dark', 'غامق', 'Dark'), o('mixed', 'مختلط', 'Mixed'),
          ]},
        ]},
        { id: 'q25', n: 25, type: 'single', ar: 'ما عرض المسارات الرئيسية؟', en: 'What is the width of the main paths?', options: [
          o('lt3', 'أقل من 3 م', 'Less than 3 m'),
          o('3_5', '3–5 م', '3–5 m'),
          o('gt5', 'أكثر من 5 م', 'More than 5 m'),
        ]},
        { id: 'q26', n: 26, type: 'single', ar: 'ما نظام الري المستخدم للأشجار؟', en: 'What irrigation system is used for the trees?', options: [
          o('drip', 'بالتنقيط', 'Drip'),
          o('bubbler', 'نافورات (Bubbler)', 'Bubbler'),
          o('sprinkler', 'رشاشات', 'Sprinkler'),
          OTHER,
        ], subs: [
          { id: 'q26b', type: 'single', ar: 'مصدر المياه', en: 'Water source', options: [
            o('treated', 'مياه معالجة', 'Treated water'), o('desal', 'محلاة', 'Desalinated'), o('ground', 'جوفية', 'Groundwater'),
          ]},
        ]},
        { id: 'q27', n: 27, type: 'single', ar: 'ما أكبر تحدٍّ للحفاظ على التظليل؟', en: 'What is the biggest challenge to keep the shade?', options: [
          o('water', 'مياه الري', 'Irrigation water'),
          o('cost', 'التكلفة', 'Cost'),
          o('health', 'صحة الأشجار ونموها', 'Tree health and growth'),
          o('damage', 'تلف المظلات', 'Damage to structures'),
          OTHER,
        ]},
        { id: 'q28', n: 28, type: 'multi', ar: 'ما الأكواد أو الأدلة المستخدمة؟', en: 'Which codes or guidelines were used?', options: [
          o('municipality', 'أدلة أمانة جدة', 'Jeddah Municipality guidelines'),
          o('sbc', 'كود البناء السعودي', 'Saudi Building Code'),
          o('intl', 'معايير دولية', 'International standards'),
          OTHER,
        ]},
      ]},
    ],
  },
  {
    id: 'D', role: 'both', ar: 'الجزء د: للاثنين', en: 'Part D: Both',
    groups: [
      { ar: '8. الختام', en: '8. Closing', questions: [
        { id: 'q29', n: 29, type: 'multi', ar: 'ما البيانات التي يمكن أن نحصل عليها للبحث؟', en: 'Which data can we get for the research?', options: [
          o('drawings', 'مخططات الحديقة', 'Park drawings'),
          o('visitors', 'أعداد الزوار', 'Visitor numbers'),
          o('trees', 'قائمة الأشجار', 'Tree list'),
          o('weather', 'بيانات الطقس', 'Weather data'),
          o('request', 'تحتاج طلباً رسمياً', 'Needs an official request'),
        ]},
        { id: 'q30', n: 30, type: 'text', short: true, ar: 'من غيرك تنصح بمقابلته؟', en: 'Who else should we talk to?' },
        { id: 'q31', n: 31, type: 'text', ar: 'هل هناك شيء آخر تحب أن تقوله؟', en: 'Is there anything else you want to tell us?' },
      ]},
    ],
  },
];

export const ROLE_TAG = {
  both: { ar: 'للاثنين', en: 'Both' },
  manager: { ar: 'مدير المشروع', en: 'Project Manager' },
  engineer: { ar: 'مهندس المشروع', en: 'Project Engineer' },
};

export const ALL_Q = SECTIONS.flatMap(s => s.groups.flatMap(g => g.questions));
export const Q = Object.fromEntries(ALL_Q.flatMap(q => [[q.id, q], ...(q.subs || []).map(s => [s.id, s])]));

export function optLabel(qid, v) {
  const q = Q[qid];
  const all = [...(q?.options || []), ...(q?.rows || [])];
  const opt = all.find(x => String(x.v) === String(v));
  return opt ? opt.ar : String(v ?? '');
}
