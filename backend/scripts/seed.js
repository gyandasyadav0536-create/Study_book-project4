const path = require('path');
const fs = require('fs');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const Category = require('../models/Category');
const Book = require('../models/Book');
const User = require('../models/User');
const { pdfUploadsDir, coverUploadsDir } = require('../config/storage');

const CATEGORIES = [
  {
    name: 'NCERT Books',
    slug: 'ncert-books',
    description: 'Official NCERT textbooks and solutions for Classes 1 to 12.',
    icon: 'BookOpen',
    accentColor: '#2563EB',
    isPopular: true,
    order: 1,
  },
  {
    name: 'CBSE Books',
    slug: 'cbse-books',
    description: 'CBSE sample papers, revision notes, and reference guides.',
    icon: 'GraduationCap',
    accentColor: '#4F46E5',
    isPopular: true,
    order: 2,
  },
  {
    name: 'State Board Books',
    slug: 'state-board-books',
    description: 'State board curriculum textbooks and chapter-wise summaries.',
    icon: 'School',
    accentColor: '#0EA5E9',
    isPopular: true,
    order: 3,
  },
  {
    name: 'Class 1 to 12',
    slug: 'class-1-to-12',
    description: 'Complete school curriculum organized from Primary to Senior Secondary.',
    icon: 'Layers',
    accentColor: '#7C3AED',
    isPopular: true,
    order: 4,
  },
  {
    name: 'Competitive Exams',
    slug: 'competitive-exams',
    description: 'Comprehensive preparation material for national & state exams.',
    icon: 'Award',
    accentColor: '#6366F1',
    isPopular: true,
    order: 5,
  },
  {
    name: 'SSC',
    slug: 'ssc',
    description: 'SSC CGL, CHSL, MTS quantitative aptitude, reasoning & English.',
    icon: 'Target',
    accentColor: '#2563EB',
    isPopular: true,
    order: 6,
  },
  {
    name: 'UPSC',
    slug: 'upsc',
    description: 'UPSC Civil Services Prelims & Mains polity, history, and economy.',
    icon: 'Landmark',
    accentColor: '#7C3AED',
    isPopular: true,
    order: 7,
  },
  {
    name: 'Railway',
    slug: 'railway',
    description: 'RRB NTPC, Group D technical & general awareness guides.',
    icon: 'TrainFront',
    accentColor: '#0284C7',
    isPopular: false,
    order: 8,
  },
  {
    name: 'Banking',
    slug: 'banking',
    description: 'IBPS PO, Clerk, SBI & RBI quantitative and banking awareness.',
    icon: 'Building2',
    accentColor: '#4338CA',
    isPopular: false,
    order: 9,
  },
  {
    name: 'General Knowledge',
    slug: 'general-knowledge',
    description: 'Current affairs, static GK, Indian geography, and science facts.',
    icon: 'Globe',
    accentColor: '#8B5CF6',
    isPopular: true,
    order: 10,
  },
];

