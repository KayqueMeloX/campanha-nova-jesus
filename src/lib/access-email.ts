import { z } from "zod";
import { isSiteHost } from "@/lib/meta-signals";
import { SITE_URL } from "@/lib/site";

/** Ignore another send of the same access emails to one address inside this window. */
export const ACCESS_EMAIL_DEDUPE_MS = 5 * 60 * 1000;

const SUPPORT_EMAIL = "support.fakko.solutions@gmail.com";

const COUNT_BY_PRICE = { "27": 60, "47": 120, "77": 180, "100": 240 } as const;
const COUNT_BY_OLD = { "20": 60, "40": 120, "80": 240 } as const;
const TITLES: Record<60 | 120 | 180 | 240, string> = {
  60: "The 60 Sacred Prayers of Supreme Abundance & Secrets of the Archangels",
  120: "The 120 Sacred Prayers of Family, Peace & Daily Provision",
  180: "The 180 Sacred Prayers of Healing, Restoration & Divine Protection",
  240: "The Complete 240 Sacred Prayers of the Kingdom",
};
const SEED_BY_COUNT: Record<60 | 120 | 180 | 240, "27" | "47" | "77" | "100"> = {
  60: "27", 120: "47", 180: "77", 240: "100",
};

/** First ten prayers, the preview the thank-you page included. Same text as public/media/prayers-data.js. */
const PREVIEW_PRAYERS: readonly { id: number; title: string; theme: string; body: string }[] = [
  { id: 1, title: "Prayer for the Heavenly Shield of Archangel Michael", theme: "Divine Protection", body: "Glorious Archangel Michael, heavenly protector and commander of light, surround my home, my family, and my finances with your divine shield. Cut away every chain of scarcity, every shadow of fear, and every invisible obstruction. Guide my footsteps in faith, knowing that under the shadow of the Almighty, no evil shall overtake me. In faith, devotion, and gratitude. Amen." },
  { id: 2, title: "Prayer for Breaking Every Spirit of Lack and Scarcity", theme: "Financial Freedom", body: "Heavenly Father, today I renounce all mindset of shortage, fear, and limitation. I break every generational cycle of hardship that has weighed down my lineage. I declare that the infinite fountain of Your divine abundance is open above my life. Debts dissolve, unexpected resources appear, and my hands are blessed to prosper and give generously. Amen." },
  { id: 3, title: "Prayer for the Opening of Heavenly Windows", theme: "Abundance", body: "Sovereign Creator, I dedicate my work, my talents, and my seeds of faith unto Your altar. Open wide the windows of heaven over my journey. Pour out opportunities, wisdom, and miraculous favor that overflow my cups. Protect my labor from every unseen adversary and multiply the fruit of my hands a hundredfold. Amen." },
  { id: 4, title: "Morning Prayer for Divine Favor and Guidance", theme: "Daily Guidance", body: "At the dawn of this day, I place my thoughts and decisions into Your gentle hands, Lord. May your grace precede me into every room I enter. Open doors of blessing before I even knock, and align my path with people of integrity and light. Archangel Michael, defend my peace and illuminate my way throughout this day. Amen." },
  { id: 5, title: "Prayer to Overcome Fear and Uncertainty", theme: "Inner Strength", body: "God of peace and power, remove all trembling from my spirit. The anxiety of what tomorrow brings has no dominion over my heart, for You are my shepherd and I shall not lack. Clothe me with courage, unwavering confidence, and the certainty that all things work together for my greatest good. Amen." },
  { id: 6, title: "Prayer for the Multiplication of Daily Resources", theme: "Multiplication", body: "Lord of miracles, as You blessed and multiplied the humble bread in the desert, bless every dollar that enters my household today. May what seems small in my hands become great under Your divine blessing. Grant me the wisdom to manage, multiply, and be a channel of light to all around me. Amen." },
  { id: 7, title: "Prayer for Harmony and Peace in the Household", theme: "Family Blessing", body: "Prince of Peace, fill the atmosphere of my home with your tranquil presence. Silence all arguments, tensions over money, and misunderstandings. May love, mutual respect, and divine joy reign beneath our roof. Let your angels watch over the sleep and waking of every family member. Amen." },
  { id: 8, title: "Prayer to Unlock Career Breakthroughs and Business Doors", theme: "Career & Purpose", body: "Eternal Father, You who open doors that no one can shut: unlock my career, my projects, and my professional endeavors now. Dissolve bureaucratic roadblocks, envy, and delay. Where there was stagnation, let there be momentum, progress, and lawful abundance. Amen." },
  { id: 9, title: "Prayer for Wisdom in Financial Decisions", theme: "Financial Wisdom", body: "Holy Spirit of Truth, bestow upon me clear discernment and sound judgment. Protect me from deceptive schemes, impulsive spending, and risky illusions. Guide my hands to invest with prudence and clear vision for my family's future. Amen." },
  { id: 10, title: "Prayer to Renounce Defeat and Weariness", theme: "Spiritual Victory", body: "By the supreme authority of divine truth, I command all feelings of exhaustion, futility, and defeat to depart from my consciousness. I am an heir to divine promises. Victory has been decreed in the heavens and is taking physical form in my life today. Amen." },
];

