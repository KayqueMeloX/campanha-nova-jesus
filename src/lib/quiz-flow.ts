/**
 * Quiz script reconstructed from FLOW.md and the step screenshots.
 *
 * Balance notes (first-option path, entered amount 500):
 * The settled bank figures on the question screens are the source of truth.
 * Q1 credits the typed amount, then 100× that amount (copy: "100x more").
 * Abundance: FLOW.md recorded a +$277,000 toast, but the Q14 screen shows
 * $1,485,500 and the next settled screen (the John message and Q15) shows
 * $3,762,500 with a green +$2,277,000. The modal sentence stays verbatim
 * ("$277,000"); the simulated balance uses the screenshot delta.
 * That path ends at $6,112,500, matching Q21 and the loading screen.
 */

export const TIMING = {
  /** Competitor advances 600ms after the answer click. Nothing longer sits between steps. */
  answerPauseMs: 600,
  numberProcessingMs: 600,
  /** Competitor count-up duration. */
  balanceAnimMs: 1200,
  toastMs: 3200,
  /** Was 28000ms. Shortened so the "Starting transformation" step does not sit idle. */
  loadingMs: 5000,
  loadingToastMs: 1600,
} as const;

export interface Portal {
  readonly id: string;
  readonly label: string;
  readonly image: string;
}

/** Display order. 100x Multiplication stays last and is visible from the first question. */
export const PORTALS: readonly Portal[] = [
  { id: "future", label: "I Choose My Future", image: "/images/choose-future.webp" },
  { id: "faith", label: "Faith Decision", image: "/images/faith-decision.webp" },
  { id: "home", label: "Dream Home", image: "/images/dream-home.webp" },
  { id: "car", label: "Dream Car", image: "/images/dream-car.webp" },
  { id: "family", label: "Happy Family", image: "/images/happy-family.webp" },
  { id: "health", label: "Perfect Health", image: "/images/perfect-health.webp" },
  { id: "abundance", label: "Abundance", image: "/images/abundance.webp" },
  { id: "boost", label: "100x Boost", image: "/images/100x-boost-new.webp" },
  { id: "blocks", label: "Blocks Broken", image: "/images/blocks-broken.webp" },
  { id: "mult", label: "100x Multiplication", image: "/images/100x-multiplication-new.webp" },
];

export const STARTER_UNLOCKED = ["mult"] as const;

export type QuizStep =
  | { kind: "landing" }
  | { kind: "phrase" }
  | { kind: "number"; pill: string; progress: number; question: string }
  | {
      kind: "choice";
      pill: string;
      progress: number;
      question: string;
      options: readonly string[];
      credit: number;
    }
  | {
      kind: "unlock";
      portalId: string;
      title: string;
      body: string;
      button: string;
      image: string;
      credit: number;
      showNewBalance: boolean;
    }
  | { kind: "message"; body: string; button: string; image: string }
  | { kind: "loading" };

