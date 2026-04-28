export function Footer() {
  return (
    <footer className="border-t border-paper-200">
      <div className="mx-auto max-w-6xl px-6 py-14 md:px-10">
        <div className="grid gap-10 md:grid-cols-[1fr_auto_auto_auto] md:items-start md:gap-16">
          <div>
            <p
              className="mb-3 font-display text-lg font-medium tracking-tight text-ink-900"
              style={{ fontVariationSettings: '"opsz" 36, "SOFT" 50' }}
            >
              buildinsyd.com
            </p>
            <p className="max-w-md text-sm leading-relaxed text-ink-700">
              A founder-maintained guide to Sydney's startup ecosystem. Free
              forever. Edits via pull request — anonymous or signed.
            </p>
          </div>
          <FooterCol title="The series">
            <FooterLink href="https://buildinsyd.com">buildinsyd</FooterLink>
            <FooterLink href="https://buildinmelb.com">buildinmelb</FooterLink>
            <FooterLink href="https://buildinbris.com">buildinbris</FooterLink>
            <FooterLink href="https://buildinaus.com">buildinaus</FooterLink>
          </FooterCol>
          <FooterCol title="Contribute">
            <span className="text-sm text-ink-700">
              Hit <strong>edit</strong> on any section
            </span>
            <FooterLink href="mailto:me@lukehoward.com.au">Sponsor</FooterLink>
          </FooterCol>
          <FooterCol title="Made by">
            <FooterLink href="https://x.com/codyad_am">Cody Adam</FooterLink>
            <FooterLink href="https://www.linkedin.com/in/lukehowarduts/">
              Luke Howard
            </FooterLink>
          </FooterCol>
        </div>
        <p className="mt-12 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-ink-400">
          Made on Gadigal land. Open source.
        </p>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <ul className="space-y-1.5">
        {Array.isArray(children)
          ? children.map((c, i) => <li key={i}>{c}</li>)
          : <li>{children}</li>}
      </ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="text-sm text-ink-800 underline decoration-paper-300 underline-offset-2 transition hover:text-harbour-700 hover:decoration-harbour-400"
    >
      {children}
    </a>
  );
}
