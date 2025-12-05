#!/usr/bin/env bun
import { program } from 'commander';
import ora from 'ora';
import boxen from 'boxen';
import chalk from 'chalk';
import { tellGitStory } from './story.ts';

program
  .name('gitstory')
  .description(chalk.cyan('Turn any git repo into an epic story'))
  .argument('[repo]', 'GitHub URL or local path', '.')
  .option('--style <style>', 'cinematic (default), shakespeare, anime, voice', 'cinematic')
  .action(async (repoInput: string, options: { style: string }) => {
    const spinner = ora(`Analyzing ${repoInput}...`).start();

    try {
      const story = await tellGitStory(repoInput, options.style);
      spinner.succeed(chalk.green('Story complete!'));

      console.log(
        boxen(story, {
          padding: 1,
          margin: 1,
          borderStyle: 'double',
          borderColor: 'cyan',
          title: 'GitStory',
          titleAlignment: 'center',
        })
      );
    } catch (error: any) {
      spinner.fail(chalk.red('Failed'));
      console.error(chalk.red(error.message));
    }
  });

program.parse();