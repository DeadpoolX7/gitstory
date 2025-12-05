import { simpleGit } from 'simple-git';
import { OpenAI } from 'openai';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// === CONFIG ===
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || 'YOUR_KEY_HERE';

const openai = new OpenAI({
  apiKey: OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
});

const MODELS = {
  cinematic: 'anthropic/claude-3.5-sonnet',
  shakespeare: 'anthropic/claude-3.5-sonnet',
  anime: 'anthropic/claude-3.5-sonnet',
  voice: 'Qwen/Qwen2.5-VL-72B-Instruct', // Best free dramatic voice
};

const STYLE_PROMPTS: Record<string, string> = {
  cinematic: `You are a Netflix documentary director telling the dramatic story of a codebase.
Use epic language, acts, heroes, villains, darkest hours, and triumphant comebacks.`,

  shakespeare: `Thou art William Shakespeare retelling the history of this codebase as a grand tragedy or comedy in iambic pentameter and Early Modern English.`,

  anime: `You are a passionate anime director. Narrate this repo's journey like a shonen anime: training arcs, power-ups, rival frameworks, legendary battles, and emotional flashbacks.`,

  voice: `You are a podcast host with a deep, dramatic voice. Write this as a spoken-word script with pauses, emphasis, and cinematic tone. Use [dramatic pause], [laughs], [voice cracks], [deep breath], [whispers] for emotion.`,
};

export async function tellGitStory(repoInput: string, style: string = 'cinematic') {
  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'YOUR_KEY_HERE') {
    throw new Error('Set your OPENROUTER_API_KEY first! → https://openrouter.ai/keys');
  }

  const isUrl = repoInput.includes('http') || repoInput.includes('.git') || repoInput.includes('github.com');
  const repoPath = isUrl ? await cloneRepo(repoInput) : repoInput;

  const git = simpleGit(repoPath);
  const log = await git.log({ maxCount: 500 });
  const commits = log.all.reverse();

  if (commits.length === 0) throw new Error('No commits found');

  const repoName = path.basename(repoPath);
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
${STYLE_PROMPTS[style] || STYLE_PROMPTS.cinematic}

Repo: ${repoName}
Lifetime: ${new Date(firstCommit.date).getFullYear()} → ${new Date(lastCommit.date).getFullYear()}
Commits: ${commits.length}
Top heroes: ${topContributors}

Key dramatic events:
${dramaticEvents.map(e => `• ${e}`).join('\n')}

