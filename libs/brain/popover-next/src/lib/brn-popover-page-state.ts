export interface BrnInertLayer {
	readonly depth: number;
	readonly outside: readonly Element[];
}

interface BrnInertBlock {
	readonly owner: object;
	readonly outside: readonly Element[];
	readonly depth: () => number;
}

interface BrnPageState {
	scrollLocks: number;
	overflow: string;
	readonly blocks: BrnInertBlock[];
	marked: ReadonlySet<Element>;
}

const pages = new WeakMap<Document, BrnPageState>();

function pageState(document: Document): BrnPageState {
	let state = pages.get(document);
	if (state === undefined) {
		state = { scrollLocks: 0, overflow: '', blocks: [], marked: new Set() };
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

export function brnInertWanted(layers: readonly BrnInertLayer[]): ReadonlySet<Element> {
	const top = layers.reduce<BrnInertLayer | null>(
		(best, layer) => (best === null || layer.depth >= best.depth ? layer : best),
		null,
	);
	return new Set(top === null ? [] : top.outside);
}

function syncInert(state: BrnPageState): void {
	const wanted = brnInertWanted(state.blocks.map((block) => ({ depth: block.depth(), outside: block.outside })));
	for (const element of state.marked) {
		if (!wanted.has(element)) element.removeAttribute('inert');
	}
	for (const element of wanted) element.setAttribute('inert', '');
	state.marked = wanted;
}

export function brnBlockOutside(
	document: Document,
	owner: object,
	keep: readonly Element[],
	depth: () => number,
): void {
	const state = pageState(document);
	if (state.blocks.some((block) => block.owner === owner)) return;
	const kept = [...keep, ...Array.from(document.body.querySelectorAll('[aria-live]'))];
	const outsideNow = outside(document.body, kept, ancestorsOf(kept, document.body)).filter(
		(element) => state.marked.has(element) || !element.hasAttribute('inert'),
	);
	state.blocks.push({ owner, outside: outsideNow, depth });
	syncInert(state);
}

export function brnUnblockOutside(document: Document, owner: object): void {
	const state = pageState(document);
	const index = state.blocks.findIndex((block) => block.owner === owner);
	if (index === -1) return;
	state.blocks.splice(index, 1);
	syncInert(state);
}
