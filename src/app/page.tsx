import { loadCityContent } from "@/lib/content";
import {
  GitHubNotConfiguredError,
  getGitHubConfig,
  listContributors,
  type Contributor,
} from "@/lib/github";
import { Hero } from "@/components/Hero";
import { Section } from "@/components/Section";
import { Toc } from "@/components/Toc";
import { Footer } from "@/components/Footer";

export const dynamic = "force-static";

export default async function Page() {
  const { frontmatter, sections, sourcePath } = await loadCityContent();
  const tocItems = sections.map((s) => ({ slug: s.slug, title: s.title }));

  let contributors: Contributor[] = [];
  try {
    const cfg = getGitHubConfig();
    contributors = await listContributors(cfg, sourcePath);
  } catch (err) {
    if (!(err instanceof GitHubNotConfiguredError)) {
      console.warn("Failed to fetch contributors:", err);
    }
    // Fall back to maintainers from frontmatter only.
  }

  return (
    <>
      <Hero frontmatter={frontmatter} contributors={contributors} />
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16 md:px-10 md:pb-32 md:pt-24">
        <div className="grid gap-12 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-16 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <aside className="hidden md:block">
            <div className="sticky top-12">
              <Toc items={tocItems} />
            </div>
          </aside>
          <div className="space-y-16 md:space-y-24">
            {sections.map((section, i) => (
              <Section key={section.slug} section={section} index={i} />
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
