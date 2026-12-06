import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { encodePng } from './png.mjs';

export const SHEET_DEFAULTS = { cols: 6, rows: 2, width: 600, max: 96, all: false, fps: 0 };

const GLYPHS = {
	0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
	1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
	2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
	3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
	4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
	5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
	6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
	7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
	8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
	9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
	m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
	s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
	' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
const GLYPH_SCALE = 2;
const GLYPH_ADVANCE = 6 * GLYPH_SCALE;
const LABEL_HEIGHT = 7 * GLYPH_SCALE + 6;
const GAP = 4;
const BACKGROUND = [40, 40, 40];
const LABEL = [255, 214, 10];

export function frameFilter({ width, all, fps }) {
	const steps = [];
	if (fps > 0) steps.push(`fps=${fps}`);
	steps.push('showinfo');
	if (!all) steps.push('mpdecimate');
	if (width > 0) steps.push(`scale='min(${width},iw)':-2`);
	steps.push('showinfo');
	return steps.join(',');
}

export function parseShowinfo(log) {
	const lines = new Map();
	const pattern = /\[Parsed_showinfo_(\d+) @ [^\]]+\] n:\s*(\d+) pts:\s*-?\d+\s+pts_time:(\S+).*? s:(\d+)x(\d+)/g;
	for (const [, filter, n, time, width, height] of log.matchAll(pattern)) {
		if (!lines.has(filter)) lines.set(filter, []);
		lines.get(filter).push({ number: Number(n) + 1, time: Number(time), width: Number(width), height: Number(height) });
	}
	const [recorded = [], shown = []] = [...lines.entries()].sort(([a], [b]) => Number(a) - Number(b)).map(([, v]) => v);
	const numberAt = new Map(recorded.map((frame) => [frame.time, frame.number]));
	return {
		total: recorded.length,
		frames: shown.map((frame) => ({ ...frame, number: numberAt.get(frame.time) ?? frame.number })),
	};
}

export function readFrames(video, options = {}) {
	const settings = { ...SHEET_DEFAULTS, ...options };
	const made = spawnSync(
		'ffmpeg',
		[
			'-hide_banner',
			'-nostats',
			'-loglevel',
			'info',
			'-i',
			video,
			'-vf',
			frameFilter(settings),
			'-fps_mode',
			'passthrough',
			'-frames:v',
			String(settings.max),
			'-f',
			'rawvideo',
			'-pix_fmt',
			'rgb24',
			'-',
		],
		{ maxBuffer: 2 ** 31 - 1 },
	);
	if (made.error?.code === 'ENOENT') return { missing: true };
	if (made.status !== 0) throw new Error(`ffmpeg could not read ${video}:\n${made.stderr.toString().slice(-600)}`);
	const { total, frames } = parseShowinfo(made.stderr.toString());
	if (frames.length === 0) return { total, width: 0, height: 0, frames: [] };
	const { width, height } = frames[0];
	const size = width * height * 3;
	const count = Math.min(frames.length, Math.floor(made.stdout.length / size));
	return {
		total,
		width,
		height,
		frames: frames.slice(0, count).map((frame, index) => ({
			number: frame.number,
			time: frame.time,
			rgb: made.stdout.subarray(index * size, (index + 1) * size),
		})),
	};
}

function fill(sheet, sheetWidth, x, y, width, height, color) {
	for (let row = y; row < y + height; row++) {
		for (let column = x; column < x + width; column++) sheet.set(color, (row * sheetWidth + column) * 3);
	}
}

function write(sheet, sheetWidth, x, y, text) {
	[...text].forEach((char, index) => {
		const glyph = GLYPHS[char] ?? GLYPHS[' '];
		glyph.forEach((line, row) => {
			[...line].forEach((bit, column) => {
				if (bit !== '1') return;
				const left = x + index * GLYPH_ADVANCE + column * GLYPH_SCALE;
				fill(sheet, sheetWidth, left, y + row * GLYPH_SCALE, GLYPH_SCALE, GLYPH_SCALE, [0, 0, 0]);
			});
		});
	});
}

export function frameLabel(frame, start) {
	return `${frame.number}  ${Math.round((frame.time - start) * 1000)} ms`;
}

export function drawSheets({ frames, width, height }, options = {}) {
	const { cols, rows } = { ...SHEET_DEFAULTS, ...options };
	const start = frames[0]?.time ?? 0;
	const sheets = [];
	for (let first = 0; first < frames.length; first += cols * rows) {
		const tiles = frames.slice(first, first + cols * rows);
		const sheetWidth = cols * (width + GAP) + GAP;
		const sheetHeight = Math.ceil(tiles.length / cols) * (height + LABEL_HEIGHT + GAP) + GAP;
		const sheet = Buffer.alloc(sheetWidth * sheetHeight * 3);
		fill(sheet, sheetWidth, 0, 0, sheetWidth, sheetHeight, BACKGROUND);
		tiles.forEach((frame, index) => {
			const x = GAP + (index % cols) * (width + GAP);
			const y = GAP + Math.floor(index / cols) * (height + LABEL_HEIGHT + GAP);
			fill(sheet, sheetWidth, x, y, width, LABEL_HEIGHT, LABEL);
			write(
				sheet,
				sheetWidth,
				x + 4,
				y + 3,
				frameLabel(frame, start).slice(0, Math.floor((width - 8) / GLYPH_ADVANCE)),
			);
			for (let row = 0; row < height; row++) {
				frame.rgb.copy(sheet, ((y + LABEL_HEIGHT + row) * sheetWidth + x) * 3, row * width * 3, (row + 1) * width * 3);
			}
		});
		sheets.push({ width: sheetWidth, height: sheetHeight, rgb: sheet });
	}
	return sheets;
}

export function writeFrameSheets(video, directory, name, options = {}) {
	const read = readFrames(video, options);
	if (read.missing) return { missing: true, files: [], total: 0, shown: [] };
	mkdirSync(directory, { recursive: true });
	const files = drawSheets(read, options).map((sheet, index) => {
		const file = path.join(directory, `${name}.sheet-${index + 1}.png`);
		writeFileSync(file, encodePng(sheet.width, sheet.height, sheet.rgb));
		return file;
	});
	return { missing: false, files, total: read.total, shown: read.frames.map((frame) => frame.number) };
}
