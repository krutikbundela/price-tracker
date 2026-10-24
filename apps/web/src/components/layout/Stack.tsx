import type { ReactNode } from 'react';
export function Stack({
  children,
  direction = 'vertical',
}: {
  children: ReactNode;
  direction?: 'vertical' | 'horizontal';
}) {
  return <div className={direction === 'vertical' ? 'pt-stack' : 'pt-inline'}>{children}</div>;
}
