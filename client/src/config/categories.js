/**
 * Display data for question categories. Ids and counts come from the API
 * (server/src/config/categories.js); this file only adds the look and feel.
 */
export const CATEGORY_STYLES = {
  favourites: { emoji: '⭐', label: 'Personal favourites', blurb: 'Colours, seasons, songs', tint: 'from-amber-100 to-orange-100', ring: 'ring-amber-400' },
  friendship: { emoji: '🤝', label: 'Friendship', blurb: 'Hangouts & loyalty', tint: 'from-sky-100 to-indigo-100', ring: 'ring-sky-400' },
  love: { emoji: '💞', label: 'Love & relationships', blurb: 'Dates & sweet gestures', tint: 'from-rose-100 to-pink-100', ring: 'ring-rose-400' },
  funny: { emoji: '😂', label: 'Funny situations', blurb: 'What would I do if…', tint: 'from-yellow-100 to-lime-100', ring: 'ring-yellow-400' },
  'food-travel': { emoji: '🌍', label: 'Food & travel', blurb: 'Cravings & dream trips', tint: 'from-emerald-100 to-teal-100', ring: 'ring-emerald-400' },
  personality: { emoji: '🧠', label: 'Personality', blurb: 'Habits & quirks', tint: 'from-violet-100 to-fuchsia-100', ring: 'ring-violet-400' },
  childhood: { emoji: '🧸', label: 'Childhood & memories', blurb: 'Games & little-me stories', tint: 'from-orange-100 to-rose-100', ring: 'ring-orange-400' },
};

export const DEFAULT_CATEGORIES = Object.entries(CATEGORY_STYLES).map(([id, s]) => ({ id, label: s.label, count: null }));

export const styleFor = (id) => CATEGORY_STYLES[id] ?? { emoji: '❓', label: id, blurb: '', tint: 'from-slate-100 to-slate-200', ring: 'ring-slate-400' };
