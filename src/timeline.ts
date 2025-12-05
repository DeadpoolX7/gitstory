// src/features/timeline.ts
import chalk from 'chalk';

export interface TimelineOptions {
  mermaid?: boolean;     
  compact?: boolean;
}

export function renderTimeline(
  commits: any[],
  repoName: string,
  options: TimelineOptions = {}
) {
  const yearMap = new Map<number, number>();
  const milestones = new Map<number, string>();

  commits.forEach(c => {
    const year = new Date(c.date).getFullYear();
    yearMap.set(year, (yearMap.get(year) || 0) + 1);

    const msg = c.message.toLowerCase();
    if (msg.includes('release') || msg.includes('1.0') || msg.includes('v1')) {
      milestones.set(year, milestones.has(year) ? milestones.get(year)! + ' | First Release' : 'First Release');
    }
    if (msg.includes('rewrite') || msg.includes('fiber')) {
      milestones.set(year, 'Major Rewrite');
    }
    if (msg.includes('hooks')) {
      milestones.set(year, 'Hooks Revolution');
    }
  });

  const years = Array.from(yearMap.keys()).sort((a, b) => a - b);
  if (years.length === 0) return;

  const minYear = years[0];
  const maxYear = years[years.length - 1];
  const maxCommits = Math.max(...Array.from(yearMap.values()));

  console.log(chalk.cyan.bold(`\nGitStory Timeline: ${repoName} (${minYear} → ${maxYear})\n`));
  console.log('┌' + '─'.repeat(60) + '┐');

  years.forEach(year => {
    const count = yearMap.get(year) || 0;
    const barLength = Math.round((count / maxCommits) * 30) || 1;
    const bar = '█'.repeat(barLength);
    const milestone = milestones.get(year) ? chalk.yellow(` ★ ${milestones.get(year)}`) : '';
    console.log(`${year} │ ${bar} ${chalk.dim(`${count} commits`)}${milestone}`);
  });

  console.log('└' + '─'.repeat(60) + '┘\n');

  if (!options.compact) {
    console.log(chalk.green('Mermaid Timeline (paste into Markdown):'));
    console.log('```mermaid');
    console.log('timeline');
    years.forEach(year => {
      const milestone = milestones.get(year) || `${yearMap.get(year)} commits`;
      console.log(`    ${year} : ${milestone}`);
    });
    console.log('```\n');
  }
}