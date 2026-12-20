#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareA11y, lowerA11y, pageViolations } from '../ratchet/lib/a11y.mjs';
import { writeFrameSheets } from './lib/framesheet.mjs';
import { comparePng, diffPng } from './lib/png.mjs';
import { readRun } from './proof.mjs';

const MIN_CHANGED_PIXELS = 25;
const SHOWN_INLINE = 6;
const MAX_RECORDINGS = 12;
const MAX_RECORDING_FRAMES = 45;
const SHEET = { cols: 4, rows: 3, width: 480, max: 24 };
const MAX_CHECK_LINES = 4;
const MAX_A11Y_PAGES = 10;
const LABELS = { _pages: 'Every page loads' };

export function screenshotId(key) {
	return createHash('sha1').update(key).digest('hex').slice(0, 16);
}

export function label(component) {
	return LABELS[component] ?? component;
}

export function classify(test, baselineDir) {
	if (!test.screenshot || !existsSync(test.screenshot)) return { state: 'none' };
	const reference = baselineDir ? path.join(baselineDir, `${screenshotId(test.key)}.png`) : null;
	if (!reference || !existsSync(reference)) return { state: 'new' };
	const after = readFileSync(test.screenshot);
	const before = readFileSync(reference);
	if (after.equals(before)) return { state: 'same' };
	const { sameSize, changedPixels } = comparePng(before, after);
	if (sameSize && changedPixels <= MIN_CHANGED_PIXELS) return { state: 'same' };
	return { state: 'changed', before, after, changedPixels, sameSize };
}

