import { useId, type ReactNode } from 'react';

export function ScreenFrame({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const heading = useId();
  return (
    <main className="pt-screen" aria-labelledby={heading}>
      <header className="pt-stack">
        <h1 id={heading}>{title}</h1>
        {description && <p>{description}</p>}
        {actions && <div className="pt-inline">{actions}</div>}
      </header>
      <div className="pt-stack">{children}</div>
    </main>
  );
}
