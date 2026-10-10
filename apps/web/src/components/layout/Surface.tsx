import { useId, type ReactNode } from 'react';
export function Surface({
  title,
  children,
  role = 'surface',
}: {
  title: string;
  children: ReactNode;
  role?: 'surface' | 'raised';
}) {
  const heading = useId();
  return (
    <section className="pt-surface pt-stack" data-surface={role} aria-labelledby={heading}>
      <h2 id={heading}>{title}</h2>
      {children}
    </section>
  );
}
