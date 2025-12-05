// src/story/generator.ts
import { OpenAI } from 'openai';
import { MODELS, STYLE_PROMPTS, OPENROUTER_API_KEY } from '../config.js';
import { getCommits } from '../git/fetcher.js';
import { renderTimeline } from '../timeline.ts';

const openai = new OpenAI({
  apiKey: OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

export async function generateStory(repoInput: string, style: string = 'cinematic', showTimeline: boolean = false) {
  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY.includes('YOUR_KEY')) {
    throw new Error('Set OPENROUTER_API_KEY → https://openrouter.ai/keys');
  }

  const { commits, repoName } = await getCommits(repoInput);

  const firstCommit = commits[0];
  const lastCommit = commits[commits.length - 1];

  const topContributors = Object.entries(
    commits.reduce((acc: any, c: any) => {
      acc[c.author_name] = (acc[c.author_name] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => `${name} (${count})`)
    .join(', ');

  const dramaticEvents = detectDrama(commits);

  const prompt = `
${STYLE_PROMPTS[style]}

Repo: ${repoName}
Lifetime: ${new Date(firstCommit.date).getFullYear()} → ${new Date(lastCommit.date).getFullYear()}
Commits: ${commits.length}
Top heroes: ${topContributors}

Key dramatic events:
${dramaticEvents.map(e => `• ${e}`).join('\n')}

Tell the full epic story of this codebase.
`.trim();

  const response = await openai.chat.completions.create({
    model: MODELS[style] || MODELS.cinematic,
    messages: [{ role: 'user', content: prompt }],
    temperature: style === 'shakespeare' ? 0.95 : 0.85,
    max_tokens: 1600,
  });

  let story = response.choices[0]?.message?.content?.trim() || 'No story generated.';

  
  // Add timeline if requested
  if (showTimeline) {
    console.log('\n');
    renderTimeline(commits, repoName);
  }

  return story;
}

function detectDrama(commits: any[]) {
  const events: string[] = [];
  commits.forEach(c => {
    const msg = c.message.toLowerCase();
    const date = c.date.slice(0, 10);
    if (msg.includes('revert')) events.push(`${date}: REVERT STORM`);
    if (msg.includes('fix') && !msg.includes('minor')) events.push(`${date}: CRISIS AVERTED`);
    if (msg.includes('license')) events.push(`LICENSE DRAMA`);
    if (msg.includes('breaking') || msg.includes('major')) events.push(`BREAKING CHANGE`);
    if (msg.includes('rewrite') || msg.includes('refactor')) events.push(`HEROIC REWRITE`);
  });
  return events.length > 12 ? events.slice(0, 12) : events;
}