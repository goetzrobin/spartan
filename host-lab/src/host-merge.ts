import { ENVIRONMENT_INITIALIZER, inject, NgZone, RendererFactory2 } from '@angular/core';

/**
 * PROTOTYPE. No work in a directive constructor, and no effect.
 *  - fixed classes: `host: { class: '...' + MARK }`. Angular concatenates host directives, directives and the
 *    template class once per template position, and writes the string with one `setAttribute`. We merge there.
 *  - changing classes: `host: { '[attr.brn-class]': 'cls()' }`. A normal host binding that Angular evaluates after
 *    the inputs are set. It reaches the renderer as one string, and never becomes a DOM attribute.
 */
/** Ends the component part of the class string: what follows the last one is the consumer's. */
export const MARK = ' ~hlm';
const SOURCE = 'brn-class';
/** Not whitespace: Angular's class parser keeps the whole text as one class name, so it arrives in one call and in order. */
export const SEP = '\uE000';
export const packed = (text: string) => SEP + text.trim().split(/\s+/).join(SEP);
const unpacked = (name: string) => name.slice(1).replaceAll(SEP, ' ');
type Merge = (...inputs: any[]) => string;
interface Rec {
	el: Element | null; // null: shared by every element with the same static string
	/** Classes of the directives' host metadata */
	fixed: string;
	base: string;
	wanted: Set<string> | null;
	sources: Map<string, string> | null;
	source: string;
	written: string;
	dirty: boolean;
}
const REC = Symbol('rec');
type Managed = Element & { [REC]?: Rec };
const tokens = (text: string) => text.split(/\s+/).filter(Boolean);

export function provideHostMerge(merge: Merge) {
	return {
		provide: ENVIRONMENT_INITIALIZER,
		multi: true,
		useValue: () => install(merge, inject(RendererFactory2), inject(NgZone)),
	};
}

const statics = new Map<string, Rec | null>();
const cache = new Map<string, Map<string, string>>();
let mergeFn: Merge;
let depth = 0;
let dirty: Rec[] = [];
let observer: MutationObserver | null = null;
const patched = new WeakSet<object>();

function merged(source: string, base: string): string {
	let byBase = cache.get(source);
	if (byBase === undefined) cache.set(source, (byBase = new Map()));
	let value = byBase.get(base);
	if (value === undefined) byBase.set(base, (value = mergeFn([source, base])));
	return value;
}

function staticRec(value: string): Rec | null {
	const all = tokens(value);
	const mark = MARK.trim();
	const end = all.lastIndexOf(mark);
	if (end === -1) return null;
	const fixed = all
		.slice(0, end)
		.filter((name) => name !== mark)
		.join(' ');
	const base = all.slice(end + 1).join(' ');
	return {
		el: null,
		fixed,
		base,
		wanted: null,
		sources: null,
		source: fixed,
		written: merged(fixed, base),
		dirty: false,
	};
}

function own(el: Managed, rec: Rec): Rec {
	if (rec.el !== null) return rec;
	return (el[REC] = { ...rec, el });
}

function adopt(rec: Rec): void {
	const current = rec.el!.getAttribute('class') ?? '';
	if (current === rec.written) return;
	const before = new Set(tokens(rec.written));
	const now = tokens(current);
	const wanted = (rec.wanted ??= new Set(tokens(rec.base)));
	const added = now.filter((name) => !before.has(name));
	if (before.size > 0 && added.length === now.length) wanted.clear();
	else for (const name of before) if (!now.includes(name)) wanted.delete(name);
	for (const name of added) wanted.add(name);
	rec.written = current;
}

function write(rec: Rec): void {
	rec.dirty = false;
	const next = merged(rec.source, rec.wanted === null ? rec.base : [...rec.wanted].join(' '));
	if (next === rec.written) return;
	rec.el!.setAttribute('class', next);
	rec.written = next;
}

function touch(rec: Rec): void {
	if (depth === 0) write(rec);
	else if (!rec.dirty) {
		rec.dirty = true;
		dirty.push(rec);
	}
}