async function generateSamplePdf({ filename, title, author, subject, classLevel, chapters }) {
  const filePath = path.join(pdfUploadsDir, filename);
  if (fs.existsSync(filePath)) {
    return { url: `/uploads/pdfs/${filename}`, pageCount: chapters.length + 2 };
  }

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Page 1: Cover / Title Page
  const coverPage = pdfDoc.addPage([595, 842]);
  coverPage.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: rgb(0.97, 0.98, 1) });
  coverPage.drawRectangle({ x: 0, y: 650, width: 595, height: 192, color: rgb(0.145, 0.388, 0.922) });

  coverPage.drawText('STUDYBOOK DIGITAL EDITION', {
    x: 48,
    y: 790,
    size: 12,
    font: fontBold,
    color: rgb(0.85, 0.92, 1),
  });
  coverPage.drawText(title.slice(0, 48), {
    x: 48,
    y: 730,
    size: 24,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  coverPage.drawText(`${subject}  |  ${classLevel}`, {
    x: 48,
    y: 688,
    size: 14,
    font: fontRegular,
    color: rgb(0.9, 0.95, 1),
  });

  coverPage.drawText(`Author / Publisher: ${author}`, {
    x: 48,
    y: 590,
    size: 14,
    font: fontBold,
    color: rgb(0.12, 0.16, 0.24),
  });
  coverPage.drawText('Table of Contents', {
    x: 48,
    y: 530,
    size: 16,
    font: fontBold,
    color: rgb(0.145, 0.388, 0.922),
  });

  chapters.forEach((ch, idx) => {
    coverPage.drawText(`${idx + 1}. ${ch.heading}`, {
      x: 56,
      y: 495 - idx * 28,
      size: 12,
      font: fontRegular,
      color: rgb(0.2, 0.25, 0.35),
    });
    coverPage.drawText(`Page ${idx + 2}`, {
      x: 490,
      y: 495 - idx * 28,
      size: 12,
      font: fontBold,
      color: rgb(0.45, 0.5, 0.6),
    });
  });

  coverPage.drawText('Published for StudyBook E-Learning Platform. Use Zoom & Bookmarks in the reader.', {
    x: 48,
    y: 48,
    size: 10,
    font: fontRegular,
    color: rgb(0.45, 0.5, 0.6),
  });

  // Chapter Pages
  chapters.forEach((ch, idx) => {
    const page = pdfDoc.addPage([595, 842]);
    page.drawRectangle({ x: 0, y: 782, width: 595, height: 60, color: rgb(0.95, 0.96, 0.99) });
    page.drawText(`${title.slice(0, 42)}  •  ${subject}`, {
      x: 48,
      y: 806,
      size: 10,
      font: fontBold,
      color: rgb(0.35, 0.4, 0.55),
    });
    page.drawText(`Page ${idx + 2}`, {
      x: 505,
      y: 806,
      size: 10,
      font: fontBold,
      color: rgb(0.145, 0.388, 0.922),
    });

    page.drawText(`Chapter ${idx + 1}: ${ch.heading}`, {
      x: 48,
      y: 730,
      size: 20,
      font: fontBold,
      color: rgb(0.1, 0.14, 0.24),
    });

    let cursorY = 685;
    for (const para of ch.paragraphs) {
      const words = para.split(' ');
      let line = '';
      for (const word of words) {
        if ((line + ' ' + word).length > 78) {
          page.drawText(line.trim(), {
            x: 48,
            y: cursorY,
            size: 12,
            font: fontRegular,
            color: rgb(0.2, 0.24, 0.32),
          });
          cursorY -= 20;
          line = word;
        } else {
          line += ' ' + word;
        }
      }
      if (line.trim()) {
        page.drawText(line.trim(), {
          x: 48,
          y: cursorY,
          size: 12,
          font: fontRegular,
          color: rgb(0.2, 0.24, 0.32),
        });
        cursorY -= 30;
      }
    }

    // Highlight box
    page.drawRectangle({
      x: 48,
      y: Math.max(120, cursorY - 105),
      width: 499,
      height: 90,
      color: rgb(0.93, 0.95, 1),
      borderColor: rgb(0.145, 0.388, 0.922),
      borderWidth: 1,
    });
    page.drawText('KEY TAKEAWAY', {
      x: 64,
      y: Math.max(185, cursorY - 35),
      size: 11,
      font: fontBold,
      color: rgb(0.145, 0.388, 0.922),
    });
    page.drawText(ch.keyTakeaway.slice(0, 74), {
      x: 64,
      y: Math.max(158, cursorY - 62),
      size: 11,
      font: fontRegular,
      color: rgb(0.15, 0.2, 0.3),
    });
  });

  // Final Practice Page
  const practicePage = pdfDoc.addPage([595, 842]);
  practicePage.drawText('Quick Revision & Practice Questions', {
    x: 48,
    y: 760,
    size: 20,
    font: fontBold,
    color: rgb(0.486, 0.227, 0.929),
  });
  const questions = [
    `1. Summarize the core principles covered in ${title}.`,
    `2. Solve 5 timed practice problems from ${subject} (${classLevel}).`,
    '3. Bookmark important formulas and review your notes before exams.',
    '4. Track your reading progress inside your StudyBook Library.',
  ];
  questions.forEach((q, idx) => {
    practicePage.drawText(q, {
      x: 48,
      y: 700 - idx * 40,
      size: 12,
      font: fontRegular,
      color: rgb(0.2, 0.24, 0.32),
    });
  });

  const pdfBytes = await pdfDoc.save();
  await fs.promises.writeFile(filePath, pdfBytes);
  return { url: `/uploads/pdfs/${filename}`, pageCount: pdfDoc.getPageCount() };
}

function generateCoverSvg({ filename, title, subject, classLevel, color1, color2 }) {
  const filePath = path.join(coverUploadsDir, filename);
  if (!fs.existsSync(filePath)) {
    const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const words = safeTitle.split(' ');
    const line1 = words.slice(0, 3).join(' ');
    const line2 = words.slice(3, 6).join(' ');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="540" viewBox="0 0 400 540">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${color1}"/>
      <stop offset="100%" stop-color="${color2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="540" rx="24" fill="url(#bg)"/>
  <circle cx="340" cy="80" r="95" fill="rgba(255,255,255,0.12)"/>
  <circle cx="60" cy="470" r="120" fill="rgba(255,255,255,0.08)"/>
  <rect x="32" y="36" width="136" height="32" rx="16" fill="rgba(255,255,255,0.22)"/>
  <text x="100" y="57" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#ffffff" text-anchor="middle">${classLevel}</text>
  <text x="32" y="190" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="#ffffff">${line1}</text>
  <text x="32" y="230" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="#ffffff">${line2}</text>
  <rect x="32" y="264" width="64" height="5" rx="2.5" fill="rgba(255,255,255,0.75)"/>
  <text x="32" y="310" font-family="Arial, sans-serif" font-size="18" fill="rgba(255,255,255,0.9)">${subject}</text>
  <text x="32" y="492" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="rgba(255,255,255,0.85)">STUDYBOOK EDITION</text>
</svg>`;
    fs.writeFileSync(filePath, svg, 'utf8');
  }
  return `/uploads/covers/${filename}`;
}

const SAMPLE_BOOKS = [
  {
    title: 'NCERT Mathematics Class 12 Part I',
    author: 'NCERT Editorial Board',
    categorySlug: 'ncert-books',
    classLevel: 'Class 12',
    subject: 'Mathematics',
    description: 'Complete Class 12 Mathematics Part I covering Relations, Functions, Matrices, Determinants, and Calculus.',
    allowDownload: true,
    isTrending: true,
    isRecommended: true,
    views: 1420,
    downloads: 540,
    colors: ['#2563EB', '#7C3AED'],
    tags: ['ncert', 'maths', 'calculus', 'class 12'],
    chapters: [
      {
        heading: 'Relations and Functions',
        paragraphs: [
          'A relation R on a set A is reflexive if (a, a) belongs to R for every element a in A. It is symmetric if (a, b) in R implies (b, a) in R, and transitive if (a, b) and (b, c) in R imply (a, c) in R.',
          'An equivalence relation satisfies reflexivity, symmetry, and transitivity simultaneously. Invertible functions must be both one-one (injective) and onto (surjective).',
        ],
        keyTakeaway: 'Bijective functions always possess a unique inverse function.',
      },
      {
        heading: 'Matrices and Determinants',
        paragraphs: [
          'A matrix is a rectangular array of numbers arranged in rows and columns. Matrix multiplication is associative but generally not commutative.',
          'Every square matrix has an associated determinant. A square matrix A is invertible if and only if det(A) is non-zero.',
        ],
        keyTakeaway: 'A square matrix is non-singular when its determinant is non-zero.',
      },
      {
        heading: 'Continuity and Differentiability',
        paragraphs: [
          'A function f(x) is continuous at x = c if the left-hand limit, right-hand limit, and f(c) are all finite and equal.',
          'Every differentiable function is continuous, though the converse is not always true (for example, f(x) = |x| at x = 0).',
        ],
        keyTakeaway: 'Differentiability implies continuity, but continuity does not imply differentiability.',
      },
    ],
  },
  {
    title: 'NCERT Science Class 10 Complete Guide',
    author: 'NCERT Science Panel',
    categorySlug: 'ncert-books',
    classLevel: 'Class 10',
    subject: 'Science',
    description: 'Chemical reactions, acids & bases, life processes, electricity, and magnetic effects of current.',
    allowDownload: true,
    isTrending: true,
    isRecommended: true,
    views: 1890,
    downloads: 720,
    colors: ['#0284C7', '#2563EB'],
    tags: ['ncert', 'science', 'physics', 'chemistry', 'class 10'],
    chapters: [
      {
        heading: 'Chemical Reactions and Equations',
        paragraphs: [
          'A balanced chemical equation obeys the law of conservation of mass: the number of atoms of each element remains identical on both sides of the equation.',
          'Types of reactions include combination, decomposition, displacement, double displacement, and redox reactions.',
        ],
        keyTakeaway: 'Oxidation is the gain of oxygen or loss of electrons; reduction is the reverse.',
      },
      {
        heading: 'Electricity and Ohm’s Law',
        paragraphs: [
          'Electric current I is the rate of flow of electric charge Q through a conductor: I = Q / t, measured in Amperes.',
          'According to Ohm’s Law, V = I * R at constant temperature, where R is electrical resistance measured in Ohms.',
        ],
        keyTakeaway: 'In series circuits current stays constant; in parallel circuits voltage stays constant.',
      },
    ],
  },
  {
    title: 'CBSE Physics Class 12 Board Master',
    author: 'Dr. R.K. Sharma',
    categorySlug: 'cbse-books',
    classLevel: 'Class 12',
    subject: 'Physics',
    description: 'High-yield CBSE Class 12 Physics revision notes, derivations, and solved board questions.',
    allowDownload: true,
    isTrending: true,
    isRecommended: false,
    views: 980,
    downloads: 310,
    colors: ['#4F46E5', '#7C3AED'],
    tags: ['cbse', 'physics', 'electrostatics', 'optics'],
    chapters: [
      {
        heading: 'Electrostatics and Gauss Law',
        paragraphs: [
          'Coulomb’s law gives the electrostatic force between two point charges proportional to the product of charges and inversely proportional to the square of distance.',
          'Gauss’s theorem states that total electric flux through a closed surface equals 1/epsilon_0 times the enclosed charge.',
        ],
        keyTakeaway: 'Electric field inside a hollow charged conductor is always zero.',
      },
      {
        heading: 'Wave Optics & Interference',
        paragraphs: [
          'Young’s double-slit experiment demonstrates the wave nature of light through constructive and destructive interference fringes.',
          'Fringe width depends directly on wavelength and screen distance, and inversely on slit separation.',
        ],
        keyTakeaway: 'Coherent sources maintain a constant phase difference over time.',
      },
    ],
  },
  {
    title: 'SSC CGL Quantitative Aptitude & Shortcuts',
    author: 'A.K. Verma',
    categorySlug: 'ssc',
    classLevel: 'Competitive',
    subject: 'Quantitative Aptitude',
    description: 'Speed math, percentages, ratio, geometry, trigonometry, and previous year SSC CGL Tier-I & II questions.',
    allowDownload: true,
    isTrending: true,
    isRecommended: true,
    views: 2150,
    downloads: 940,
    colors: ['#2563EB', '#1D4ED8'],
    tags: ['ssc', 'cgl', 'chsl', 'quant', 'maths'],
    chapters: [
      {
        heading: 'Percentage & Profit-Loss Tricks',
        paragraphs: [
          'Memorizing fraction-to-percentage equivalents (1/8 = 12.5%, 1/6 = 16.66%, 1/12 = 8.33%) cuts calculation time by more than half in SSC exams.',
          'Successive percentage change of a% and b% equals (a + b + ab/100)%.',
        ],
        keyTakeaway: 'Always calculate profit or loss percentage on Cost Price unless stated otherwise.',
      },
      {
        heading: 'Trigonometry & Geometry Identities',
        paragraphs: [
          'For right-angled triangles, remember Pythagorean triplets like (3,4,5), (5,12,13), (8,15,17), and (7,24,25).',
          'Standard identities: sin^2(x) + cos^2(x) = 1 and sec^2(x) - tan^2(x) = 1.',
        ],
        keyTakeaway: 'Value-putting method solves 40% of SSC algebra and trigonometry questions in under 15 seconds.',
      },
    ],
  },
  {
    title: 'UPSC Indian Polity & Constitution',
    author: 'M.L. Deshmukh',
    categorySlug: 'upsc',
    classLevel: 'Competitive',
    subject: 'Polity',
    description: 'Fundamental Rights, Directive Principles, Parliament, Federalism, and Constitutional Bodies for UPSC CSE.',
    allowDownload: false,
    isTrending: true,
    isRecommended: true,
    views: 1760,
    downloads: 0,
    colors: ['#7C3AED', '#5B21B6'],
    tags: ['upsc', 'polity', 'constitution', 'ias'],
    chapters: [
      {
        heading: 'Preamble and Fundamental Rights',
        paragraphs: [
          'The Preamble declares India to be a Sovereign, Socialist, Secular, Democratic Republic. Fundamental Rights are enshrined in Part III (Articles 12-35).',
          'Article 32 grants the Right to Constitutional Remedies, enabling citizens to approach the Supreme Court directly.',
        ],
        keyTakeaway: 'Basic Structure Doctrine was established in the landmark Kesavananda Bharati case (1973).',
      },
      {
        heading: 'Parliament and Legislative Process',
        paragraphs: [
          'Parliament comprises the President, Lok Sabha (House of the People), and Rajya Sabha (Council of States).',
          'Money Bills can only be introduced in the Lok Sabha with prior recommendation of the President.',
        ],
        keyTakeaway: 'Joint sitting of Parliament is presided over by the Speaker of the Lok Sabha.',
      },
    ],
  },
  {
    title: 'Railway RRB NTPC & Group D General Science',
    author: 'ExamPulse Team',
    categorySlug: 'railway',
    classLevel: 'Competitive',
    subject: 'General Science',
    description: 'Focused Physics, Chemistry, and Biology one-liners and MCQs tailored for RRB NTPC & Group D.',
    allowDownload: true,
    isTrending: false,
    isRecommended: true,
    views: 840,
    downloads: 290,
    colors: ['#0284C7', '#0369A1'],
    tags: ['railway', 'rrb', 'ntpc', 'science'],
    chapters: [
      {
        heading: 'Units, Measurements & Motion',
        paragraphs: [
          'SI units: Force in Newton, Work/Energy in Joule, Power in Watt, Frequency in Hertz, and Pressure in Pascal.',
          'Newton’s first law defines inertia; second law gives F = m*a; third law states every action has an equal and opposite reaction.',
        ],
        keyTakeaway: 'Light year is a unit of distance, not time.',
      },
      {
        heading: 'Human Physiology & Vitamins',
        paragraphs: [
          'Water-soluble vitamins are B-complex and C; fat-soluble vitamins are A, D, E, and K.',
          'Red blood cells carry oxygen via hemoglobin and have a lifespan of approximately 120 days.',
        ],
        keyTakeaway: 'Deficiency of Vitamin C causes Scurvy; Vitamin D causes Rickets.',
      },
    ],
  },
  {
    title: 'Banking Awareness & IBPS Reasoning',
    author: 'S.K. Nair',
    categorySlug: 'banking',
    classLevel: 'Competitive',
    subject: 'Banking & Reasoning',
    description: 'RBI monetary policy, banking terms, seating arrangement puzzles, and syllogism for IBPS & SBI exams.',
    allowDownload: true,
    isTrending: false,
    isRecommended: false,
    views: 690,
    downloads: 215,
    colors: ['#4338CA', '#312E81'],
    tags: ['banking', 'ibps', 'sbi', 'reasoning'],
    chapters: [
      {
        heading: 'Monetary Policy & RBI Tools',
        paragraphs: [
          'Repo Rate is the rate at which RBI lends short-term funds to commercial banks against government securities.',
          'CRR (Cash Reserve Ratio) is the fraction of deposits banks must keep as cash with RBI; SLR is kept in liquid assets.',
        ],
        keyTakeaway: 'Increasing Repo Rate helps control inflation by reducing market liquidity.',
      },
      {
        heading: 'Syllogism & Seating Arrangements',
        paragraphs: [
          'Always draw minimal Venn diagrams for syllogism statements and verify conclusions against all possible cases.',
          'For circular seating puzzles, fix one definite person first and build left/right neighbors systematically.',
        ],
        keyTakeaway: 'Never assume information outside the given statements in logical reasoning.',
      },
    ],
  },
  {
    title: 'General Knowledge & Static GK Yearbook',
    author: 'StudyBook Editorial',
    categorySlug: 'general-knowledge',
    classLevel: 'Competitive',
    subject: 'General Knowledge',
    description: 'Indian History, Geography, National Parks, International Organizations, and Science awards.',
    allowDownload: true,
    isTrending: true,
    isRecommended: true,
    views: 1540,
    downloads: 610,
    colors: ['#8B5CF6', '#6D28D9'],
    tags: ['gk', 'general knowledge', 'static gk', 'geography'],
    chapters: [
      {
        heading: 'Indian Geography & River Systems',
        paragraphs: [
          'Major Himalayan rivers include the Indus, Ganga, and Brahmaputra, which are perennial in nature.',
          'Peninsular rivers like Godavari, Krishna, and Kaveri flow eastward into the Bay of Bengal, while Narmada and Tapi flow westward.',
        ],
        keyTakeaway: 'Godavari is the longest peninsular river, often called Dakshin Ganga.',
      },
      {
        heading: 'International Organizations & HQ',
        paragraphs: [
          'United Nations Headquarters is in New York; UNESCO in Paris; WHO & WTO in Geneva; IMF & World Bank in Washington, D.C.',
          'ISRO is headquartered in Bengaluru and was founded in 1969.',
        ],
        keyTakeaway: 'Geneva hosts the highest concentration of international humanitarian agencies.',
      },
    ],
  },
  {
    title: 'State Board Social Studies Class 8',
    author: 'State Curriculum Board',
    categorySlug: 'state-board-books',
    classLevel: 'Class 8',
    subject: 'Social Studies',
    description: 'Modern Indian history, resources, agriculture, and local self-government for Class 8 students.',
    allowDownload: true,
    isTrending: false,
    isRecommended: false,
    views: 510,
    downloads: 180,
    colors: ['#0EA5E9', '#2563EB'],
    tags: ['state board', 'social studies', 'class 8', 'history'],
    chapters: [
      {
        heading: 'Resources and Sustainable Development',
        paragraphs: [
          'Natural resources are classified into renewable (solar, wind, water) and non-renewable (coal, petroleum) resources.',
          'Sustainable development balances present needs without compromising the ability of future generations.',
        ],
        keyTakeaway: 'Reduce, Reuse, and Recycle form the foundation of resource conservation.',
      },
    ],
  },
  {
    title: 'Foundational English Grammar Class 6',
    author: 'Prof. Meera Iyer',
    categorySlug: 'class-1-to-12',
    classLevel: 'Class 6',
    subject: 'English',
    description: 'Parts of speech, tenses, active-passive voice, and comprehension skills for middle school.',
    allowDownload: true,
    isTrending: false,
    isRecommended: true,
    views: 620,
    downloads: 245,
    colors: ['#7C3AED', '#2563EB'],
    tags: ['class 6', 'english', 'grammar', 'school'],
    chapters: [
      {
        heading: 'Parts of Speech & Sentence Structure',
        paragraphs: [
          'Every complete English sentence contains a subject and a predicate. Nouns, pronouns, verbs, adjectives, and adverbs work together to convey precise meaning.',
          'Consistent tense usage keeps narratives clear and grammatically accurate.',
        ],
        keyTakeaway: 'Subject-verb agreement requires singular subjects to take singular verbs.',
      },
    ],
  },
];

async function ensureSeeded() {
  const categoryCount = await Category.countDocuments();
  if (categoryCount > 0) {
    return;
  }

  console.log('Seeding StudyBook database with categories, accounts, and sample PDFs...');

  const createdCategories = await Category.insertMany(CATEGORIES);
  const catBySlug = new Map(createdCategories.map((c) => [c.slug, c]));

  let adminUser = await User.findOne({ email: 'admin@studybook.edu' });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'StudyBook Admin',
      email: 'admin@studybook.edu',
      password: 'Admin@123',
      role: 'admin',
      targetClass: 'All Classes',
      targetExam: 'Platform Administration',
    });
  }

  let studentUser = await User.findOne({ email: 'student@studybook.edu' });
  if (!studentUser) {
    studentUser = await User.create({
      name: 'Aarav Sharma',
      email: 'student@studybook.edu',
      password: 'Student@123',
      role: 'student',
      targetClass: 'Class 12',
      targetExam: 'CBSE & SSC CGL',
    });
  }

  const createdBooks = [];
  for (let i = 0; i < SAMPLE_BOOKS.length; i++) {
    const item = SAMPLE_BOOKS[i];
    const cat = catBySlug.get(item.categorySlug);
    if (!cat) continue;

    const slugBase = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const pdfInfo = await generateSamplePdf({
      filename: `${slugBase}.pdf`,
      title: item.title,
      author: item.author,
      subject: item.subject,
      classLevel: item.classLevel,
      chapters: item.chapters,
    });

    const coverUrl = generateCoverSvg({
      filename: `${slugBase}.svg`,
      title: item.title,
      subject: item.subject,
      classLevel: item.classLevel,
      color1: item.colors[0],
      color2: item.colors[1],
    });

    const book = await Book.create({
      title: item.title,
      author: item.author,
      description: item.description,
      category: cat._id,
      classLevel: item.classLevel,
      subject: item.subject,
      coverUrl,
      pdfUrl: pdfInfo.url,
      pageCount: pdfInfo.pageCount,
      allowDownload: item.allowDownload,
      isTrending: item.isTrending,
      isRecommended: item.isRecommended,
      views: item.views,
      downloads: item.downloads,
      tags: item.tags,
      createdBy: adminUser._id,
    });
    createdBooks.push(book);
  }

  // Give demo student a couple of saved & library books
  if (createdBooks.length >= 3) {
    studentUser.savedBooks = [createdBooks[0]._id, createdBooks[3]._id];
    studentUser.libraryBooks = [createdBooks[0]._id, createdBooks[1]._id, createdBooks[3]._id];
    await studentUser.save();
  }

  console.log(`Seeded ${createdCategories.length} categories and ${createdBooks.length} books.`);
}

if (require.main === module) {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB()
    .then(() => ensureSeeded())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { ensureSeeded };
