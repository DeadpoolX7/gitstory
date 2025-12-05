// src/git/fetcher.ts
import { simpleGit } from 'simple-git';
import fs from 'fs';
import path from 'path';

export async function getCommits(repoInput: string) {
  const isUrl = repoInput.includes('http') || repoInput.includes('.git') || repoInput.includes('github.com');
  const repoPath = isUrl ? await cloneRepo(repoInput) : repoInput;

  const git = simpleGit(repoPath);
  const log = await git.log({ maxCount: 500 });
  const commits = log.all.reverse();

  if (commits.length === 0) throw new Error('No commits found');

  const repoName = path.basename(repoPath);

  // Cleanup temp clone
  if (isUrl && fs.existsSync(repoPath)) {
    fs.rmSync(repoPath, { recursive: true, force: true });
  }

  return { commits, repoName, repoPath };
}

async function cloneRepo(url: string): Promise<string> {
  const repoName = url.split('/').pop()?.replace('.git', '') || 'temp-repo';
  const tempPath = path.join(process.cwd(), '.gitstory-temp', repoName);
  fs.mkdirSync(path.dirname(tempPath), { recursive: true });

  const git = simpleGit();
  await git.clone(url, tempPath, ['--depth', '500']);
  return tempPath;
}