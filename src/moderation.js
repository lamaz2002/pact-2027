// Lightweight, free, rule-based moderation (Arabic + English).
// It catches the obvious stuff. Extend the lists below as you see real traffic.
// Combined with the report button (goal hidden after 2 reports) this is enough for launch.

const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g; // diacritics + tatweel
const INVISIBLE = /[​-‏‪-‮⁠-⁩﻿]/g; // zero-width + bidi marks
const CONTROL = /[\u0000-\u001F\u007F]/g;

export const GOAL_MIN = 2;
export const GOAL_MAX = 60;

/** Normalizes text so spelling tricks don't slip through. */
export function normalize(input) {
  return String(input)
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .toLowerCase()
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

/** Trims and validates the raw goal. Returns the clean string, or null if invalid. */
export function cleanGoal(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(CONTROL, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const len = [...s].length;
  if (len < GOAL_MIN || len > GOAL_MAX) return null;
  if (!/[\p{L}\p{N}]/u.test(s)) return null; // must contain a letter or digit
  if (/(.)\1{9,}/u.test(s)) return null; // "aaaaaaaaaa" spam
  return s;
}

// ---------------------------------------------------------------- word lists

const EN_STEMS = [
  'fuck', 'shit', 'bitch', 'asshole', 'cunt', 'pussy', 'whore', 'slut', 'nigger', 'nigga',
  'faggot', 'retard', 'rape', 'rapist', 'porn', 'bastard', 'wanker', 'dickhead', 'motherfucker',
];
// each letter may repeat ("fuuuck"), and a few common endings are allowed
const EN_RE = new RegExp(
  '^(?:' + EN_STEMS.map((w) => [...w].map((c) => c + '+').join('')).join('|') +
    ')(?:s|es|ed|d|er|ers|ing|in|y|ty|o|head|face|hole)?$',
);
const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

const AR_WORDS = new Set(
  [
    'كس', 'كسمك', 'كسم', 'كسك', 'طيز', 'زب', 'زبر', 'عرص', 'شرموط', 'شرموطة', 'قحبة', 'منيوك',
    'متناك', 'خول', 'سكس', 'عاهرة', 'ينيك', 'انيك', 'نيكني',
  ].map(normalize),
);
const AR_PHRASES = ['ابن الحرام', 'ابن الكلب', 'ابن الزانية', 'يا ابن الكلب'].map(normalize);
const AR_PREFIXES = new Set(['و', 'ف', 'ب', 'ل', 'ك']);

// Heavy self-harm language is not published to strangers. The person gets a gentle message instead.
const SELF_HARM = [
  'kill myself', 'kill me', 'suicid', 'end my life', 'want to die', 'wanna die', 'hurt myself',
  'self harm', 'cut myself',
  'انتحر', 'انتحار', 'اقتل نفسي', 'ابي اموت', 'ابغي اموت', 'ودي اموت', 'اريد ان اموت', 'اريد اموت',
  'انهي حياتي', 'اذي نفسي', 'اجرح نفسي', 'ما ابي اعيش', 'ما ابغي اعيش', 'مابي اعيش',
].map(normalize);

// ---------------------------------------------------------------- checks

function tokens(n) {
  return n.split(/[^\p{L}\p{N}@$!]+/u).filter(Boolean);
}

function hasArabicBadWord(token) {
  if (AR_WORDS.has(token)) return true;
  if (token.length > 2 && AR_PREFIXES.has(token[0]) && AR_WORDS.has(token.slice(1))) return true;
  return false;
}

function hasEnglishBadWord(token) {
  if (!/[a-z]/.test(token.replace(/[0134578@$!]/g, (c) => LEET[c]))) return false;
  const plain = token.replace(/[0134578@$!]/g, (c) => LEET[c]);
  return EN_RE.test(plain);
}

/**
 * Returns null if the goal is fine, otherwise a reason:
 *  'selfharm' | 'links' | 'blocked'
 */
export function checkGoal(goal) {
  const n = normalize(goal);
  const flat = ' ' + n.replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';

  if (SELF_HARM.some((p) => flat.includes(' ' + p))) return 'selfharm';

  const compact = n.replace(/[\s\-_.()+]/g, '');
  if (/\d{7,}/.test(compact)) return 'links'; // phone numbers
  if (
    /https?:|www\.|@[a-z0-9_.]{2,}|\b[a-z0-9-]{2,}\.(?:com|net|org|io|me|app|co|ly|tv|xyz|link|sa|ae|eg)\b|\bt\.me\b|\bwa\.me\b|bit\.ly/.test(n)
  ) {
    return 'links';
  }

  if (AR_PHRASES.some((p) => flat.includes(' ' + p + ' '))) return 'blocked';
  for (const tok of tokens(n)) {
    if (/[؀-ۿ]/.test(tok) ? hasArabicBadWord(tok) : hasEnglishBadWord(tok)) return 'blocked';
  }
  return null;
}