export const STEPS: readonly QuizStep[] = [
  { kind: "landing" },
  { kind: "phrase" },
  {
    kind: "number",
    pill: "Financial Awakening",
    progress: 5,
    question:
      "{name}, if you looked at your bank account today, how much would you have available?",
  },
  {
    kind: "unlock",
    portalId: "mult",
    title: "100x Multiplication",
    body: "{name}, today I'm adding 100x more to your account — do you believe?",
    button: "YES! I receive 100x more!",
    image: "/images/100x-multiplication-new.webp",
    credit: 0,
    showNewBalance: true,
  },
  {
    kind: "choice",
    pill: "Financial Awakening",
    progress: 10,
    question: "{name}, do you feel like you're living the life God dreamed for you?",
    options: [
      "Yes, but I know I can live more",
      "No, I feel I'm far from it",
      "Sometimes I wonder about this...",
    ],
    credit: 0,
  },
  {
    kind: "choice",
    pill: "Financial Awakening",
    progress: 14,
    question: "How often do you feel an emptiness in your chest... as if something is missing?",
    options: ["Every day", "A few times a week", "Rarely"],
    credit: 25_000,
  },
  {
    kind: "choice",
    pill: "Financial Awakening",
    progress: 19,
    question: "Do you feel stuck in the same negative cycles for years?",
    options: ["Yes, it feels like a loop", "Sometimes I feel this", "I'm not sure"],
    credit: 25_000,
  },
  {
    kind: "choice",
    pill: "Financial Awakening",
    progress: 24,
    question:
      "If the life you live today was the direct result of your own choices... would you be satisfied?",
    options: ["No, I want to change", "More or less", "Yes, but I want more"],
    credit: 35_000,
  },
  {
    kind: "unlock",
    portalId: "future",
    title: "I Choose My Future",
    body: "The power to change your life is in your hands!",
    button: "Continue Evolution",
    image: "/images/choose-future.webp",
    credit: 50_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Faith & Spiritual Purpose",
    progress: 29,
    question: "How many times have you asked God for a sign to change your life?",
    options: [
      "Many times",
      "A few times",
      "I don't usually ask for signs",
      "This is my first time",
    ],
    credit: 0,
  },
  {
    kind: "choice",
    pill: "Faith & Spiritual Purpose",
    progress: 33,
    question: "{name}, if today were your final faith test… what would you do right now?",
    options: [
      "I would take action like someone who believes in miracles",
      "I'd take a small, scared step... but still take a step",
      "I'd stay frozen... one more time... just like the other times I gave up",
    ],
    credit: 50_000,
  },
  {
    kind: "choice",
    pill: "Faith & Spiritual Purpose",
    progress: 38,
    question: "Do you believe God can transform your life with just one single decision from you?",
    options: ["Yes, absolutely", "I have doubts", "I don't know"],
    credit: 75_000,
  },
  {
    kind: "choice",
    pill: "Faith & Spiritual Purpose",
    progress: 43,
    question:
      "Are you willing to make TODAY your day of faith and responsibility for your new life?",
    options: ["Yes, I'm ready", "I need a clearer sign", "No"],
    credit: 75_000,
  },
  {
    kind: "unlock",
    portalId: "faith",
    title: "Faith Decision",
    body: "🙏 Your Faith Will Move Mountains",
    button: "Continue Evolution",
    image: "/images/faith-decision.webp",
    credit: 100_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Future Visualization",
    progress: 48,
    question: "If God gave you the chance to win your dream home… what would it look like?",
    options: [
      "Large, with several rooms",
      "A modern apartment",
      "A simple house, but full of peace",
      "I don't think much about it",
    ],
    credit: 0,
  },
  {
    kind: "unlock",
    portalId: "home",
    title: "Dream Home",
    body: "🏠 Your Dream Home Is on Its Way",
    button: "Continue Evolution",
    image: "/images/dream-home.webp",
    credit: 250_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Future Visualization",
    progress: 52,
    question: "What car do you imagine parked in front of your ideal home?",
    options: [
      "A luxury SUV",
      "A comfortable sedan",
      "A simple but reliable car",
      "I don't care about cars",
    ],
    credit: 0,
  },
  {
    kind: "unlock",
    portalId: "car",
    title: "Dream Car",
    body: "🚗 Your Dream Car Is Reserved",
    button: "Continue Evolution",
    image: "/images/dream-car.webp",
    credit: 250_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Future Visualization",
    progress: 57,
    question: "What is your family life like today?",
    options: [
      "I feel there's a lack of unity",
      "I miss someone special",
      "I have a good family, but we can be happier",
      "I don't think much about it",
    ],
    credit: 0,
  },
  {
    kind: "unlock",
    portalId: "family",
    title: "Happy Family",
    body: "👨‍👩‍👧‍👦 The Happy Family You Deserve",
    button: "Continue Evolution",
    image: "/images/happy-family.webp",
    credit: 250_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Future Visualization",
    progress: 62,
    question: "If you could wake up tomorrow with perfect health… what would be different?",
    options: [
      "More energy to chase my dreams",
      "Being able to play sports without pain",
      "Feeling good about my body",
      "My health is good, but I want more vitality",
    ],
    credit: 0,
  },
  {
    kind: "unlock",
    portalId: "health",
    title: "Perfect Health",
    body: "❤️ Your Perfect Health Is Activated",
    button: "Continue Evolution",
    image: "/images/perfect-health.webp",
    credit: 250_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Future Visualization",
    progress: 67,
    question: "If you received a large sum of money today… what would you do first?",
    options: [
      "Pay off my debts",
      "Buy a house",
      "Fulfill my family's dream",
      "Invest in my future",
    ],
    credit: 0,
  },
  {
    kind: "unlock",
    portalId: "abundance",
    title: "Abundance",
    body: "💸 Imagine… $277,000 being deposited into your account right now!",
    button: "YES! I believe, I receive!",
    image: "/images/abundance.webp",
    credit: 2_277_000,
    showNewBalance: false,
  },
  {
    kind: "message",
    body: "Your manifestation potential depends on your choice, think big to manifest big things, you are the size of your courage.",
    button: "Continue Journey",
    image: "/images/abundance.webp",
  },
  {
    kind: "choice",
    pill: "Future Visualization",
    progress: 71,
    question:
      "Imagine that 30 days from now, your life is 100% transformed. Which of these images represents your future?",
    options: [
      "Luxury home and financial freedom",
      "Perfect health and vitality",
      "Happy family and love",
      "Travel and new experiences",
    ],
    credit: 500_000,
  },
  {
    kind: "unlock",
    portalId: "boost",
    title: "100x Boost",
    body: "⚡ Your Manifestation Power Just Multiplied by 100x",
    button: "Continue Evolution",
    image: "/images/100x-boost-new.webp",
    credit: 0,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Breaking Blocks",
    progress: 76,
    question: "Do you feel there's something spiritual or emotional blocking you?",
    options: ["Yes, a weight I can't explain", "Sometimes I feel this", "No"],
    credit: 0,
  },
  {
    kind: "choice",
    pill: "Breaking Blocks",
    progress: 81,
    question: "Which of these statements best describes you?",
    options: [
      "I feel cursed, nothing ever works out for me",
      "My life has never been easy",
      "I don't feel worthy",
      "I lack energy and motivation",
    ],
    credit: 150_000,
  },
  {
    kind: "unlock",
    portalId: "blocks",
    title: "Blocks Broken",
    body: "🔓 All Mental Blocks Have Been Removed",
    button: "Continue Evolution",
    image: "/images/blocks-broken.webp",
    credit: 300_000,
    showNewBalance: false,
  },
  {
    kind: "choice",
    pill: "Final Choice",
    progress: 86,
    question:
      "Do you accept to be part of a group of people who decided to create their dream life through the power of faith?",
    options: ["Yes, I accept", "I'm not sure", "I need to think about it"],
    credit: 0,
  },
  {
    kind: "choice",
    pill: "Final Choice",
    progress: 90,
    question: "If you could change just one thing right now... what would it be?",
    options: ["My financial situation", "My relationships", "My health", "My purpose in life"],
    credit: 400_000,
  },
  {
    kind: "choice",
    pill: "Final Choice",
    progress: 95,
    question: "If God gave you the chance to start over today… would you accept?",
    options: ["Yes, without hesitation", "Yes, but with some fear", "I'm not ready"],
    credit: 1_000_000,
  },
  {
    kind: "choice",
    pill: "Final Choice",
    progress: 100,
    question: 'To finish… complete this sentence: "From today onwards..."',
    options: [
      "I choose to live in abundance",
      "I accept the destiny God has reserved for me",
      "I free myself from everything that was blocking me",
    ],
    credit: 0,
  },
  { kind: "loading" },
];

