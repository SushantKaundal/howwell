/** Question bank categories. `count` is the expected number of seeded questions. */
export const CATEGORIES = [
  { id: 'favourites', label: 'Personal favourites', count: 100 },
  { id: 'friendship', label: 'Friendship', count: 75 },
  { id: 'love', label: 'Love & relationships', count: 100 },
  { id: 'funny', label: 'Funny situations', count: 75 },
  { id: 'food-travel', label: 'Food & travel', count: 50 },
  { id: 'personality', label: 'Personality', count: 50 },
  { id: 'childhood', label: 'Childhood & memories', count: 50 },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);
