import Course from "../models/course.model.js";
import Mock from "../models/mock.model.js";
import Activity from "../models/activity.model.js";

const INITIAL_COURSES = [
  {
    id: "crs-quant-01",
    title: "CAT 2026 Quantitative Aptitude Masterclass",
    category: "Quantitative",
    price: 8500,
    priceLabel: "₹8,500",
    originalPrice: "₹15,000",
    instructor: "Dr. Rajesh Sharma",
    instructorTitle: "IIM Ahmedabad Alumnus (100%ile Quant)",
    duration: "12 Weeks",
    modulesCount: "36 Lectures",
    tag: "POPULAR",
    enrolledCount: 1420,
    rating: "4.9",
    description: "Master Arithmetic, Algebra, Geometry, and Number System with shortcut techniques and 500+ solved CAT PYQs.",
    bullets: [
      "36 Live & Recorded Conceptual Masterclasses",
      "500+ Advanced Level Practice Sets with Solutions",
      "Dedicated Doubt Clearing Sessions & Topic Tests"
    ],
    curriculum: [
      {
        title: "Module 1: Number Systems & Remainders",
        lectures: [
          { title: "Properties of Prime Numbers & Divisibility Rules", duration: "45:00", type: "video" },
          { title: "Euler Totient & Remainder Theorems", duration: "50:00", type: "video" }
        ]
      },
      {
        title: "Module 2: Algebra & Functions",
        lectures: [
          { title: "Quadratic Equations & Maxima/Minima", duration: "60:00", type: "video" },
          { title: "Logarithms & Sequences", duration: "55:00", type: "video" }
        ]
      }
    ]
  },
  {
    id: "crs-varc-01",
    title: "VARC Mastery: Reading Comprehension & Verbal Logic",
    category: "Verbal Ability",
    price: 6500,
    priceLabel: "₹6,500",
    originalPrice: "₹12,000",
    instructor: "Ananya Mukherjee",
    instructorTitle: "Ex-CAT VARC 99.98%ile Mentor",
    duration: "10 Weeks",
    modulesCount: "28 Lectures",
    tag: "FEATURED",
    enrolledCount: 980,
    rating: "4.8",
    description: "Deconstruct complex philosophy, economics, and science RCs with tone analysis and elimination strategies.",
    bullets: [
      "28 Intensive Passage Deconstruction Sessions",
      "Daily RC Workout Exercises with Detailed Explanations",
      "Para-jumbles and Summary Elimination Techniques"
    ],
    curriculum: [
      {
        title: "Module 1: Critical Reading & Central Idea",
        lectures: [
          { title: "Tone Identification & Author Intent", duration: "40:00", type: "video" }
        ]
      }
    ]
  },
  {
    id: "crs-lrdi-01",
    title: "LR DI Sprint: Logical Sets & Caselets",
    category: "Logical Reasoning",
    price: 7200,
    priceLabel: "₹7,200",
    originalPrice: "₹14,000",
    instructor: "Vikramaditya Verma",
    instructorTitle: "IIM Bangalore Alumnus",
    duration: "8 Weeks",
    modulesCount: "24 Lectures",
    tag: "BESTSELLER",
    enrolledCount: 1150,
    rating: "4.9",
    description: "Crack tough arrangement puzzles, grid logic, Venn diagrams, and modern multi-chart data interpretation sets.",
    bullets: [
      "24 High-Intensity LR DI Caselet Breakdown Seminars",
      "200+ CAT/XAT Level Advanced Practice Sets"
    ],
    curriculum: [
      {
        title: "Module 1: Arrangements & Matrix Puzzles",
        lectures: [
          { title: "Circular & Linear Seating Configurations", duration: "50:00", type: "video" }
        ]
      }
    ]
  }
];

