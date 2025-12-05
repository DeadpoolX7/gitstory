#!/usr/bin/env bun
import { program } from 'commander';
import ora from 'ora';
import boxen from 'boxen';
import chalk from 'chalk';
import { generateStory } from './story/generator.js';
import { playVoice } from './voice/player.ts';
import { version } from '../package.json' assert { type: 'json' };

program
  .name('gitstory')
  .description(chalk.cyan('Turn any git repo into an epic cinematic story'))
  .version(version, '-v, --version', 'Show version')
  .argument('[repo]', 'GitHub URL or local path', '.')
  .option('--style <style>', 'cinematic (default), shakespeare, anime, voice', 'cinematic')
  .option('--timeline', 'Show beautiful commit timeline with milestones')
  .action(async (repoInput: string, options: any) => {
    const spinner = ora(`Analyzing ${repoInput}...`).start();

    try {
      const isVoice = options.style === 'voice';
      const story = await generateStory(repoInput, options.style, options.timeline && !isVoice);

      spinner.succeed(chalk.green('Story complete!'));

      if (isVoice) {
        console.log(boxen(chalk.cyan('Launching voice narration...'), { padding: 1, borderColor: 'cyan' }));
        await playVoice(story);
        console.log(boxen(story, { padding: 1, borderStyle: 'double', borderColor: 'magenta', title: 'GitStory Voice' }));
      } else {
        console.log(
          boxen(chalk.bold(story), {
            padding: 1,
            margin: 1,
            borderStyle: 'double',
            borderColor: 'cyan',
            title: 'GitStory',
            titleAlignment: 'center',
          })
        );
      }
    } catch (error: any) {
      spinner.fail(chalk.red('Failed'));
      console.error(chalk.red('Error:', error.message));
    }
  });

program.parse();