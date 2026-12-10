export interface BrnInertLayer {
	readonly depth: number;
	readonly outside: readonly Element[];
}

interface BrnInertBlock {
	readonly owner: object;
	readonly outside: readonly Element[];
	readonly depth: () => number;
}

interface BrnOverflowStyle {
	readonly overflowX: string;
	readonly overflowY: string;
}

type BrnPageScroll =
	| { readonly kind: 'free' }
	| { readonly kind: 'waiting'; readonly observer: MutationObserver }
	| { readonly kind: 'locked'; readonly saved: BrnOverflowStyle };

interface BrnPageState {
	scrollLocks: number;
	scroll: BrnPageScroll;
	readonly blocks: BrnInertBlock[];
	marked: ReadonlySet<Element>;
}

const SCROLLS = /auto|scroll|overlay|hidden|clip/;
const SCROLL_LOCKED = /hidden|clip/;

const pages = new WeakMap<Document, BrnPageState>();

function pageState(document: Document): BrnPageState {
	let state = pages.get(document);
	if (state === undefined) {
		state = { scrollLocks: 0, scroll: { kind: 'free' }, blocks: [], marked: new Set() };
		pages.set(document, state);
	}
	return state;
}

function viewportScroller(view: Window, document: Document): HTMLElement {
	const html = document.documentElement;
	const style = view.getComputedStyle(html);
	return SCROLLS.test(style.overflow + style.overflowX + style.overflowY) ? html : document.body;
}

function pageScrollLocked(view: Window, document: Document): boolean {
	return SCROLL_LOCKED.test(view.getComputedStyle(viewportScroller(view, document)).overflowY);
}

function lockNow(document: Document, state: BrnPageState): void {
	const { style } = document.documentElement;
	state.scroll = { kind: 'locked', saved: { overflowX: style.overflowX, overflowY: style.overflowY } };
	style.overflowX = 'hidden';
	style.overflowY = 'hidden';
}

function takeOver(document: Document, state: BrnPageState): void {
	const view = document.defaultView;
	if (view === null || !pageScrollLocked(view, document)) {
		lockNow(document, state);
		return;
	}
	const observer = new view.MutationObserver(() => {
		if (state.scroll.kind !== 'waiting' || pageScrollLocked(view, document)) return;
		observer.disconnect();
		lockNow(document, state);
	});
	observer.observe(document.documentElement, { attributes: true });
	observer.observe(document.body, { attributes: true });
	state.scroll = { kind: 'waiting', observer };
}

function release(document: Document, scroll: BrnPageScroll): void {
	switch (scroll.kind) {
		case 'free': {
			return;
		}
		case 'waiting': {
			scroll.observer.disconnect();
			return;
		}
		case 'locked': {
			Object.assign(document.documentElement.style, scroll.saved);
			return;
		}
	}
}

export function brnLockPageScroll(document: Document): void {
	const state = pageState(document);
	if (state.scrollLocks === 0) takeOver(document, state);
	state.scrollLocks++;
}

export function brnUnlockPageScroll(document: Document): void {
	const state = pageState(document);
	state.scrollLocks--;
	if (state.scrollLocks !== 0) return;
	release(document, state.scroll);
	state.scroll = { kind: 'free' };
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
