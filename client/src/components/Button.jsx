import { Link } from 'react-router';

const base =
  'inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-base font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 min-h-12';
const variants = {
  primary: 'bg-violet-brand text-white shadow-lg shadow-violet-brand/25 hover:bg-violet-deep',
  rose: 'bg-rose-brand text-white shadow-lg shadow-rose-brand/25 hover:brightness-110',
  secondary: 'bg-white text-ink ring-1 ring-ink/10 hover:ring-violet-brand/40 hover:bg-violet-soft/40',
  ghost: 'text-violet-deep hover:bg-violet-soft/60',
  whatsapp: 'bg-[#1f8f4e] text-white hover:bg-[#187a41]',
  danger: 'bg-white text-rose-brand ring-1 ring-rose-brand/40 hover:bg-rose-soft',
};

export function Button({ variant = 'primary', className = '', to, href, block, ...props }) {
  const cls = `${base} ${variants[variant]} ${block ? 'w-full' : ''} ${className}`;
  if (to) return <Link to={to} className={cls} {...props} />;
  if (href) return <a href={href} className={cls} {...props} />;
  return <button type="button" className={cls} {...props} />;
}
