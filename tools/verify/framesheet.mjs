#!/usr/bin/env node

import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHEET_DEFAULTS, writeFrameSheets } from './lib/framesheet.mjs';
import { readRun } from './proof.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RUN_DIR = path.join(ROOT, 'dist/.playwright/ui-e2e');
const USAGE = `framesheet: a recording as numbered frame sheets, to read frame by frame.

  node tools/verify/framesheet.mjs VIDEO-OR-TEST [-c COLS] [-r ROWS] [-w WIDTH] [-o DIR] [-f FPS] [--all] [--max N]

VIDEO-OR-TEST  a video file, or text found in the name of a test of the last 'pnpm verify' run
-c COLS        frames per row (default ${SHEET_DEFAULTS.cols})
-r ROWS        rows per sheet (default ${SHEET_DEFAULTS.rows}); more frames make more sheets
-w WIDTH       width of one frame in pixels (default ${SHEET_DEFAULTS.width}; 0 = full size)
-o DIR         where to write (default dist/.playwright/ui-e2e/framesheets)
-f FPS         sample FPS frames a second instead of every recorded frame
--all          show every frame; by default a frame that looks like the last one shown is left off
--max N        show at most N frames (default ${SHEET_DEFAULTS.max})

Each tile is labelled with its frame number and time, so a note can say "frame 23". Needs ffmpeg.`;

export function parseArgs(args) {
	const options = { ...SHEET_DEFAULTS, out: path.join(RUN_DIR, 'framesheets'), targets: [] };
	const numbers = { '-c': 'cols', '-r': 'rows', '-w': 'width', '-f': 'fps', '--fps': 'fps', '--max': 'max' };
	for (let index = 0; index < args.length; index++) {
		const arg = args[index];
		if (arg in numbers) options[numbers[arg]] = Number(args[++index]);
		else if (arg === '-o') options.out = path.resolve(args[++index]);
		else if (arg === '--all') options.all = true;
		else options.targets.push(arg);
	}
	return options;
}

export function slug(text) {
	return (
		text
			.replace(/[^a-z0-9]+/gi, '-')
			.replace(/^-|-$/g, '')
			.toLowerCase()
			.slice(-80) || 'recording'
	);
}

export function findVideos(target, tests) {
	if (existsSync(target))
		return [{ name: slug(path.basename(target, path.extname(target))), video: path.resolve(target) }];
	return tests
		.filter((test) => test.key.toLowerCase().includes(target.toLowerCase()) && test.video && existsSync(test.video))
		.map((test) => ({ name: slug(test.key), video: test.video, title: test.key }));
}

function main() {
	const options = parseArgs(process.argv.slice(2));
	if (options.targets.length === 0 || options.targets.includes('--help')) {
		console.log(USAGE);
		process.exit(options.targets.length === 0 ? 1 : 0);
	}
	const results = path.join(RUN_DIR, 'results.json');
	const tests = existsSync(results) ? readRun(results).tests : [];
	const found = options.targets.flatMap((target) => findVideos(target, tests));
	if (found.length === 0) {
		console.error('framesheet: no video file and no recorded test matches. Run `pnpm verify <component>` first.');
		process.exit(1);
	}
	for (const { name, video, title } of found) {
		const made = writeFrameSheets(video, options.out, name, options);
		if (made.missing) {
			console.error('framesheet: ffmpeg is not installed.');
			process.exit(1);
		}
		const skipped = made.total - made.shown.length;
		console.log(
			`${title ?? video}: ${made.total} frames, ${made.shown.length} shown${skipped ? `, ${skipped} left off` : ''}`,
		);
		for (const file of made.files) console.log(`  ${path.relative(process.cwd(), file)}`);
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
