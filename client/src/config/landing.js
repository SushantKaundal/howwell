import { BRAND } from './brand.js';

/** Copy for the home page and the SEO landing routes. */
export const LANDING_VARIANTS = {
  default: {
    eyebrow: 'Free · No sign-up · 2 minutes',
    title: BRAND.tagline,
    intro: 'Answer 10 fun questions about yourself, share your link, and see which friend tops the leaderboard.',
    docTitle: null,
  },
  friendship: {
    eyebrow: 'Friendship quiz',
    title: 'The friendship quiz: how well do your friends know you?',
    intro: 'Make a quick quiz about your favourites, habits and funny moments. Send it to your group chat and crown the friend who knows you best.',
    docTitle: 'Friendship quiz',
  },
  bestFriend: {
    eyebrow: 'Best friend quiz',
    title: 'Does your best friend really know you?',
    intro: 'Ten questions, one link, zero excuses. Create your best friend quiz and find out who deserves the title.',
    docTitle: 'Best friend quiz',
  },
  couple: {
    eyebrow: 'Couple quiz',
    title: 'How well does your partner know you?',
    intro: 'From your ideal date to your comfort food — make a playful couple quiz and see how many your partner gets right.',
    docTitle: 'Couple quiz',
  },
};