const INITIAL_MOCKS = [
  {
    id: "cat-mock-01",
    title: "CAT 2026 National Diagnostic Mock 01",
    tag: "CAT 2026 FULL MOCK",
    questionsCount: 15,
    durationMinutes: 120,
    passPercent: 85,
    difficulty: "ELITE",
    passageTitle: "Reading Comprehension: Economic History & Markets",
    passageText: "The industrial transition of western economies in the 19th century was accompanied by a fundamental shift in capital distribution. As production scaled, institutional finance superseded individual patronage.",
    sections: [
      {
        id: "sec-varc",
        title: "Verbal Ability",
        timeLimitMinutes: 40,
        positiveMarks: 3,
        negativeMarks: 1,
        questions: [
          {
            id: "varc-q1",
            number: 1,
            section: "Verbal Ability",
            prompt: "According to the passage, what primarily drove the institutional finance shift?",
            options: [
              { key: "A", text: "Individual patronage scaling up" },
              { key: "B", text: "Production scaling requiring institutional capital" },
              { key: "C", text: "Government market regulations" },
              { key: "D", text: "Decline in industrial labor" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "The passage explicitly states that as production scaled, institutional finance superseded individual patronage."
          },
          {
            id: "varc-q2",
            number: 2,
            section: "Verbal Ability",
            prompt: "Which of the following best summarizes the main idea of the passage?",
            options: [
              { key: "A", text: "Industrialization reduced overall wealth creation." },
              { key: "B", text: "Capital distribution underwent systemic transformation alongside industrial scaling." },
              { key: "C", text: "Patronage remains the dominant form of finance." },
              { key: "D", text: "19th century economies failed to adapt to institutional banking." }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "Option B accurately captures the central thesis regarding industrial transition and capital distribution."
          },
          {
            id: "varc-q3",
            number: 3,
            section: "Verbal Ability",
            prompt: "Identify the word most opposite in meaning to 'Superseded' as used in context:",
            options: [
              { key: "A", text: "Replaced" },
              { key: "B", text: "Retained / Preserved" },
              { key: "C", text: "Displaced" },
              { key: "D", text: "Overridden" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "Superseded means replaced or overridden. Therefore, Retained/Preserved is the direct opposite."
          },
          {
            id: "varc-q4",
            number: 4,
            section: "Verbal Ability",
            prompt: "Complete the sentence logically: The author implies that modern financial institutions...",
            options: [
              { key: "A", text: "are an evolutionary outcome of scaled industrial growth." },
              { key: "B", text: "were created solely by government decree." },
              { key: "C", text: "hinder economic progress." },
              { key: "D", text: "rely exclusively on private individual donations." }
            ],
            correctKey: "A",
            marks: "+3 / -1",
            explanation: "Option A logically completes the author's argument on industrial transition."
          },
          {
            id: "varc-q5",
            number: 5,
            section: "Verbal Ability",
            prompt: "Which tone best describes the author's analysis in the passage?",
            options: [
              { key: "A", text: "Highly emotional and subjective" },
              { key: "B", text: "Analytical and objective economic exposition" },
              { key: "C", text: "Sarcastic and critical" },
              { key: "D", text: "Speculative and uncertain" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "The text maintains a formal, objective, analytical tone."
          }
        ]
      },
      {
        id: "sec-lrdi",
        title: "LR DI",
        timeLimitMinutes: 40,
        positiveMarks: 3,
        negativeMarks: 1,
        questions: [
          {
            id: "lrdi-q1",
            number: 1,
            section: "LR DI",
            prompt: "Four candidates A, B, C, D score 40, 50, 60, 70 in DILR. If C is ranked higher than A and B is not lowest, who scored 70?",
            options: [
              { key: "A", text: "Candidate A" },
              { key: "B", text: "Candidate B" },
              { key: "C", text: "Candidate C" },
              { key: "D", text: "Candidate D" }
            ],
            correctKey: "D",
            marks: "+3 / -1",
            explanation: "Based on the numerical scores given, Candidate D scored 70 points."
          },
          {
            id: "lrdi-q2",
            number: 2,
            section: "LR DI",
            prompt: "In a pie chart, Section VARC represents 30%, LRDI 30%, and QA 40%. What is the central angle for QA?",
            options: [
              { key: "A", text: "108 degrees" },
              { key: "B", text: "144 degrees" },
              { key: "C", text: "120 degrees" },
              { key: "D", text: "150 degrees" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "Central angle = 40% of 360 = 0.4 * 360 = 144 degrees."
          },
          {
            id: "lrdi-q3",
            number: 3,
            section: "LR DI",
            prompt: "Five executives sit in a row facing North. P is adjacent to Q, R is at the extreme right. If S is left of P, who is in middle?",
            options: [
              { key: "A", text: "P" },
              { key: "B", text: "Q" },
              { key: "C", text: "R" },
              { key: "D", text: "S" }
            ],
            correctKey: "A",
            marks: "+3 / -1",
            explanation: "Arrangement S - P - Q - T - R places P in the central position."
          },
          {
            id: "lrdi-q4",
            number: 4,
            section: "LR DI",
            prompt: "If CODING is written as EQFKPI in a cipher code, how is CAT written?",
            options: [
              { key: "A", text: "ECV" },
              { key: "B", text: "DBU" },
              { key: "C", text: "ECV" },
              { key: "D", text: "FDW" }
            ],
            correctKey: "A",
            marks: "+3 / -1",
            explanation: "Each letter is shifted by +2 positions: C->E, A->C, T->V (ECV)."
          },
          {
            id: "lrdi-q5",
            number: 5,
            section: "LR DI",
            prompt: "A table shows revenue: Q1=100L, Q2=150L, Q3=200L, Q4=250L. What is the percentage increase from Q1 to Q4?",
            options: [
              { key: "A", text: "100%" },
              { key: "B", text: "150%" },
              { key: "C", text: "200%" },
              { key: "D", text: "250%" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "Increase = 250 - 100 = 150. Percentage increase = (150/100)*100 = 150%."
          }
        ]
      },
      {
        id: "sec-qa",
        title: "Quant",
        timeLimitMinutes: 40,
        positiveMarks: 3,
        negativeMarks: 1,
        questions: [
          {
            id: "qa-q1",
            number: 1,
            section: "Quant",
            prompt: "Find the remainder when 3^100 is divided by 7.",
            options: [
              { key: "A", text: "1" },
              { key: "B", text: "2" },
              { key: "C", text: "4" },
              { key: "D", text: "3" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "3^6 = 729 = 1 (mod 7). 100 = 6*16 + 4. 3^4 = 81 = 4 (mod 7). 3^100 = 3^4 = 4 (mod 7)."
          },
          {
            id: "qa-q2",
            number: 2,
            section: "Quant",
            prompt: "If a sum doubles in 5 years under simple interest, what is the annual interest rate?",
            options: [
              { key: "A", text: "10%" },
              { key: "B", text: "15%" },
              { key: "C", text: "20%" },
              { key: "D", text: "25%" }
            ],
            correctKey: "C",
            marks: "+3 / -1",
            explanation: "SI = P. P * R * 5 / 100 = P => R = 100/5 = 20% per annum."
          },
          {
            id: "qa-q3",
            number: 3,
            section: "Quant",
            prompt: "The roots of equation x^2 - 7x + 12 = 0 are:",
            options: [
              { key: "A", text: "3 and 4" },
              { key: "B", text: "2 and 5" },
              { key: "C", text: "-3 and -4" },
              { key: "D", text: "1 and 12" }
            ],
            correctKey: "A",
            marks: "+3 / -1",
            explanation: "(x - 3)(x - 4) = 0 => x = 3 or x = 4."
          },
          {
            id: "qa-q4",
            number: 4,
            section: "Quant",
            prompt: "Two trains of length 100m and 150m move towards each other at 54 km/h and 36 km/h. Time taken to cross is:",
            options: [
              { key: "A", text: "10 seconds" },
              { key: "B", text: "12 seconds" },
              { key: "C", text: "15 seconds" },
              { key: "D", text: "20 seconds" }
            ],
            correctKey: "A",
            marks: "+3 / -1",
            explanation: "Relative speed = 54 + 36 = 90 km/h = 25 m/s. Total distance = 100 + 150 = 250m. Time = 250 / 25 = 10 sec."
          },
          {
            id: "qa-q5",
            number: 5,
            section: "Quant",
            prompt: "In a right triangle with legs 6 cm and 8 cm, the hypotenuse length is:",
            options: [
              { key: "A", text: "9 cm" },
              { key: "B", text: "10 cm" },
              { key: "C", text: "12 cm" },
              { key: "D", text: "14 cm" }
            ],
            correctKey: "B",
            marks: "+3 / -1",
            explanation: "By Pythagorean theorem: c = sqrt(6^2 + 8^2) = sqrt(36 + 64) = sqrt(100) = 10 cm."
          }
        ]
      }
    ]
  }
];

export async function seedDatabase() {
  try {
    const courseCount = await Course.countDocuments();
    if (courseCount === 0) {
      console.log("Seeding initial courses into MongoDB...");
      await Course.insertMany(INITIAL_COURSES);
      console.log(`Seeded ${INITIAL_COURSES.length} courses.`);
    }

    const mockCount = await Mock.countDocuments();
    if (mockCount === 0) {
      console.log("Seeding initial mock tests into MongoDB...");
      await Mock.insertMany(INITIAL_MOCKS);
      console.log(`Seeded ${INITIAL_MOCKS.length} mocks.`);
    }

    const activityCount = await Activity.countDocuments();
    if (activityCount === 0) {
      await Activity.create({
        user: "System",
        action: "Platform database initialized with CAT Seed Assessment Mock 01.",
        status: "Approved",
        time: "Just Now",
      });
    }
  } catch (err) {
    console.error("Error during database seed:", err.message);
  }
}
