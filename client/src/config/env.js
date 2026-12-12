export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3900/api/v1').replace(/\/+$/, '');
export const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
export const QUESTIONS_PER_QUIZ = 10;
export const LIMITS = { creatorName: 40, nickname: 30, questionText: 140, optionText: 60 };
