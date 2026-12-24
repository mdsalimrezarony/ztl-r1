import type { Lang } from "./types.ts";
/** Bangla for navigation and the main workflow. Anything not listed stays in English. */
const BN: Record<string, string> = {
  Home: "হোম", "Cover desk": "কভার ডেস্ক", "Enter as school or substitute": "স্কুল বা বদলি শিক্ষক হিসেবে ঢুকুন", "Enter as district admin": "জেলা অ্যাডমিন হিসেবে ঢুকুন", "District admin": "জেলা অ্যাডমিন",
  "Activity log": "কার্যক্রম লগ", "Your data": "আপনার তথ্য", Security: "নিরাপত্তা", Architecture: "স্থাপত্য", Presentation: "উপস্থাপনা", "Pitch deck": "পিচ ডেক", Documentation: "নথিপত্র", "Original prompt": "মূল নির্দেশনা",
  Work: "কাজ", Trust: "আস্থা", About: "পরিচিতি", Menu: "মেনু", Close: "বন্ধ করুন", Notifications: "বিজ্ঞপ্তি", "Viewing as": "যে ভূমিকায় দেখছেন", "Mark all as read": "সব পড়া হয়েছে",
  "Request cover": "কভার চান", Requests: "অনুরোধ", "My offers": "আমার প্রস্তাব", Calendar: "ক্যালেন্ডার", Search: "খুঁজুন", Messages: "বার্তা", Alerts: "সতর্কতা", Outlook: "পূর্বাভাস", "What-if": "যদি এমন হয়", Memory: "স্মৃতি", "Classroom preferences": "শ্রেণিকক্ষের পছন্দ", Reports: "প্রতিবেদন",
  "Which class needs cover?": "কোন ক্লাসে কভার দরকার?", "Say it the way you would tell the front office.": "অফিসে যেভাবে বলতেন, সেভাবেই লিখুন।", "Your request": "আপনার অনুরোধ", School: "স্কুল", "Lesson notes from the teacher (optional)": "শিক্ষকের পাঠের নোট (ঐচ্ছিক)",
  "Find cover": "কভার খুঁজুন", "Use the example": "উদাহরণ ব্যবহার করুন", "Start over": "আবার শুরু করুন", "Reading your request": "অনুরোধ পড়া হচ্ছে", "What we understood": "আমরা যা বুঝেছি", "Ranked substitutes": "ক্রমানুসারে বদলি শিক্ষক",
  "Send for approval": "অনুমোদনের জন্য পাঠান", "Save and add details later": "সংরক্ষণ করুন, পরে বিস্তারিত দিন", Subject: "বিষয়", Grade: "শ্রেণি", Date: "তারিখ", "School days": "স্কুল দিবস", Time: "সময়", "Class needs": "ক্লাসের চাহিদা", Teacher: "শিক্ষক", "Update ranking": "তালিকা হালনাগাদ করুন",
  Approve: "অনুমোদন করুন", Reject: "প্রত্যাখ্যান করুন", "Accept job": "কাজ গ্রহণ করুন", Decline: "না বলুন", "Reason or note": "কারণ বা নোট", "Top suggestion": "সেরা প্রস্তাব", Confidence: "নিশ্চয়তা", "Can't be assigned": "নিয়োগ দেওয়া যাবে না", "Finish job": "কাজ শেষ করুন", "Hours worked": "কাজের ঘণ্টা", "Handover for the teacher": "শিক্ষকের জন্য হস্তান্তর নোট",
  Asked: "অনুরোধ", Ranked: "ক্রম", Approved: "অনুমোদিত", Accepted: "গৃহীত", Taught: "সম্পন্ন", "Cancel request": "অনুরোধ বাতিল করুন", "Ready-to-Teach Pass": "পাঠদানের প্রস্তুতি পাস",
  "needs details": "বিস্তারিত দরকার", "no match": "মিল নেই", "waiting for approval": "অনুমোদনের অপেক্ষায়", approved: "অনুমোদিত", confirmed: "নিশ্চিত", completed: "সম্পন্ন", rejected: "প্রত্যাখ্যাত", cancelled: "বাতিল",
};
export const tr = (lang: Lang) => (s: string) => (lang === "bn" ? BN[s] ?? s : s);