function setSource(el: Managed, name: string, value: string): void {
	let rec = el[REC];
	if (rec === undefined) {
		const written = el.getAttribute('class') ?? '';
		const from = tokens(value);
		// Server-rendered: the attribute already holds the classes of this source
		const base = tokens(written)
			.filter((token) => !from.includes(token))
			.join(' ');
		rec = el[REC] = { el, fixed: '', base, wanted: null, sources: null, source: '', written, dirty: false };
	} else {
		rec = own(el, rec);
		adopt(rec);
	}
	if (name === SOURCE && rec.fixed === '') rec.source = value;
	else {
		(rec.sources ??= new Map()).set(name, value);
		rec.source = [rec.fixed, ...rec.sources.values()].join(' ');
	}
	touch(rec);
}

function install(merge: Merge, factory: RendererFactory2, zone: NgZone): void {
	mergeFn = merge;
	if (!patched.has(factory)) {
		patched.add(factory);
		const { begin, end } = factory;
		factory.begin = function (this: any) {
			depth++;
			begin?.call(this);
		};
		factory.end = function (this: any) {
			end?.call(this);
			if (depth > 0) depth--;
			if (depth === 0 && dirty.length > 0) {
				const batch = dirty;
				dirty = [];
				for (const rec of batch) if (rec.dirty) write(rec);
			}
		};
	}
	let proto: any = factory.createRenderer(null, null);
	while (proto.delegate?.addClass) proto = proto.delegate;
	while (proto && !Object.hasOwn(proto, 'addClass')) proto = Object.getPrototypeOf(proto);
	if (!patched.has(proto)) {
		patched.add(proto);
		const { addClass, removeClass, setAttribute } = proto;
		proto.setAttribute = function (el: Managed, name: string, value: string, namespace?: string) {
			if (name === 'class') {
				let rec = statics.get(value);
				if (rec === undefined) statics.set(value, (rec = staticRec(value)));
				if (rec !== null) {
					el[REC] = rec;
					return setAttribute.call(this, el, name, rec.written, namespace);
				}
			} else if (name.startsWith(SOURCE)) return setSource(el, name, value);
			return setAttribute.call(this, el, name, value, namespace);
		};
		proto.addClass = function (el: Managed, name: string) {
			if (name.startsWith(SEP)) return setSource(el, SOURCE, unpacked(name));
			const shared = el[REC];
			if (shared === undefined) return addClass.call(this, el, name);
			const rec = own(el, shared);
			adopt(rec);
			addClass.call(this, el, name);
			const wanted = (rec.wanted ??= new Set(tokens(rec.base)));
			wanted.delete(name);
			wanted.add(name);
			rec.written = el.getAttribute('class') ?? '';
			touch(rec);
		};
		proto.removeClass = function (el: Managed, name: string) {
			if (name.startsWith(SEP)) {
				// The new text can arrive before the old one is removed
				const rec = el[REC];
				if (rec !== undefined && rec.source === unpacked(name)) setSource(el, SOURCE, '');
				return;
			}
			const shared = el[REC];
			if (shared === undefined) return removeClass.call(this, el, name);
			const rec = own(el, shared);
			adopt(rec);
			removeClass.call(this, el, name);
			(rec.wanted ??= new Set(tokens(rec.base))).delete(name);
			rec.written = el.getAttribute('class') ?? '';
			touch(rec);
		};
	}
	if (observer === null && typeof MutationObserver !== 'undefined')
		zone.runOutsideAngular(() => {
			observer = new MutationObserver((records) => {
				for (const { target } of records) {
					const el = target as Managed;
					const shared = el[REC];
					if (shared === undefined || el.getAttribute('class') === shared.written) continue;
					const rec = own(el, shared);
					adopt(rec);
					write(rec);
				}
			});
			observer.observe(document, { attributes: true, attributeFilter: ['class'], subtree: true });
		});
}