export function describeFailure(test) {
	const message = String(test.error ?? '');
	const field = (name) => message.match(new RegExp(`^\\s*${name}[^:\\n]*:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? null;
	let check = null;
	let where = null;
	if (test.errorAt?.file && existsSync(test.errorAt.file)) {
		const source = readFileSync(test.errorAt.file, 'utf8').split('\n');
		const statement = [];
		let depth = 0;
		for (const line of source.slice(test.errorAt.line - 1, test.errorAt.line - 1 + MAX_CHECK_LINES)) {
			statement.push(line.trim());
			depth += (line.match(/[([{]/g)?.length ?? 0) - (line.match(/[)\]}]/g)?.length ?? 0);
			if (depth <= 0) break;
		}
		check = statement.length > 0 ? statement.join('\n') : null;
		where = `${path.relative(process.cwd(), test.errorAt.file)}:${test.errorAt.line}`;
	}
	const first =
		message
			.split('\n')
			.find((line) => line.trim())
			?.trim() ?? 'failed';
	return {
		check: check ?? first,
		expected: field('Expected'),
		received: field('Received'),
		locator: field('Locator'),
		where,
	};
}

export function groupFailures(failed) {
	const groups = new Map();
	for (const test of failed) {
		const failure = describeFailure(test);
		const signature = [failure.check, failure.expected, failure.received].join('|');
		if (!groups.has(signature)) groups.set(signature, { failure, tests: [] });
		groups.get(signature).tests.push(test);
	}
	return [...groups.values()].sort((a, b) => b.tests.length - a.tests.length);
}

function fullTitle(test) {
	return `${label(test.component)} › ${[...test.path, test.title].join(' › ')}`;
}

export function needsRecording(item) {
	return (
		(item.test.status === 'failed' || item.state === 'changed') && !!item.test.video && existsSync(item.test.video)
	);
}

export function writeRecordings(directory, compared) {
	const firstOfEachCause = new Set(
		groupFailures(compared.filter((item) => item.test.status === 'failed').map((item) => item.test)).map(
			(group) => group.tests.find((test) => test.video && existsSync(test.video)) ?? group.tests[0],
		),
	);
	const wanted = compared
		.filter(needsRecording)
		.filter((item) => item.test.status !== 'failed' || firstOfEachCause.has(item.test))
		.slice(0, MAX_RECORDINGS);
	if (wanted.length === 0) return 'none';
	if (spawnSync('ffmpeg', ['-version']).status !== 0) return 'missing';
	mkdirSync(directory, { recursive: true });
	for (const item of wanted) {
		const target = path.join(directory, `${screenshotId(item.test.key)}.gif`);
		const made = spawnSync('ffmpeg', [
			'-y',
			'-loglevel',
			'error',
			'-i',
			item.test.video,
			'-vf',
			'mpdecimate,setpts=N/TB,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none',
			'-r',
			'1',
			'-frames:v',
			String(MAX_RECORDING_FRAMES),
			'-loop',
			'0',
			target,
		]);
		item.recording = made.status === 0 && existsSync(target);
		item.sheets = writeFrameSheets(item.test.video, directory, screenshotId(item.test.key), SHEET).files.length;
	}
	return 'written';
}

export function a11yRules(tests, page) {
	const ids = tests
		.filter((test) => test.component === '_pages' && test.title === page)
		.flatMap((test) => test.a11y.flatMap((check) => check.violations.map((violation) => violation.id)));
	return [...new Set(ids)];
}

export function a11ySection(tests, a11y) {
	if (!a11y || (a11y.raised.length === 0 && a11y.unknown.length === 0)) return [];
	const counts = pageViolations(tests);
	const rules = (page) => {
		const ids = a11yRules(tests, page);
		return ids.length > 0 ? `: ${ids.map((id) => `\`${id}\``).join(', ')}` : '';
	};
	const entries = [
		...a11y.raised.map(({ page, baseline, current }) => `- ${page}: ${baseline} → ${current}${rules(page)}`),
		...a11y.unknown.map((page) => `- new page, not in the baseline: ${page} has ${counts[page]}${rules(page)}`),
	];
	const lines = [`### Accessibility got worse on ${entries.length} ${entries.length === 1 ? 'page' : 'pages'}`, ''];
	lines.push(...entries.slice(0, MAX_A11Y_PAGES));
	if (entries.length > MAX_A11Y_PAGES) lines.push(`- and ${entries.length - MAX_A11Y_PAGES} more`);
	lines.push('');
	return lines;
}

export function buildComment({ tests, compared, baseName, imageBase, unselected, proofUrl, a11y = null }) {
	const count = (status) => tests.filter((test) => test.status === status).length;
	const failed = tests.filter((test) => test.status === 'failed');
	const pagesLast = (item) => (item.test.component === '_pages' ? 1 : 0);
	const changed = compared.filter((item) => item.state === 'changed').sort((a, b) => pagesLast(a) - pagesLast(b));
	const fresh = compared.filter((item) => item.state === 'new');
	const withShot = compared.filter((item) => item.state !== 'none');
	const hasBaseline = withShot.some((item) => item.state !== 'new');

	const verdict = [
		tests.length === 0 ? '**No tests ran.**' : `**${count('passed')} passed, ${failed.length} failed.**`,
	];
	if (hasBaseline) {
		verdict.push(`${changed.length} of ${withShot.length} screenshots changed against \`${baseName}\`.`);
		if (fresh.length > 0) verdict.push(`${fresh.length} are new.`);
	}
	const worse = a11y?.raised.length ?? 0;
	if (worse > 0) {
		verdict.push(`${worse} ${worse === 1 ? 'page has' : 'pages have'} more accessibility violations than before.`);
	}
	const lines = ['<!-- verification-proof -->', verdict.join(' '), ''];

	if (failed.length > 0) {
		const groups = groupFailures(failed);
		lines.push(`### ${failed.length} failed, ${groups.length} ${groups.length === 1 ? 'cause' : 'causes'}`, '');
		groups.forEach(({ failure, tests: members }, index) => {
			lines.push(
				`**${index + 1}. This check fails in ${members.length} ${members.length === 1 ? 'test' : 'tests'}**`,
				'',
				'```ts',
				failure.check,
				'```',
				'',
			);
			if (failure.expected || failure.received) {
				lines.push(
					`Expected \`${failure.expected ?? '?'}\`, got \`${failure.received ?? '?'}\`${failure.locator ? ` on \`${failure.locator}\`` : ''}.`,
					'',
				);
			}
			const recorded = members.find((test) => compared.find((item) => item.test === test)?.recording);
			if (recorded) {
				const sheets = compared.find((item) => item.test === recorded)?.sheets ?? 0;
				lines.push(
					sheets > 0
						? `<img width="900" alt="frames of the recording" src="${imageBase}/${screenshotId(recorded.key)}.sheet-1.png">`
						: `<img width="720" alt="recording" src="${imageBase}/${screenshotId(recorded.key)}.gif">`,
					'',
					`Recording: ${fullTitle(recorded)}`,
					'',
				);
			}
			lines.push(
				`<details><summary>${members.length === 1 ? 'The test' : `All ${members.length} tests`}</summary>`,
				'',
			);
			for (const test of members) {
				const at = describeFailure(test).where;
				lines.push(`- ${fullTitle(test)}${at ? ` (\`${at}\`)` : ''}`);
			}
			lines.push('', '</details>', '');
		});
	}

	lines.push(...a11ySection(tests, a11y));

	if (changed.length > 0) {
		lines.push('### Changed screenshots', '');
		for (const item of changed.slice(0, SHOWN_INLINE)) {
			const id = screenshotId(item.test.key);
			const cell = (kind) => `<img width="260" alt="${kind}" src="${imageBase}/${id}.${kind}.png">`;
			lines.push(
				`**${label(item.test.component)}** · ${item.test.title}`,
				'',
				'| Before | After | Difference |',
				'| --- | --- | --- |',
				`| ${cell('before')} | ${cell('after')} | ${cell('diff')} |`,
				'',
			);
			if (item.recording && item.test.status !== 'failed') {
				lines.push(
					(item.sheets ?? 0) > 0
						? `<img width="900" alt="frames of the recording" src="${imageBase}/${id}.sheet-1.png">`
						: `<img width="720" alt="recording" src="${imageBase}/${id}.gif">`,
					'',
				);
			}
		}
		if (changed.length > SHOWN_INLINE) {
			lines.push(`<details><summary>${changed.length - SHOWN_INLINE} more changed screenshots</summary>`, '');
			for (const item of changed.slice(SHOWN_INLINE)) {
				const id = screenshotId(item.test.key);
				lines.push(
					`- ${label(item.test.component)} · ${item.test.title}: [before](${imageBase}/${id}.before.png), [after](${imageBase}/${id}.after.png), [difference](${imageBase}/${id}.diff.png)`,
				);
			}
			lines.push('', '</details>', '');
		}
	}

	const gaps = [];
	if (!hasBaseline) gaps.push(`there are no reference screenshots for \`${baseName}\` yet, so nothing was compared`);
	if (unselected > 0)
		gaps.push(
			`${unselected} ${unselected === 1 ? 'component was' : 'components were'} not selected by this change and did not run`,
		);
	const unchecked = tests.filter((test) => test.a11y.length === 0).length;
	if (unchecked > 0) gaps.push(`${unchecked} of ${tests.length} tests make no accessibility check`);
	gaps.push('unit tests and the CLI are checked by other workflows');
	lines.push(`**Not proven by this run:** ${gaps.join('; ')}.`, '');

	lines.push('<details><summary>All results</summary>', '');
	lines.push(
		'| Check | Passed | Failed | Accessibility checks | Violations | Screenshots changed |',
		'| --- | --- | --- | --- | --- | --- |',
	);
	const groups = new Map();
	for (const item of compared) {
		if (!groups.has(item.test.component)) groups.set(item.test.component, []);
		groups.get(item.test.component).push(item);
	}
	for (const [component, items] of [...groups].sort(([a], [b]) => label(a).localeCompare(label(b)))) {
		const sum = (pick) => items.reduce((total, item) => total + pick(item), 0);
		lines.push(
			`| ${[
				label(component),
				sum((item) => (item.test.status === 'passed' ? 1 : 0)),
				sum((item) => (item.test.status === 'failed' ? 1 : 0)),
				sum((item) => item.test.a11y.length),
				sum((item) => item.test.a11y.reduce((total, check) => total + check.violations.length, 0)),
				sum((item) => (item.state === 'changed' ? 1 : 0)),
			].join(' | ')} |`,
		);
	}
	lines.push('', '</details>', '');
	if (proofUrl) lines.push(`[Videos and full results](${proofUrl})`, '');
	return lines.join('\n');
}

export function countUnselected(pagesFile, tests) {
	if (!pagesFile || !existsSync(pagesFile)) return 0;
	const all = new Set(JSON.parse(readFileSync(pagesFile, 'utf8')).pages.map((page) => page.id.split('--')[0]));
	const ran = new Set(tests.map((test) => (test.component === '_pages' ? test.title.split('--')[0] : test.component)));
	return [...all].filter((title) => !ran.has(title)).length;
}

function fileName(component) {
	return `${component.replace(/[^a-z0-9-]/gi, '-').replace(/^-+/, '')}.md`;
}

export function writePages(directory, compared) {
	mkdirSync(directory, { recursive: true });
	const groups = new Map();
	for (const item of compared) {
		if (!groups.has(item.test.component)) groups.set(item.test.component, []);
		groups.get(item.test.component).push(item);
	}
	const sorted = [...groups].sort(([a], [b]) => label(a).localeCompare(label(b)));
	const violationsOf = (item) => item.test.a11y.flatMap((check) => check.violations);
	const index = [
		'# Proof',
		'',
		'| Check | Passed | Failed | Accessibility violations | Screenshots changed |',
		'| --- | --- | --- | --- | --- |',
	];
	for (const [component, items] of sorted) {
		const count = (pick) => items.filter(pick).length;
		index.push(
			`| [${label(component)}](${fileName(component)}) | ${count((item) => item.test.status === 'passed')} | ${count((item) => item.test.status === 'failed')} | ${items.reduce((total, item) => total + violationsOf(item).length, 0)} | ${count((item) => item.state === 'changed')} |`,
		);
		const page = [`# ${label(component)}`, '', '[All checks](README.md)', ''];
		for (const item of items) {
			const id = screenshotId(item.test.key);
			const mark = item.test.status === 'passed' ? '✅' : '❌';
			page.push(`## ${mark} ${[...item.test.path, item.test.title].join(' › ')}`, '');
			if (item.test.error) page.push('```', item.test.error.split('\n').slice(0, 12).join('\n'), '```', '');
			for (const violation of violationsOf(item)) {
				page.push(
					`- Accessibility: **${violation.id}** (${violation.impact ?? 'unrated'}), ${violation.help}. ${violation.nodes?.length ?? 0} elements.`,
				);
			}
			if (violationsOf(item).length > 0) page.push('');
			for (let sheet = 1; sheet <= (item.sheets ?? 0); sheet++) {
				page.push(`<img alt="frames of the recording, sheet ${sheet}" src="${id}.sheet-${sheet}.png">`, '');
			}
			if (item.recording) page.push(`<img width="720" alt="recording" src="${id}.gif">`, '');
			if (item.state === 'changed') {
				page.push(
					'| Before | After | Difference |',
					'| --- | --- | --- |',
					`| ![before](${id}.before.png) | ![after](${id}.after.png) | ![difference](${id}.diff.png) |`,
					'',
				);
			} else if (item.state !== 'none') {
				copyFileSync(item.test.screenshot, path.join(directory, `${id}.png`));
				page.push(`<img width="480" alt="screenshot" src="${id}.png">`, '');
			}
		}
		writeFileSync(path.join(directory, fileName(component)), page.join('\n'));
	}
	writeFileSync(path.join(directory, 'README.md'), `${index.join('\n')}\n`);
}

function main() {
	const args = process.argv.slice(2);
	const value = (name, fallback = null) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
	const results = (value('--results') ?? '').split(',').filter(Boolean);
	const baselineDir = value('--baseline-dir');
	const saveDir = value('--save-screenshots');
	const changedDir = value('--changed-dir');
	const out = value('--out', 'comment.md');
	const a11yBaseline = value('--a11y-baseline');
	const a11yUpdate = value('--a11y-update');

	const tests = results.flatMap((file) => readRun(path.resolve(file)).tests);
	const compared = tests.map((test) => ({ test, ...classify(test, baselineDir) }));
	const violations = pageViolations(tests);
	const allowed = a11yBaseline ? JSON.parse(readFileSync(a11yBaseline, 'utf8')) : null;
	const a11y = allowed ? compareA11y(allowed, violations) : null;
	if (a11y) writeFileSync(path.join(path.dirname(out), 'a11y-raised.json'), `${JSON.stringify(a11y, null, '\t')}\n`);
	if (a11yUpdate) {
		const next = lowerA11y(allowed ?? {}, violations);
		writeFileSync(a11yUpdate, `${JSON.stringify(next, null, '\t')}\n`);
	}

	if (saveDir) {
		mkdirSync(saveDir, { recursive: true });
		for (const { test, state } of compared) {
			if (state !== 'none') copyFileSync(test.screenshot, path.join(saveDir, `${screenshotId(test.key)}.png`));
		}
	}
	if (changedDir) {
		mkdirSync(changedDir, { recursive: true });
		for (const item of compared.filter((entry) => entry.state === 'changed')) {
			const id = screenshotId(item.test.key);
			writeFileSync(path.join(changedDir, `${id}.before.png`), item.before);
			writeFileSync(path.join(changedDir, `${id}.after.png`), item.after);
			writeFileSync(path.join(changedDir, `${id}.diff.png`), diffPng(item.before, item.after));
		}
	}
	if (changedDir) {
		const recordings = writeRecordings(changedDir, compared);
		if (recordings === 'missing' && value('--need-converter')) writeFileSync(value('--need-converter'), '');
		writePages(changedDir, compared);
	}
	writeFileSync(
		out,
		buildComment({
			tests,
			compared,
			baseName: value('--base-name', 'main'),
			imageBase: value('--image-base', '.'),
			unselected: countUnselected(value('--pages-file'), tests),
			proofUrl: value('--proof-url'),
			a11y,
		}),
	);
	const changed = compared.filter((item) => item.state === 'changed').length;
	console.log(`${tests.length} tests, ${changed} changed screenshots. Comment written to ${out}`);
	if (a11y) {
		console.log(
			`Accessibility: ${a11y.raised.length} pages above the baseline, ${a11y.unknown.length} not in it, ${a11y.lowered.length} below it.`,
		);
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
