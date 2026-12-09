import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnAvatarEvent, BrnAvatarState } from './brn-avatar-model';
import { brnAvatarEntranceFrameEnded, nextBrnAvatarState } from './brn-avatar-steps';

type Image = string;
type Row = 'idle' | 'loading' | 'loaded/starting' | 'loaded/settled' | 'error';
type ColumnName =
	| 'image-mounted/pending'
	| 'image-mounted/decoded'
	| 'image-mounted/broken'
	| 'image-source-changed/pending'
	| 'image-source-changed/decoded'
	| 'image-source-changed/broken'
	| 'image-loaded'
	| 'image-failed'
	| 'image-removed'
	| 'image-mounted/pending/other-image'
	| 'image-mounted/decoded/other-image'
	| 'image-mounted/broken/other-image'
	| 'image-source-changed/pending/other-image'
	| 'image-source-changed/decoded/other-image'
	| 'image-source-changed/broken/other-image'
	| 'image-loaded/other-image'
	| 'image-failed/other-image'
	| 'image-removed/other-image'
	| 'entrance-rendered'
	| 'entrance-frame-elapsed';

const IMAGE: Image = 'img';
const OTHER_IMAGE: Image = 'other';

const starts: Record<Row, BrnAvatarState<Image>> = {
	idle: { kind: 'idle' },
	loading: { kind: 'loading', image: IMAGE },
	'loaded/starting': { kind: 'loaded', image: IMAGE, entrance: 'starting' },
	'loaded/settled': { kind: 'loaded', image: IMAGE, entrance: 'settled' },
	error: { kind: 'error', image: IMAGE },
};

const columns: Record<ColumnName, BrnAvatarEvent<Image>> = {
	'image-mounted/pending': { type: 'image-mounted', image: IMAGE, reading: 'pending' },
	'image-mounted/decoded': { type: 'image-mounted', image: IMAGE, reading: 'decoded' },
	'image-mounted/broken': { type: 'image-mounted', image: IMAGE, reading: 'broken' },
	'image-source-changed/pending': { type: 'image-source-changed', image: IMAGE, reading: 'pending' },
	'image-source-changed/decoded': { type: 'image-source-changed', image: IMAGE, reading: 'decoded' },
	'image-source-changed/broken': { type: 'image-source-changed', image: IMAGE, reading: 'broken' },
	'image-loaded': { type: 'image-loaded', image: IMAGE },
	'image-failed': { type: 'image-failed', image: IMAGE },
	'image-removed': { type: 'image-removed', image: IMAGE },
	'image-mounted/pending/other-image': { type: 'image-mounted', image: OTHER_IMAGE, reading: 'pending' },
	'image-mounted/decoded/other-image': { type: 'image-mounted', image: OTHER_IMAGE, reading: 'decoded' },
	'image-mounted/broken/other-image': { type: 'image-mounted', image: OTHER_IMAGE, reading: 'broken' },
	'image-source-changed/pending/other-image': { type: 'image-source-changed', image: OTHER_IMAGE, reading: 'pending' },
	'image-source-changed/decoded/other-image': { type: 'image-source-changed', image: OTHER_IMAGE, reading: 'decoded' },
	'image-source-changed/broken/other-image': { type: 'image-source-changed', image: OTHER_IMAGE, reading: 'broken' },
	'image-loaded/other-image': { type: 'image-loaded', image: OTHER_IMAGE },
	'image-failed/other-image': { type: 'image-failed', image: OTHER_IMAGE },
	'image-removed/other-image': { type: 'image-removed', image: OTHER_IMAGE },
	'entrance-rendered': { type: 'entrance-rendered' },
	'entrance-frame-elapsed': { type: 'entrance-frame-elapsed' },
};

