export function Card({ className = '', children, as: Tag = 'div', ...props }) {
  return (
    <Tag className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/5 sm:p-7 ${className}`} {...props}>
      {children}
    </Tag>
  );
}
