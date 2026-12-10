import { ReactNode } from 'react';

/** Shared frame for the login and sign-up screens. */
export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <p className="font-display text-3xl font-extrabold tracking-tight">Stubs</p>
        <p className="mt-1 text-ink-soft">Concerts, talks, matches and plays. Book your seat in a few clicks.</p>
        <div className="mt-8 rounded-2xl bg-white p-6 shadow-[0_1px_0_var(--color-line)]">
          <h1 className="font-display text-2xl font-bold">{title}</h1>
          <div className="mt-5">{children}</div>
        </div>
        <p className="mt-4 text-center text-sm text-ink-soft">{footer}</p>
      </div>
    </div>
  );
}