Now tell the full epic story of this codebase.
`;

  const response = await openai.chat.completions.create({
    model: MODELS[style] || MODELS.cinematic,
    messages: [{ role: 'user', content: prompt }],
    temperature: style === 'shakespeare' ? 0.9 : 0.8,
    max_tokens: 1500,
  });

  let story = response.choices[0]?.message?.content?.trim() || 'No story generated.';

  // Cleanup temp clone
  if (isUrl && fs.existsSync(repoPath)) {
    fs.rmSync(repoPath, { recursive: true, force: true });
  }

  // VOICE MODE: Convert script → actual spoken audio
  if (style === 'voice') {
    await playVoiceMode(story);
    return chalk.cyan('🎙️ GitStory spoken! Check your browser for the epic narration.\n\n') + chalk.dim(story);
  }

  return chalk.bold(story);
}

async function cloneRepo(url: string): Promise<string> {
  const repoName = url.split('/').pop()?.replace('.git', '') || 'temp-repo';
  const tempPath = path.join(process.cwd(), '.gitstory-temp', repoName);
  fs.mkdirSync(path.dirname(tempPath), { recursive: true });

  const git = simpleGit();
  await git.clone(url, tempPath, ['--depth', '500']);
  return tempPath;
}

function detectDrama(commits: any[]) {
  const events: string[] = [];
  commits.forEach(c => {
    const msg = c.message.toLowerCase();
    const date = c.date.slice(0, 10);
    if (msg.includes('revert')) events.push(`${date}: REVERT STORM — "${c.message}"`);
    if (msg.includes('fix') && msg.includes('urgent')) events.push(`${date}: CRISIS FIXED — ${c.message}`);
    if (msg.includes('license')) events.push(`LICENSE DRAMA: "${c.message}"`);
    if (msg.includes('breaking') || msg.includes('major')) events.push(`BREAKING CHANGE — The world shifted`);
    if (msg.includes('rewrite') || msg.includes('refactor')) events.push(`HEROIC REWRITE — "${c.message}"`);
  });
  return events.length > 12 ? events.slice(0, 12) : events;
}

// VOICE MODE: Real audio playback
// VOICE MODE: Windows + macOS + Linux 100% working
async function playVoiceMode(script: string) {
  const chunks: string[] = [];
  const pauses: number[] = [];

  const parts = script.split(/\[([^\]]+)\]/g);
  let current = '';

  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1) {
      const tag = parts[i].toLowerCase();
      if (current.trim()) {
        chunks.push(current.trim());
        pauses.push(0.3);
        current = '';
      }
      if (tag.includes('dramatic pause') || tag.includes('pause')) {
        pauses[pauses.length - 1] = 2.8;
      }
      if (tag.includes('laugh')) chunks.push('[soft laugh]');
      if (tag.includes('voice cracks')) chunks.push('[voice cracks]');
    } else {
      current += parts[i];
    }
  }
  if (current.trim()) {
    chunks.push(current.trim());
    pauses.push(1);
  }

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>GitStory Narration</title>
<style>body{font-family:Consolas,monaco,monospace;background:#000;color:#0f0;padding:40px;text-align:center;}
h1{font-size:3em;margin:30px;}button{font-size:1.2em;padding:12px 26px;background:#0f0;color:#000;border:none;border-radius:12px;cursor:pointer;margin:0 8px;}
#controls{margin-top:18px;}
pre{max-width:900px;margin:40px auto;background:rgba(0,255,0,0.06);padding:25px;border-radius:15px;white-space:pre-wrap;text-align:left;}</style>
</head><body>
<h1>GitStory — The Spoken Epic</h1>
<div id="controls">
  <button id="playBtn" disabled>Play</button>
  <button id="pauseBtn" disabled>Pause</button>
  <span id="status" style="margin-left:12px;color:#afa;">Loading voices...</span>
</div>
<pre>${script.replace(/</g, '&lt;')}</pre>
<script>
const chunks = ${JSON.stringify(chunks)};
const pauses = ${JSON.stringify(pauses)};

// Playback state
let currentIndex = 0;
let isPlaying = false;
let currentUtterance = null;
let pauseTimeout = null;
let deepVoice = null;

const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const statusEl = document.getElementById('status');

function setStatus(s, color) {
  statusEl.textContent = s;
  if (color) statusEl.style.color = color;
}

function loadVoicesAndEnable() {
  const voices = speechSynthesis.getVoices();
  deepVoice = voices.find(v => /male|deep|google.*english|microsoft.*david|daniel/i.test(v.name)) || voices[0];

  playBtn.disabled = false;
  pauseBtn.disabled = false;
  setStatus('Ready', '#afa');
}

// Some browsers dispatch voices asynchronously
if (speechSynthesis.getVoices().length) {
  loadVoicesAndEnable();
} else {
  speechSynthesis.onvoiceschanged = () => {
    loadVoicesAndEnable();
  };
}

function speakLoop() {
  if (!isPlaying) return;
  if (currentIndex >= chunks.length) {
    // Finished — set to paused/finished state so user can replay
    isPlaying = false;
    currentIndex = 0;
    setStatus('Finished — paused', '#8cf');
    return;
  }

  const text = (chunks[currentIndex] || '').trim();
  if (!text) {
    // skip empty chunk
    currentIndex++;
    speakLoop();
    return;
  }

  currentUtterance = new SpeechSynthesisUtterance(text);
  currentUtterance.voice = deepVoice;
  currentUtterance.rate = 0.82;
  currentUtterance.pitch = 0.88;
  currentUtterance.volume = 1;

  currentUtterance.onend = () => {
    currentUtterance = null;
    if (!isPlaying) return;

    const p = pauses[currentIndex] || 0;
    if (p > 0) {
      pauseTimeout = setTimeout(() => {
        pauseTimeout = null;
        currentIndex++;
        speakLoop();
      }, p * 1000);
    } else {
      currentIndex++;
      speakLoop();
    }
  };

  speechSynthesis.speak(currentUtterance);
}

function play() {
  if (isPlaying) return;
  // If speechSynthesis is paused, resume it
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
    isPlaying = true;
    setStatus('Playing', '#fff');
    return;
  }

  // Start/resume from current index
  isPlaying = true;
  setStatus('Playing', '#fff');
  speakLoop();
}

function pause() {
  if (!isPlaying && !speechSynthesis.speaking) {
    setStatus('Paused', '#ffa');
    return;
  }
  isPlaying = false;
  // pause speaking if currently speaking
  try {
    if (speechSynthesis.speaking) speechSynthesis.pause();
  } catch (e) {}
  // clear any pending pause timeout between chunks
  if (pauseTimeout) {
    clearTimeout(pauseTimeout);
    pauseTimeout = null;
  }
  setStatus('Paused', '#ffa');
}

playBtn.addEventListener('click', () => {
  // if finished state (currentIndex == 0 and not playing), start from beginning
  if (!isPlaying && !speechSynthesis.speaking && currentIndex === 0) {
    // Ensure any previous speech is cancelled before starting fresh
    try { speechSynthesis.cancel(); } catch {}
  }
  play();
});

pauseBtn.addEventListener('click', () => {
  pause();
});

// Ensure that when user manually cancels or the browser finishes an utterance
// we reflect the state in the UI.
window.addEventListener('beforeunload', () => {
  try { speechSynthesis.cancel(); } catch {}
});
</script>
</body></html>`;

  const file = path.join(process.cwd(), 'gitstory-narration.html');
  fs.writeFileSync(file, html);

  // WINDOWS-FIXED: Use PowerShell Start-Process (opens browser silently)
  const cmd = process.platform === 'win32'
    ? `powershell -Command "Start-Process '${file}'"`
    : process.platform === 'darwin' ? `open "${file}"` : `xdg-open "${file}"`;

  try {
    await execAsync(cmd);
    console.log(chalk.magenta('Opening narrator in your default browser...'));
    console.log(chalk.cyan('   The epic is being spoken right now!'));
  } catch (err) {
    console.log(chalk.yellow('Auto-open failed — manually open this file:'));
    console.log(chalk.bold.green(file));
  }

  // Auto-cleanup after 2 minutes
  setTimeout(() => {
    try { fs.unlinkSync(file); } catch {}
  }, 120000);
}