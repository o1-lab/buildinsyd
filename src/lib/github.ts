import { Octokit } from "@octokit/rest";

export type GitHubConfig = {
  owner: string;
  repo: string;
  baseBranch: string;
  octokit: Octokit;
};

export class GitHubNotConfiguredError extends Error {
  constructor() {
    super(
      "GitHub is not configured. Set GITHUB_OWNER, GITHUB_REPO, and GITHUB_TOKEN environment variables.",
    );
    this.name = "GitHubNotConfiguredError";
  }
}

export function getGitHubConfig(): GitHubConfig {
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;
  const token = process.env.GITHUB_TOKEN;
  const baseBranch = process.env.GITHUB_BASE_BRANCH || "main";
  if (!owner || !repo || !token) throw new GitHubNotConfiguredError();
  return { owner, repo, baseBranch, octokit: new Octokit({ auth: token }) };
}

/**
 * Read a file from the configured repo at the head of `baseBranch`. Returns
 * the decoded content and the blob sha (needed for updates).
 */
export async function readFileFromRepo(
  cfg: GitHubConfig,
  filePath: string,
): Promise<{ content: string; sha: string }> {
  const res = await cfg.octokit.repos.getContent({
    owner: cfg.owner,
    repo: cfg.repo,
    path: filePath,
    ref: cfg.baseBranch,
  });
  const data = res.data;
  if (Array.isArray(data) || data.type !== "file" || !("content" in data)) {
    throw new Error(`Path ${filePath} is not a file in the repo`);
  }
  const content = Buffer.from(data.content, "base64").toString("utf8");
  return { content, sha: data.sha };
}

/**
 * Open a single-file edit PR. Creates a new branch off `baseBranch`, replaces
 * the file contents, and opens a pull request. Returns the PR URL and number.
 */
export async function openEditPR(
  cfg: GitHubConfig,
  args: {
    filePath: string;
    newContent: string;
    branchName: string;
    commitMessage: string;
    prTitle: string;
    prBody: string;
    authorName?: string;
    authorEmail?: string;
  },
): Promise<{ prUrl: string; prNumber: number; branch: string }> {
  const { octokit, owner, repo, baseBranch } = cfg;

  const baseRef = await octokit.git.getRef({
    owner,
    repo,
    ref: `heads/${baseBranch}`,
  });
  const baseSha = baseRef.data.object.sha;

  // We need the blob sha of the *current* file to perform an update.
  const current = await readFileFromRepo(cfg, args.filePath);
  if (current.content === args.newContent) {
    throw new Error("No changes to submit — the file content is identical.");
  }

  const branch = await uniqueBranchName(cfg, args.branchName);
  await octokit.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branch}`,
    sha: baseSha,
  });

  await octokit.repos.createOrUpdateFileContents({
    owner,
    repo,
    branch,
    path: args.filePath,
    message: args.commitMessage,
    content: Buffer.from(args.newContent, "utf8").toString("base64"),
    sha: current.sha,
    ...(args.authorName && args.authorEmail
      ? {
          author: { name: args.authorName, email: args.authorEmail },
          committer: { name: args.authorName, email: args.authorEmail },
        }
      : {}),
  });

  const pr = await octokit.pulls.create({
    owner,
    repo,
    base: baseBranch,
    head: branch,
    title: args.prTitle,
    body: args.prBody,
    maintainer_can_modify: true,
  });

  return { prUrl: pr.data.html_url, prNumber: pr.data.number, branch };
}

async function uniqueBranchName(cfg: GitHubConfig, base: string): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${shortId()}`;
    try {
      await cfg.octokit.git.getRef({
        owner: cfg.owner,
        repo: cfg.repo,
        ref: `heads/${candidate}`,
      });
    } catch (err: unknown) {
      if (isNotFound(err)) return candidate;
      throw err;
    }
  }
  throw new Error("Could not allocate a unique branch name");
}

function shortId(): string {
  return Math.random().toString(36).slice(2, 8);
}

function isNotFound(err: unknown): boolean {
  return typeof err === "object" && err !== null && "status" in err && (err as { status: number }).status === 404;
}

export type Contributor = {
  name: string;
  login?: string;
  url?: string;
  count: number;
};

/**
 * List unique contributors who have touched a given file. Deduped by GitHub
 * login when available, falling back to email then name. Sorted by commit
 * count descending. Walks up to 300 commits — enough for the long tail
 * without making the build wait on a huge file.
 */
export async function listContributors(
  cfg: GitHubConfig,
  filePath: string,
): Promise<Contributor[]> {
  const seen = new Map<string, Contributor>();
  for (let page = 1; page <= 3; page += 1) {
    const res = await cfg.octokit.repos.listCommits({
      owner: cfg.owner,
      repo: cfg.repo,
      path: filePath,
      per_page: 100,
      page,
    });
    for (const commit of res.data) {
      const login = commit.author?.login;
      const name = commit.commit.author?.name ?? login ?? "anonymous";
      const key =
        login?.toLowerCase() ??
        commit.commit.author?.email?.toLowerCase() ??
        name.toLowerCase();
      const existing = seen.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        seen.set(key, {
          name,
          login: login ?? undefined,
          url: commit.author?.html_url,
          count: 1,
        });
      }
    }
    if (res.data.length < 100) break;
  }
  return [...seen.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
}

/**
 * Recent commits that touched a given file, filtered to those whose subject
 * contains `[<slug>]`. The submission API tags every PR's commit with this
 * marker so per-section history works without a separate index.
 */
export async function listSectionCommits(
  cfg: GitHubConfig,
  args: { filePath: string; slug: string; limit?: number },
): Promise<
  Array<{
    sha: string;
    shortSha: string;
    url: string;
    message: string;
    author: { name: string; date: string; avatar?: string; login?: string };
    prNumber?: number;
  }>
> {
  const { octokit, owner, repo } = cfg;
  const limit = args.limit ?? 30;
  const res = await octokit.repos.listCommits({
    owner,
    repo,
    path: args.filePath,
    per_page: limit,
  });

  const tag = `[${args.slug}]`;
  return res.data
    .filter((c) => c.commit.message.toLowerCase().includes(tag.toLowerCase()))
    .map((c) => {
      const subject = c.commit.message.split("\n")[0];
      const prMatch = c.commit.message.match(/#(\d+)/);
      return {
        sha: c.sha,
        shortSha: c.sha.slice(0, 7),
        url: c.html_url,
        message: subject,
        author: {
          name: c.commit.author?.name ?? "unknown",
          date: c.commit.author?.date ?? new Date().toISOString(),
          avatar: c.author?.avatar_url,
          login: c.author?.login,
        },
        prNumber: prMatch ? Number(prMatch[1]) : undefined,
      };
    });
}
