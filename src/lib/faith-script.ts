/** Cleans a name taken from the URL so it can be shown inside the personal Script. */
export function scriptName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const first = raw.trim().split(/\s+/)[0] ?? "";
  const clean = first.replace(/[^\p{L}'-]/gu, "").slice(0, 30);
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "";
}

export interface ScriptSection { heading: string; lines: readonly string[] }

/** The personal Script, written around the buyer's first name. Scripture wording follows the King James Version. */
export function faithScript(name: string): ScriptSection[] {
  const n = name || "Beloved";
  return [
    { heading: "Who I am", lines: [
      `I, ${n}, am a child of God, known by name and loved before I was born.`,
      "I am a new creature in Christ. The old has passed away, and I do not answer to my past.",
      "There is no condemnation over my life, for I am in Christ Jesus.",
    ] },
    { heading: "My future", lines: [
      `The Lord knows the thoughts He thinks toward me, ${n}: thoughts of peace, and not of evil.`,
      "My steps are ordered by the Lord. He goes before me, and He will not fail me nor forsake me.",
      "He who began a good work in me will complete it.",
    ] },
    { heading: "My home and my family", lines: [
      "As for me and my house, we will serve the Lord.",
      "My home is a peaceable habitation and a quiet resting place.",
      "My children and my children's children are taught by the Lord, and great is their peace.",
    ] },
    { heading: "My health and my strength", lines: [
      "I wait upon the Lord, and my strength is renewed.",
      "God is the strength of my heart and my portion for ever.",
      "I come to Jesus with every burden, and He gives me rest.",
    ] },
    { heading: "My provision", lines: [
      "The Lord is my Shepherd; I shall not want.",
      "My God supplies all my need according to His riches in glory by Christ Jesus.",
      "I seek first the kingdom of God, and what I need is added to me. I give freely and without fear.",
    ] },
    { heading: "My freedom", lines: [
      "God has not given me the spirit of fear, but of power, and of love, and of a sound mind.",
      "The Son has made me free, and I am free indeed.",
      `Today I, ${n}, arise and shine, for my light has come.`,
    ] },
  ];
}
