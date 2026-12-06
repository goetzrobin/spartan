import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { findVideos, parseArgs, slug } from '../../framesheet.mjs';
import { drawSheets, frameFilter, frameLabel, parseShowinfo, writeFrameSheets } from '../../lib/framesheet.mjs';
import { decodePng } from '../../lib/png.mjs';
import { buildHtml, wantsSheets } from '../../proof.mjs';

const line = (filter, n, time, size) =>
	`[Parsed_showinfo_${filter} @ 0x55d] n:${String(n).padStart(4)} pts:${String(time * 1000).padStart(7)} pts_time:${time} duration: 40 fmt:yuv420p sar:1/1 s:${size} i:P iskey:1`;

describe('frame sheets', () => {
	it('filters: similar frames are dropped unless every frame is asked for', () => {
		assert.equal(
			frameFilter({ width: 600, all: false, fps: 0 }),
			"showinfo,mpdecimate,scale='min(600,iw)':-2,showinfo",
		);
		assert.equal(frameFilter({ width: 0, all: true, fps: 10 }), 'fps=10,showinfo,showinfo');
	});

	it('a shown frame keeps the number it has in the recording', () => {
		const log = [
			line(0, 0, 0, '800x528'),
			line(0, 1, 0.04, '800x528'),
			line(0, 2, 0.08, '800x528'),
			line(3, 0, 0, '600x396'),
			line(3, 1, 0.08, '600x396'),
		].join('\n');
		const parsed = parseShowinfo(log);
		assert.equal(parsed.total, 3);
		assert.deepEqual(
			parsed.frames.map(({ number, time, width }) => ({ number, time, width })),
			[
				{ number: 1, time: 0, width: 600 },
				{ number: 3, time: 0.08, width: 600 },
			],
		);
	});

	it('labels a tile with its frame number and the time since the first frame', () => {
		assert.equal(frameLabel({ number: 23, time: 1.42 }, 0.5), '23  920 ms');
	});

	it('lays the frames out in rows and starts a new sheet when one is full', () => {
		const frame = (number, shade) => ({ number, time: number / 25, rgb: Buffer.alloc(40 * 20 * 3, shade) });
		const frames = [frame(1, 10), frame(2, 90), frame(5, 200)];
		const sheets = drawSheets({ frames, width: 40, height: 20 }, { cols: 2, rows: 1 });
		assert.equal(sheets.length, 2);
		assert.equal(sheets[0].width, 2 * 44 + 4);
		assert.equal(sheets[0].height, 20 + 20 + 4 + 4);
		const pixel = (sheet, x, y) => [...sheet.rgb.subarray((y * sheet.width + x) * 3, (y * sheet.width + x) * 3 + 3)];
		assert.deepEqual(pixel(sheets[0], 0, 0), [40, 40, 40]);
		assert.deepEqual(pixel(sheets[0], 40, 5), [255, 214, 10]);
		assert.deepEqual(pixel(sheets[0], 10, 30), [10, 10, 10]);
		assert.deepEqual(pixel(sheets[0], 54, 30), [90, 90, 90]);
		assert.deepEqual(pixel(sheets[1], 10, 30), [200, 200, 200]);
	});

	it('reads the options and the targets of the command', () => {
		const options = parseArgs(['opens', '-c', '8', '-w', '0', '--all', '-o', '/tmp/x']);
		assert.deepEqual(
			{ targets: options.targets, cols: options.cols, width: options.width, all: options.all, out: options.out },
			{ targets: ['opens'], cols: 8, width: 0, all: true, out: '/tmp/x' },
		);
	});

	it('finds the recording of a test by a part of its name', () => {
		const directory = mkdtempSync(path.join(tmpdir(), 'framesheet-'));
		const video = path.join(directory, 'a.webm');
		writeFileSync(video, '');
		const tests = [
			{ key: 'dialog/dialog.spec.ts › Opens on click', video },
			{ key: 'dialog/dialog.spec.ts › closes', video: path.join(directory, 'gone.webm') },
		];
		assert.deepEqual(findVideos('opens on', tests), [{ name: slug(tests[0].key), video, title: tests[0].key }]);
		assert.deepEqual(findVideos('closes', tests), []);
		assert.deepEqual(findVideos(video, tests), [{ name: 'a', video }]);
	});

	it('the proof shows sheets for every test of a small run and for failed or changed tests of a large one', () => {
		const small = [{ status: 'passed' }];
		const large = Array.from({ length: 151 }, () => ({ status: 'passed' }));
		assert.equal(wantsSheets('auto', small, small[0], null), true);
		assert.equal(wantsSheets('auto', large, large[0], 'unchanged'), false);
		assert.equal(wantsSheets('auto', large, { status: 'failed' }, null), true);
		assert.equal(wantsSheets('auto', large, large[0], 'looks different'), true);
		assert.equal(wantsSheets('changed', small, small[0], null), false);
		assert.equal(wantsSheets('all', large, large[0], 'unchanged'), true);
		assert.equal(wantsSheets('none', small, { status: 'failed' }, null), false);
	});

	it('the proof page links the sheets of a test', () => {
		const test = {
			key: 'card/card.spec.ts › opens',
			component: 'card',
			file: 'card/card.spec.ts',
			path: [],
			title: 'opens',
			status: 'passed',
			duration: 1,
			a11y: [],
			sheets: ['sheets/abc.sheet-1.png'],
			frames: { total: 40, shown: 6 },
		};
		const html = buildHtml({ tests: [test] }, null);
		assert.match(html, /<a href="sheets\/abc\.sheet-1\.png"><img alt="Frame sheet 1"/);
		assert.match(html, /6 of 40 frames shown/);
	});

	it('turns a real recording into a sheet, leaving off the frames where nothing moved', (context) => {
		if (spawnSync('ffmpeg', ['-version']).status !== 0) return context.skip('ffmpeg is not installed');
		const directory = mkdtempSync(path.join(tmpdir(), 'framesheet-'));
		const video = path.join(directory, 'clip.webm');
		const source =
			'color=c=white:s=200x100:r=10:d=1,drawbox=x=20:y=20:w=60:h=60:color=black:t=fill:enable=gte(t\\,0.5)';
		const made = spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', source, '-c:v', 'libvpx', video]);
		if (made.status !== 0) return context.skip('this ffmpeg cannot write a test clip');
		const result = writeFrameSheets(video, directory, 'clip', { width: 100 });
		assert.equal(result.total, 10);
		assert.deepEqual(result.shown, [1, 6]);
		const sheet = decodePng(readFileSync(result.files[0]));
		assert.equal(sheet.width, 6 * 104 + 4);
		assert.equal(writeFrameSheets(video, directory, 'all', { width: 100, all: true }).shown.length, 10);
	});
});
