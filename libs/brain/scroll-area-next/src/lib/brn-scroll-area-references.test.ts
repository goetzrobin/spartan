import type {} from '@vitest/browser-playwright';
import { cdp } from 'vitest/browser';

const SHELF = '__brnReferenceWalk';
const NOT_OURS = new Set(['_host', '[[Prototype]]', '[[FunctionLocation]]', '__proto__']);
const OPEN_SCOPE = /^(Closure|Block|Catch)/;
const ZONE_JS_SCOPE = /^(_microTaskQueue|Zone\d*|api)$/;
const MOST_STEPS = 40;

type Verdict = 'wanted' | 'open' | 'closed';

interface Shelf {
	readonly roots: readonly unknown[];
	readonly judge: (...found: readonly unknown[]) => readonly Verdict[];
}

interface Place {
	readonly objectId: string;
	readonly path: string;
}

interface Remote {
	readonly name: string;
	readonly value?: { readonly objectId?: string; readonly description?: string } | undefined;
	readonly get?: { readonly objectId?: string } | undefined;
}

function inZone(value: object): boolean {
	const zone: unknown = Reflect.get(globalThis, 'Zone');
	return typeof zone === 'function' && value instanceof zone;
}

function shelve(roots: readonly unknown[], wanted: readonly object[]): Shelf {
	const seen = new WeakSet<object>();
	return {
		roots,
		judge: (...found) =>
			found.map((value) => {
				if (typeof value !== 'object' && typeof value !== 'function') return 'closed';
				if (value === null) return 'closed';
				if (wanted.includes(value)) return 'wanted';
				if (seen.has(value) || value instanceof Node || value === globalThis || inZone(value)) return 'closed';
				seen.add(value);
				return 'open';
			}),
	};
}

async function partsOf(place: Place): Promise<readonly Place[]> {
	const {
		result,
		internalProperties = [],
		privateProperties = [],
	} = await cdp().send('Runtime.getProperties', {
		objectId: place.objectId,
		ownProperties: true,
	});
	const all: readonly Remote[] = [...result, ...internalProperties, ...privateProperties];
	if (/\[\[Scopes\]\] > \d+$/.test(place.path) && all.some(({ name }) => ZONE_JS_SCOPE.test(name))) return [];
	return all.flatMap(({ name, value, get }) => {
		if (NOT_OURS.has(name)) return [];
		if (place.path.endsWith('[[Scopes]]') && !OPEN_SCOPE.test(value?.description ?? '')) return [];
		return [value, get].flatMap((held) =>
			held?.objectId === undefined ? [] : [{ objectId: held.objectId, path: `${place.path} > ${name}` }],
		);
	});
}

async function judged(shelf: string, places: readonly Place[]): Promise<readonly Verdict[]> {
	const { result } = await cdp().send('Runtime.callFunctionOn', {
		objectId: shelf,
		functionDeclaration: 'function (...found) { return this.judge(...found); }',
		arguments: places.map(({ objectId }) => ({ objectId })),
		returnByValue: true,
	});
	return result.value;
}

async function search(shelf: string, places: readonly Place[], steps: number): Promise<readonly string[]> {
	if (places.length === 0) return [];
	if (steps === 0) throw new Error(`The walk did not end within ${MOST_STEPS} steps, at ${places[0]?.path}.`);
	const verdicts = await judged(shelf, places);
	const found = places.filter((_, index) => verdicts[index] === 'wanted').map(({ path }) => path);
	const open = places.filter((_, index) => verdicts[index] === 'open');
	const next = (await Promise.all(open.map(partsOf))).flat();
	return [...found, ...(await search(shelf, next, steps - 1))];
}

export async function pathsTo(wanted: readonly object[], roots: Readonly<Record<string, unknown>>) {
	Reflect.set(globalThis, SHELF, shelve(Object.values(roots), wanted));
	try {
		const shelf = await cdp().send('Runtime.evaluate', {
			expression: `Array.from({ length: frames.length }, (_, index) => frames[index]).find((frame) => frame.${SHELF}).${SHELF}`,
		});
		const list = await cdp().send('Runtime.callFunctionOn', {
			objectId: shelf.result.objectId,
			functionDeclaration: 'function () { return this.roots; }',
		});
		const names = Object.keys(roots);
		const places = (await partsOf({ objectId: list.result.objectId ?? '', path: '' })).map((place) => ({
			...place,
			path: names[Number(place.path.slice(3))] ?? place.path,
		}));
		return await search(shelf.result.objectId ?? '', places, MOST_STEPS);
	} finally {
		Reflect.deleteProperty(globalThis, SHELF);
	}
}