const TIER_KEYS = ["27", "47", "77", "100", "20", "40", "80", "60", "120", "180", "240"] as const;

export const accessEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  name: z.string().trim().max(100).regex(/^[^\r\n<>]*$/).optional().or(z.literal("")),
  tier: z.enum(TIER_KEYS),
}).strict();

export type AccessTier = {
  count: 60 | 120 | 180 | 240;
  seed: "27" | "47" | "77" | "100";
  title: string;
  filename: string;
  pdfUrl: string;
};

export interface AccessEmailMessage {
  sender: { name: string; email: string };
  to: { email: string; name: string }[];
  bcc?: { email: string; name: string }[];
  replyTo?: { email: string; name: string };
  subject: string;
  htmlContent: string;
  attachment?: { url: string; name: string }[];
}

const sentAt = new Map<string, number>();

/** Returns false when this address was already accepted inside the dedupe window. */
export function claimAccessEmailSend(email: string, now = Date.now()): boolean {
  for (const [key, at] of sentAt) {
    if (now - at >= ACCESS_EMAIL_DEDUPE_MS) sentAt.delete(key);
  }
  const at = sentAt.get(email);
  if (at !== undefined && now - at < ACCESS_EMAIL_DEDUPE_MS) return false;
  sentAt.set(email, now);
  return true;
}

export function releaseAccessEmailSend(email: string): void {
  sentAt.delete(email);
}

export function clearAccessEmailSends(): void {
  sentAt.clear();
}

export function tierForAccessEmail(seedOrCount: string): AccessTier | null {
  const priced = COUNT_BY_PRICE[seedOrCount as keyof typeof COUNT_BY_PRICE];
  const old = COUNT_BY_OLD[seedOrCount as keyof typeof COUNT_BY_OLD];
  const direct = seedOrCount === "60" || seedOrCount === "120" || seedOrCount === "180" || seedOrCount === "240"
    ? Number(seedOrCount) as 60 | 120 | 180 | 240
    : undefined;
  const count = priced ?? old ?? direct;
  if (!count) return null;
  const filename = `The-${count}-Sacred-Prayers-Archangel-Michael.pdf`;
  return { count, seed: SEED_BY_COUNT[count], title: TITLES[count], filename, pdfUrl: `/media/ebooks/${filename}` };
}

/** Buyer links stay on this site. A localhost page uses the public origin, the same way the old page did. */
export function publicOriginForAccessEmail(originHeader: string | null): string {
  if (!originHeader) return SITE_URL;
  try {
    const url = new URL(originHeader);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return SITE_URL;
    if (url.protocol === "https:" && isSiteHost(url.hostname)) return url.origin;
  } catch {
    return SITE_URL;
  }
  return SITE_URL;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[char] ?? "";
  });
}