const REPORT_LOADING = '{"type":"report-status","image":"img","status":"loading"}';
const REPORT_LOADING_OTHER = '{"type":"report-status","image":"other","status":"loading"}';
const REPORT_LOADED = '{"type":"report-status","image":"img","status":"loaded"}';
const REPORT_LOADED_OTHER = '{"type":"report-status","image":"other","status":"loaded"}';
const REPORT_ERROR = '{"type":"report-status","image":"img","status":"error"}';
const REPORT_ERROR_OTHER = '{"type":"report-status","image":"other","status":"error"}';
const AWAIT_RENDER = '{"type":"await-entrance-render"}';
const AWAIT_FRAME = '{"type":"await-entrance-frame"}';
const CANCEL_FRAME = '{"type":"cancel-entrance-frame"}';

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		'image-mounted/pending': `loading | [${REPORT_LOADING}]`,
		'image-mounted/decoded': `loaded/settled | [${REPORT_LOADED}]`,
		'image-mounted/broken': `error | [${REPORT_ERROR}]`,
		'image-source-changed/pending': `loading | [${REPORT_LOADING}]`,
		'image-source-changed/decoded': `loaded/starting | [${REPORT_LOADED},${AWAIT_RENDER}]`,
		'image-source-changed/broken': `error | [${REPORT_ERROR}]`,
		'image-loaded': `loaded/starting | [${REPORT_LOADED},${AWAIT_RENDER}]`,
		'image-failed': `error | [${REPORT_ERROR}]`,
		'image-removed': 'idle | []',
		'image-mounted/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-mounted/decoded/other-image': `loaded/settled@other | [${REPORT_LOADED_OTHER}]`,
		'image-mounted/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-source-changed/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-source-changed/decoded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-source-changed/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-loaded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-failed/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-removed/other-image': 'idle | []',
		'entrance-rendered': 'idle | []',
		'entrance-frame-elapsed': 'idle | []',
	},
	loading: {
		'image-mounted/pending': 'loading | []',
		'image-mounted/decoded': `loaded/settled | [${REPORT_LOADED}]`,
		'image-mounted/broken': `error | [${REPORT_ERROR}]`,
		'image-source-changed/pending': 'loading | []',
		'image-source-changed/decoded': `loaded/starting | [${REPORT_LOADED},${AWAIT_RENDER}]`,
		'image-source-changed/broken': `error | [${REPORT_ERROR}]`,
		'image-loaded': `loaded/starting | [${REPORT_LOADED},${AWAIT_RENDER}]`,
		'image-failed': `error | [${REPORT_ERROR}]`,
		'image-removed': 'idle | []',
		'image-mounted/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-mounted/decoded/other-image': `loaded/settled@other | [${REPORT_LOADED_OTHER}]`,
		'image-mounted/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-source-changed/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-source-changed/decoded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-source-changed/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-loaded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-failed/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-removed/other-image': 'loading | []',
		'entrance-rendered': 'loading | []',
		'entrance-frame-elapsed': 'loading | []',
	},
	'loaded/starting': {
		'image-mounted/pending': `loading | [${CANCEL_FRAME},${REPORT_LOADING}]`,
		'image-mounted/decoded': 'loaded/starting | []',
		'image-mounted/broken': `error | [${CANCEL_FRAME},${REPORT_ERROR}]`,
		'image-source-changed/pending': `loading | [${CANCEL_FRAME},${REPORT_LOADING}]`,
		'image-source-changed/decoded': 'loaded/starting | []',
		'image-source-changed/broken': `error | [${CANCEL_FRAME},${REPORT_ERROR}]`,
		'image-loaded': 'loaded/starting | []',
		'image-failed': `error | [${CANCEL_FRAME},${REPORT_ERROR}]`,
		'image-removed': `idle | [${CANCEL_FRAME}]`,
		'image-mounted/pending/other-image': `loading@other | [${CANCEL_FRAME},${REPORT_LOADING_OTHER}]`,
		'image-mounted/decoded/other-image': `loaded/settled@other | [${CANCEL_FRAME},${REPORT_LOADED_OTHER}]`,
		'image-mounted/broken/other-image': `error@other | [${CANCEL_FRAME},${REPORT_ERROR_OTHER}]`,
		'image-source-changed/pending/other-image': `loading@other | [${CANCEL_FRAME},${REPORT_LOADING_OTHER}]`,
		'image-source-changed/decoded/other-image': `loaded/starting@other | [${CANCEL_FRAME},${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-source-changed/broken/other-image': `error@other | [${CANCEL_FRAME},${REPORT_ERROR_OTHER}]`,
		'image-loaded/other-image': `loaded/starting@other | [${CANCEL_FRAME},${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-failed/other-image': `error@other | [${CANCEL_FRAME},${REPORT_ERROR_OTHER}]`,
		'image-removed/other-image': 'loaded/starting | []',
		'entrance-rendered': `loaded/starting | [${CANCEL_FRAME},${AWAIT_FRAME}]`,
		'entrance-frame-elapsed': 'loaded/settled | []',
	},
	'loaded/settled': {
		'image-mounted/pending': `loading | [${REPORT_LOADING}]`,
		'image-mounted/decoded': 'loaded/settled | []',
		'image-mounted/broken': `error | [${REPORT_ERROR}]`,
		'image-source-changed/pending': `loading | [${REPORT_LOADING}]`,
		'image-source-changed/decoded': 'loaded/settled | []',
		'image-source-changed/broken': `error | [${REPORT_ERROR}]`,
		'image-loaded': 'loaded/settled | []',
		'image-failed': `error | [${REPORT_ERROR}]`,
		'image-removed': 'idle | []',
		'image-mounted/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-mounted/decoded/other-image': `loaded/settled@other | [${REPORT_LOADED_OTHER}]`,
		'image-mounted/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-source-changed/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-source-changed/decoded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-source-changed/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-loaded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-failed/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-removed/other-image': 'loaded/settled | []',
		'entrance-rendered': 'loaded/settled | []',
		'entrance-frame-elapsed': 'loaded/settled | []',
	},
	error: {
		'image-mounted/pending': `loading | [${REPORT_LOADING}]`,
		'image-mounted/decoded': `loaded/settled | [${REPORT_LOADED}]`,
		'image-mounted/broken': 'error | []',
		'image-source-changed/pending': `loading | [${REPORT_LOADING}]`,
		'image-source-changed/decoded': `loaded/starting | [${REPORT_LOADED},${AWAIT_RENDER}]`,
		'image-source-changed/broken': 'error | []',
		'image-loaded': `loaded/starting | [${REPORT_LOADED},${AWAIT_RENDER}]`,
		'image-failed': 'error | []',
		'image-removed': 'idle | []',
		'image-mounted/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-mounted/decoded/other-image': `loaded/settled@other | [${REPORT_LOADED_OTHER}]`,
		'image-mounted/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-source-changed/pending/other-image': `loading@other | [${REPORT_LOADING_OTHER}]`,
		'image-source-changed/decoded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-source-changed/broken/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-loaded/other-image': `loaded/starting@other | [${REPORT_LOADED_OTHER},${AWAIT_RENDER}]`,
		'image-failed/other-image': `error@other | [${REPORT_ERROR_OTHER}]`,
		'image-removed/other-image': 'error | []',
		'entrance-rendered': 'error | []',
		'entrance-frame-elapsed': 'error | []',
	},
};

function rowOf(state: BrnAvatarState<Image>): Row {
	switch (state.kind) {
		case 'idle':
		case 'loading':
		case 'error': {
			return state.kind;
		}
		case 'loaded': {
			return `loaded/${state.entrance}`;
		}
	}
}

function ownerOf(state: BrnAvatarState<Image>): string {
	switch (state.kind) {
		case 'idle': {
			return '';
		}
		case 'loading':
		case 'loaded':
		case 'error': {
			return state.image === IMAGE ? '' : `@${state.image}`;
		}
	}
}

function outcomeOf(row: Row, column: ColumnName): string {
	const step = nextBrnAvatarState(starts[row], columns[column]);
	return `${rowOf(step.state)}${ownerOf(step.state)} | ${JSON.stringify(step.commands)}`;
}

function declared(modelSource: string, union: string, discriminant: string): string[] {
	const start = modelSource.indexOf(`export type ${union}`);
	if (start === -1) throw new Error(`${union} is not declared in brn-avatar-model.ts`);
	const end = modelSource.indexOf('\n\n', start);
	const block = modelSource.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function members(modelSource: string, union: string): string[] {
	const start = modelSource.indexOf(`export type ${union} =`);
	if (start === -1) throw new Error(`${union} is not declared in brn-avatar-model.ts`);
	const end = modelSource.indexOf(';', start);
	return [...modelSource.slice(start, end).matchAll(/'([^']+)'/g)].map((match) => match[1] ?? '').sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

describe('avatar transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let entrances: string[] = [];
		let readings: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds, entrances, readings and event types', async () => {
			const source = await commands.readFile('avatar-next/src/lib/model/brn-avatar-model.ts');
			stateKinds = declared(source, 'BrnAvatarState', 'kind');
			entrances = members(source, 'BrnAvatarEntrance');
			readings = members(source, 'BrnAvatarImageReading');
			eventTypes = declared(source, 'BrnAvatarEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, and for loaded with every entrance', () => {
			const rows = Object.keys(table);
			const expected = stateKinds.flatMap((kind) =>
				kind === 'loaded' ? entrances.map((entrance) => `loaded/${entrance}`) : [kind],
			);
			expect(stateKinds).toEqual(['error', 'idle', 'loaded', 'loading']);
			expect([...rows].sort()).toEqual([...expected].sort());
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, one per reading and per image where the event carries one, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, event]) => [column, event.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const type of ['image-mounted', 'image-source-changed']) {
				for (const reading of readings) {
					expect(Object.keys(columns)).toContain(`${type}/${reading}`);
					expect(Object.keys(columns)).toContain(`${type}/${reading}/other-image`);
				}
			}
			for (const type of ['image-loaded', 'image-failed', 'image-removed']) {
				expect(Object.keys(columns)).toContain(`${type}/other-image`);
			}
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('avatar status reports', () => {
	test('a cached image that is decoded when it mounts reports loaded only, never loading [av-18]', () => {
		const mounted = nextBrnAvatarState<Image>({ kind: 'idle' }, columns['image-mounted/decoded']);
		expect(mounted.commands).toEqual([{ type: 'report-status', image: IMAGE, status: 'loaded' }]);
		const broken = nextBrnAvatarState<Image>({ kind: 'idle' }, columns['image-mounted/broken']);
		expect(broken.commands).toEqual([{ type: 'report-status', image: IMAGE, status: 'error' }]);
	});

	test('removing the image goes back to idle without a report [ng-av-2]', () => {
		for (const row of Object.keys(starts) as Row[]) {
			const removed = nextBrnAvatarState<Image>(starts[row], columns['image-removed']);
			expect(removed.state).toEqual({ kind: 'idle' });
			expect(removed.commands.filter((command) => command.type === 'report-status')).toEqual([]);
		}
	});

	test('removing an image the status does not belong to changes nothing [ng-av-9]', () => {
		for (const row of Object.keys(starts) as Row[]) {
			const removed = nextBrnAvatarState<Image>(starts[row], columns['image-removed/other-image']);
			expect(removed.state).toBe(starts[row]);
			expect(removed.commands).toEqual([]);
		}
	});

	test('the status follows the image that reported last, and the report goes to that image [ng-av-9]', () => {
		const other = nextBrnAvatarState<Image>(starts['loaded/settled'], columns['image-loaded/other-image']);
		expect(other.state).toEqual({ kind: 'loaded', image: OTHER_IMAGE, entrance: 'starting' });
		expect(other.commands).toEqual([
			{ type: 'report-status', image: OTHER_IMAGE, status: 'loaded' },
			{ type: 'await-entrance-render' },
		]);
	});

	test('the entrance waits for the render that writes the starting style, then for one frame [av-40]', () => {
		const loaded = nextBrnAvatarState<Image>(starts.loading, columns['image-loaded']);
		expect(loaded.commands.map((command) => command.type)).toEqual(['report-status', 'await-entrance-render']);
		const rendered = nextBrnAvatarState<Image>(loaded.state, columns['entrance-rendered']);
		expect(rendered.state).toBe(loaded.state);
		expect(rendered.commands.map((command) => command.type)).toEqual(['cancel-entrance-frame', 'await-entrance-frame']);
		const painted = nextBrnAvatarState<Image>(rendered.state, columns['entrance-frame-elapsed']);
		expect(painted.state).toEqual({ kind: 'loaded', image: IMAGE, entrance: 'settled' });
	});

	test('settles at once when no frame can be awaited: a refused entrance frame settles the entrance', () => {
		expect(brnAvatarEntranceFrameEnded<Image>('refused')).toEqual(columns['entrance-frame-elapsed']);
		expect(brnAvatarEntranceFrameEnded<Image>('completed')).toEqual(columns['entrance-frame-elapsed']);
		const loaded = nextBrnAvatarState<Image>(starts.loading, columns['image-loaded']);
		const rendered = nextBrnAvatarState<Image>(loaded.state, columns['entrance-rendered']);
		const refused = nextBrnAvatarState<Image>(rendered.state, brnAvatarEntranceFrameEnded<Image>('refused'));
		expect(refused.state).toEqual({ kind: 'loaded', image: IMAGE, entrance: 'settled' });
	});
});
