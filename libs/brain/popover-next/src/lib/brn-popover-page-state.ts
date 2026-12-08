interface BrnPageState {
	scrollLocks: number;
	overflow: string;
	inert: Map<Element, number>;
	lifted: Map<Element, number>;
}

const pages = new WeakMap<Document, BrnPageState>();

function pageState(document: Document): BrnPageState {
	let state = pages.get(document);
	if (state === undefined) {
		state = { scrollLocks: 0, overflow: '', inert: new Map(), lifted: new Map() };
		pages.set(document, state);
	}
	return state;
}

export function brnLockPageScroll(document: Document): void {
	const state = pageState(document);
	const root = document.documentElement;
	if (state.scrollLocks === 0) {
		state.overflow = root.style.overflow;
		root.style.overflow = 'hidden';
	}
	state.scrollLocks++;
}

export function brnUnlockPageScroll(document: Document): void {
	const state = pageState(document);
	state.scrollLocks--;
	if (state.scrollLocks === 0) document.documentElement.style.overflow = state.overflow;
}

function parentOf(element: Element): Element | null {
	if (element.parentElement !== null) return element.parentElement;
	const root = element.getRootNode();
	return root instanceof ShadowRoot ? root.host : null;
}

function shadowBetween(child: Element, parent: Element): ShadowRoot | null {
	const root = child.getRootNode();
	return root instanceof ShadowRoot && root.host === parent ? root : null;
}

function ancestorsOf(keep: readonly Element[], body: HTMLElement): Map<Element, ShadowRoot | null> {
	const open = new Map<Element, ShadowRoot | null>();
	for (const element of keep) {
		let child = element;
		let parent = parentOf(element);
		while (parent !== null && parent !== body) {
			open.set(parent, open.get(parent) ?? shadowBetween(child, parent));
			child = parent;
			parent = parentOf(parent);
		}
	}
	return open;
}

function outside(
	body: HTMLElement,
	keep: readonly Element[],
	open: ReadonlyMap<Element, ShadowRoot | null>,
): Element[] {
	const kept = new Set<Element>(keep);
	const found: Element[] = [];
	const walk = (parent: Element) => {
		const shadow = open.get(parent) ?? null;
		const children = shadow === null ? Array.from(parent.children) : Array.from(shadow.children);
		for (const child of children) {
			if (kept.has(child)) continue;
			if (open.has(child)) walk(child);
			else found.push(child);
		}
	};
	walk(body);
	return found;
}

export interface BrnInertMarks {
	readonly made: readonly Element[];
	readonly lifted: readonly Element[];
}

export const BRN_NO_INERT_MARKS: BrnInertMarks = { made: [], lifted: [] };

function count(counts: Map<Element, number>, element: Element, step: 1 | -1): void {
	const next = (counts.get(element) ?? 0) + step;
	if (next > 0) counts.set(element, next);
	else counts.delete(element);
}

function syncInert(state: BrnPageState, element: Element): void {
	if (state.inert.has(element) && !state.lifted.has(element)) element.setAttribute('inert', '');
	else element.removeAttribute('inert');
}

export function brnMakeInert(document: Document, keep: readonly Element[]): BrnInertMarks {
	const state = pageState(document);
	const live = Array.from(document.body.querySelectorAll('[aria-live]'));
	const open = ancestorsOf([...keep, ...live], document.body);
	const made = outside(document.body, [...keep, ...live], open).filter(
		(element) => state.inert.has(element) || !element.hasAttribute('inert'),
	);
	const lifted = [...open.keys()].filter((element) => state.inert.has(element));
	for (const element of made) count(state.inert, element, 1);
	for (const element of lifted) count(state.lifted, element, 1);
	for (const element of [...made, ...lifted]) syncInert(state, element);
	return { made, lifted };
}

export function brnRestoreInert(document: Document, marks: BrnInertMarks): void {
	const state = pageState(document);
	for (const element of marks.made) count(state.inert, element, -1);
	for (const element of marks.lifted) count(state.lifted, element, -1);
	for (const element of [...marks.made, ...marks.lifted]) syncInert(state, element);
}