/**
 * The two fixed messages the thank-you page used to post to Brevo:
 * the prayer-guide email, then the app-credentials email.
 */
export function accessEmails(input: { email: string; name?: string; tier: AccessTier; origin: string }): AccessEmailMessage[] {
  const { email, tier, origin } = input;
  const buyerName = input.name?.trim() ? input.name.trim() : undefined;
  const host = new URL(origin).host;
  const onlineLink = `${origin}/ebook?tier=${tier.seed}`;
  const appLink = `${origin}/faith-app?email=${encodeURIComponent(email)}&paid=true&delivery=1`;
  const pdfDownloadLink = `${origin}${tier.pdfUrl}`;
  const portal = `${esc(host)}/faith-app`;
  const safeEmail = esc(email);
  const preview = PREVIEW_PRAYERS.map((item) =>
    '<div style="margin-bottom:18px;padding:14px;background:#fcf9f2;border-left:4px solid #c9a84c;border-radius:4px;">' +
    `<h4 style="margin:0 0 6px 0;color:#8a6a1b;font-size:16px;">${item.id}. ${esc(item.title)}</h4>` +
    `<p style="margin:0 0 8px 0;font-weight:bold;font-size:12px;color:#888;text-transform:uppercase;">Focus: ${esc(item.theme)}</p>` +
    `<p style="margin:0;font-size:14px;color:#222;line-height:1.6;">${esc(item.body)}</p>` +
    "</div>",
  ).join("");

  const guide: AccessEmailMessage = {
    sender: { name: "My Faith Sanctuary - Archangel Michael", email: SUPPORT_EMAIL },
    to: [{ email, name: buyerName ?? "Blessed Friend" }],
    bcc: [
      { email: SUPPORT_EMAIL, name: "Kayque Melo" },
      { email: SUPPORT_EMAIL, name: "Sanctuary Support" },
    ],
    replyTo: { email: SUPPORT_EMAIL, name: "Sanctuary Support" },
    subject: `[Access Granted] ${tier.title} — Archangel Michael`,
    htmlContent:
      '<div style="font-family:Georgia,serif;max-width:620px;margin:0 auto;color:#222;line-height:1.6;background:#ffffff;border:1px solid #e8dec8;border-radius:12px;overflow:hidden;">' +
      '<div style="background:linear-gradient(135deg,#1f1707,#36280c);padding:30px 20px;text-align:center;color:#f7d873;">' +
      `<h1 style="margin:0 0 8px;font-size:24px;color:#f3c34e;">${esc(tier.title)}</h1>` +
      '<p style="margin:0;font-size:14px;color:#e8dec8;">My Faith Sanctuary &middot; Daily Divine Protection &amp; Abundance</p>' +
      "</div>" +
      '<div style="padding:28px 24px;">' +
      '<p style="font-size:16px;color:#222;">Hello, blessed friend!</p>' +
      `<p style="font-size:15px;color:#444;">We are delighted to confirm that your <strong>${esc(tier.title)}</strong> containing all <strong>${tier.count} Sacred Prayers</strong> has been unlocked for you.</p>` +
      '<p style="font-size:15px;color:#444;">Your complete PDF e-book is attached directly to this email and also available for immediate download using the button below:</p>' +
      '<div style="text-align:center;margin:28px 0 16px 0;">' +
      `<a href="${pdfDownloadLink}" download="${esc(tier.filename)}" style="background:#e0a91d;color:#120e04;padding:16px 32px;font-weight:bold;font-size:16px;text-decoration:none;border-radius:10px;display:inline-block;box-shadow:0 4px 15px rgba(224,169,29,0.4);">📥 Download Official PDF E-Book (${tier.count} Prayers)</a>` +
      "</div>" +
      '<div style="text-align:center;margin-bottom:24px;">' +
      `<a href="${onlineLink}" style="color:#8a6a1b;font-size:14px;font-weight:bold;text-decoration:underline;">📖 Or Read Online in Interactive Reader &rarr;</a>` +
      "</div>" +
      "<!-- App Access Credentials Box -->" +
      '<div style="background:#fcf9f2;border:1px solid #d9bd70;border-radius:10px;padding:18px;margin:22px 0;">' +
      '<h4 style="margin:0 0 10px 0;color:#8a6a1b;font-size:15px;text-transform:uppercase;">📱 Your App Access &amp; Audio Sanctuary</h4>' +
      '<p style="margin:0 0 10px 0;font-size:13px;color:#555;">Along with your PDF e-book, your private audio vault and 21-day activation are ready in the Sanctuary App:</p>' +
      '<table style="width:100%;font-size:13px;color:#333;line-height:1.7;">' +
      `<tr><td style="width:110px;color:#888;font-weight:bold;">Portal:</td><td><a href="${appLink}" style="color:#b88812;font-weight:bold;">${portal}</a></td></tr>` +
      '<tr><td style="color:#888;font-weight:bold;">Access:</td><td><span style="background:#e0a91d;color:#120e04;font-size:10px;font-weight:bold;padding:2px 6px;border-radius:4px;">VIP LIFETIME UNLOCKED</span></td></tr>' +
      "</table>" +
      '<div style="text-align:center;margin-top:14px;">' +
      `<a href="${appLink}" style="background:#2b200b;color:#f3c34e;padding:10px 22px;font-weight:bold;font-size:13px;text-decoration:none;border-radius:6px;display:inline-block;">✨ Enter Members App &rarr;</a>` +
      "</div></div>" +
      '<hr style="border:none;border-top:1px solid #eedec4;margin:26px 0;" />' +
      '<h3 style="color:#8a6a1b;margin-bottom:14px;">Preview of your first prayers:</h3>' +
      preview +
      '<div style="text-align:center;margin:24px 0 10px;">' +
      `<a href="${pdfDownloadLink}" style="color:#b88812;font-weight:bold;text-decoration:underline;font-size:15px;">📥 Click here to download your complete ${tier.count}-Prayer PDF &rarr;</a>` +
      "</div></div>" +
      '<div style="background:#f9f6ed;padding:18px 24px;text-align:center;font-size:12px;color:#888;border-top:1px solid #eee;">' +
      '<p style="margin:0 0 4px;"><strong>Time to Blessing</strong> &middot; Support: reply to this email</p>' +
      `<p style="margin:0;">Automated fulfillment message delivered to ${safeEmail} upon payment confirmation.</p>` +
      "</div></div>",
    attachment: [{ url: pdfDownloadLink, name: tier.filename }],
  };

  const app: AccessEmailMessage = {
    sender: { name: "My Faith Sanctuary - Members Area", email: SUPPORT_EMAIL },
    to: [{ email, name: buyerName ?? "Blessed Member" }],
    replyTo: { email: SUPPORT_EMAIL, name: "Sanctuary Support" },
    subject: "[Your App Access] Welcome to My Faith Sanctuary - Login Credentials",
    htmlContent:
      '<div style="font-family:Georgia,serif;max-width:620px;margin:0 auto;color:#222;line-height:1.6;background:#ffffff;border:1px solid #e8dec8;border-radius:12px;overflow:hidden;">' +
      '<div style="background:linear-gradient(135deg,#1f1707,#36280c);padding:32px 20px;text-align:center;color:#f7d873;">' +
      '<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#e8dec8;text-transform:uppercase;font-weight:bold;">Official Member Access</p>' +
      '<h1 style="margin:0 0 8px;font-size:24px;color:#f3c34e;">Welcome to My Faith Sanctuary App</h1>' +
      '<p style="margin:0;font-size:13px;color:#e8dec8;">Private Audio Sanctuary &middot; 21-Day Activation &middot; Archangel Michael</p>' +
      "</div>" +
      '<div style="padding:30px 24px;">' +
      '<p style="font-size:16px;color:#222;">Hello, blessed friend!</p>' +
      '<p style="font-size:15px;color:#444;line-height:1.6;">Your digital sanctuary is now fully activated. Along with your PDF e-book collection, you have received full VIP access to the <strong>My Faith Sanctuary App</strong> on web, tablet, and mobile.</p>' +
      '<div style="background:#fcf9f2;border:1px solid #d9bd70;border-radius:10px;padding:20px;margin:24px 0;">' +
      '<h3 style="margin:0 0 12px 0;color:#8a6a1b;font-size:16px;text-transform:uppercase;letter-spacing:1px;">🔑 Your App Access Credentials</h3>' +
      '<table style="width:100%;font-size:14px;color:#333;line-height:1.8;">' +
      `<tr><td style="width:130px;color:#888;font-weight:bold;">Sanctuary Portal:</td><td><a href="${appLink}" style="color:#b88812;font-weight:bold;">${portal}</a></td></tr>` +
      '<tr><td style="color:#888;font-weight:bold;">Access Level:</td><td><span style="background:#e0a91d;color:#120e04;font-size:11px;font-weight:bold;padding:2px 8px;border-radius:4px;">VIP LIFETIME ACCESS</span></td></tr>' +
      "</table></div>" +
      '<div style="text-align:center;margin:30px 0;">' +
      `<a href="${appLink}" style="background:#e0a91d;color:#120e04;padding:16px 36px;font-weight:bold;font-size:16px;text-decoration:none;border-radius:10px;display:inline-block;box-shadow:0 4px 15px rgba(224,169,29,0.4);">✨ Enter My Sanctuary App &rarr;</a>` +
      '<p style="margin:10px 0 0 0;font-size:12px;color:#888;">Automatic 1-click access with your registered email</p>' +
      "</div>" +
      '<hr style="border:none;border-top:1px solid #eedec4;margin:28px 0;" />' +
      '<h3 style="color:#8a6a1b;margin-bottom:14px;font-size:17px;">What is waiting for you inside the App:</h3>' +
      '<div style="margin-bottom:14px;padding:12px;background:#ffffff;border-left:4px solid #c9a84c;border-radius:4px;">' +
      '<h4 style="margin:0 0 4px 0;color:#222;font-size:15px;">🎧 Archangel Michael Guided Audio Vault</h4>' +
      '<p style="margin:0;font-size:13px;color:#666;">Listen to daily audio meditations and protective declarations anytime you need peace or strength.</p></div>' +
      '<div style="margin-bottom:14px;padding:12px;background:#ffffff;border-left:4px solid #c9a84c;border-radius:4px;">' +
      '<h4 style="margin:0 0 4px 0;color:#222;font-size:15px;">🌟 21-Day Divine Abundance Activation</h4>' +
      '<p style="margin:0;font-size:13px;color:#666;">Step-by-step daily guided journey to align your mind and spirit with divine abundance.</p></div>' +
      '<div style="margin-bottom:14px;padding:12px;background:#ffffff;border-left:4px solid #c9a84c;border-radius:4px;">' +
      '<h4 style="margin:0 0 4px 0;color:#222;font-size:15px;">📖 Digital Prayer Vault & Sacred E-books</h4>' +
      '<p style="margin:0;font-size:13px;color:#666;">Search and read all your unlocked sacred prayers by category (Health, Wealth, Protection, Family).</p></div>' +
      "</div>" +
      '<div style="background:#f9f6ed;padding:20px 24px;text-align:center;font-size:12px;color:#888;border-top:1px solid #eee;">' +
      '<p style="margin:0 0 4px;"><strong>Time to Blessing</strong> &middot; Support: reply to this email</p>' +
      `<p style="margin:0;">Delivered securely to ${safeEmail} upon confirmation.</p>` +
      "</div></div>",
  };

  return [guide, app];
}
