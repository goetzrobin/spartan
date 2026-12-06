interface BrnPageState {
	scrollLocks: number;
	overflow: string;
	inert: Map<Element, number>;
}

const pages = new WeakMap<Document, BrnPageState>();

function pageState(document: Document): BrnPageState {
	let state = pages.get(document);
	if (state === undefined) {
		state = { scrollLocks: 0, overflow: '', inert: new Map() };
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

function outside(body: HTMLElement, keep: readonly Element[]): Element[] {
	const kept = new Set<Element>(keep);
	const open = new Set<Element>();
	for (const element of keep) {
		for (let parent = element.parentElement; parent !== null && parent !== body; parent = parent.parentElement) {
			open.add(parent);
		}
	}
	const found: Element[] = [];
	const walk = (parent: Element) => {
		for (const child of Array.from(parent.children)) {
			if (kept.has(child)) continue;
			if (open.has(child)) walk(child);
			else found.push(child);
		}
	};
	walk(body);
	return found;
}

export function brnMakeInert(document: Document, keep: readonly Element[]): Element[] {
	const state = pageState(document);
	const live = Array.from(document.body.querySelectorAll('[aria-live]'));
	const made = outside(document.body, [...keep, ...live]).filter(
		(element) => state.inert.has(element) || !element.hasAttribute('inert'),
	);
	for (const element of made) {
		state.inert.set(element, (state.inert.get(element) ?? 0) + 1);
		element.setAttribute('inert', '');
	}
	return made;
}

export function brnRestoreInert(document: Document, made: readonly Element[]): void {
	const state = pageState(document);
	for (const element of made) {
		const count = (state.inert.get(element) ?? 1) - 1;
		if (count > 0) {
			state.inert.set(element, count);
			continue;
		}
		state.inert.delete(element);
		element.removeAttribute('inert');
	}
}