export const LOADING_TOASTS = [
  "🏠 Manifesting your dream home in the spiritual realm...",
  "🚗 Reserving your dream car in the spiritual realm...",
  "❤️ Activating perfect health protocols...",
  "🔓 Breaking spiritual and emotional blocks...",
  "🌟 Preparing your 100x manifestation boost...",
  "👨‍👩‍👧‍👦 Aligning the vision of your happy family...",
] as const;

export function fillName(template: string, name: string): string {
  return template.replaceAll("{name}", name);
}

export function formatMoney(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function progressCaption(progress: number): string {
  if (progress < 29) return "Your energy is aligning with the divine...";
  if (progress < 43) return "The stars are conspiring in your favor...";
  if (progress < 57) return "Your frequency is rising...";
  if (progress < 71) return "The divine is preparing your transformation...";
  if (progress < 90) return "You're tuning into your divine mission...";
  return "Your soul is awakening to purpose...";
}

/** Simulated balance after the scripted path. Q1 adds `entered` plus 100× `entered`. */
export function balanceAfterPath(entered: number): number {
  let total = 0;
  for (const step of STEPS) {
    if (step.kind === "number") total += entered + entered * 100;
    else if (step.kind === "choice" || step.kind === "unlock") total += step.credit;
  }
  return total;
}

export function questionProgress(index: number): number {
  for (let i = index; i >= 0; i -= 1) {
    const step = STEPS[i];
    if (step && (step.kind === "number" || step.kind === "choice")) return step.progress;
  }
  return 5;
}

const OFFER_IMAGE_URLS = [
  "/images/seed-27-new.webp",
  "/images/seed-47-new.webp",
  "/images/seed-77-new.webp",
  "/images/seed-100-new.webp",
  ...PORTALS.map((portal) => portal.image),
];

/** Warm the offer page images and the VTurb script while the loading step runs. */
export function preloadOfferPage(): void {
  for (const src of OFFER_IMAGE_URLS) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
  }
  const existing = document.querySelector('link[data-preload="vturb-player"]');
  if (!existing) {
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.as = "script";
    link.href =
      "https://scripts.converteai.net/b9caa012-7f84-46a7-9dd1-e301e6f20818/ab-test/6aef8b14a315ca797236aba7/player.js";
    link.dataset["preload"] = "vturb-player";
    document.head.appendChild(link);
  }
}
