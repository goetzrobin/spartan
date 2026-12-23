import { ENVIRONMENT_INITIALIZER, inject, NgZone, Renderer2, RendererFactory2 } from '@angular/core';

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

/** patch: lead's prototype patch. wrap: own Renderer2 that forwards (public API only). derive: object that inherits from the renderer. */
export type Mode = 'patch' | 'wrap' | 'derive';
export function provideHostMerge(merge: Merge, mode: Mode = 'patch', fixes = false) {
	return {
		provide: ENVIRONMENT_INITIALIZER,
		multi: true,
		useValue: () => install(merge, inject(RendererFactory2), inject(NgZone), mode, fixes),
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

const wrapped = new WeakSet<object>();

/** The value to write for a static class string or an ordinary attribute, or null for a source */
function classAttribute(el: Managed, name: string, value: string): string | null {
	if (name === 'class') {
		let rec = statics.get(value);
		if (rec === undefined) statics.set(value, (rec = staticRec(value)));
		if (rec === null) return value;
		el[REC] = rec;
		return rec.written;
	}
	if (!name.startsWith(SOURCE)) return value;
	setSource(el, name, value);
	return null;
}

/** Same steps as the lead's version, but after the DOM call: the call itself is the one difference to leave out of adopt */
function afterClass(el: Managed, name: string, add: boolean): void {
	const rec = own(el, el[REC]!);
	const now = el.getAttribute('class') ?? '';
	const had = tokens(rec.written).includes(name);
	if (tokens(now).length !== tokens(rec.written).length + (add === had ? 0 : add ? 1 : -1)) adopt(rec);
	const wanted = (rec.wanted ??= new Set(tokens(rec.base)));
	wanted.delete(name);
	if (add) wanted.add(name);
	rec.written = now;
	touch(rec);
}

class MergeRenderer extends Renderer2 {
	constructor(private readonly r: Renderer2) {
		super();
		this.destroyNode = r.destroyNode;
	}
	get data() {
		return this.r.data;
	}
	override destroyNode = null as any;
	/** Private: BrowserAnimationBuilder tells animation renderers apart by this field */
	get ɵtype() {
		return (this.r as any).ɵtype;
	}
	get delegate() {
		return this.r;
	}
	get engine() {
		return (this.r as any).engine;
	}
	destroy() {
		this.r.destroy();
	}
	createElement(name: string, ns?: string | null) {
		return this.r.createElement(name, ns);
	}
	createComment(value: string) {
		return this.r.createComment(value);
	}
	createText(value: string) {
		return this.r.createText(value);
	}
	appendChild(p: any, c: any) {
		this.r.appendChild(p, c);
	}
	insertBefore(p: any, c: any, ref: any, move?: boolean) {
		this.r.insertBefore(p, c, ref, move);
	}
	removeChild(p: any, c: any, host?: boolean, animate?: boolean) {
		(this.r as any).removeChild(p, c, host, animate);
	}
	selectRootElement(s: any, keep?: boolean) {
		return this.r.selectRootElement(s, keep);
	}
	parentNode(n: any) {
		return this.r.parentNode(n);
	}
	nextSibling(n: any) {
		return this.r.nextSibling(n);
	}
	setAttribute(el: any, name: string, value: string, ns?: string | null) {
		const next = classAttribute(el, name, value);
		if (next !== null) this.r.setAttribute(el, name, next, ns);
	}
	removeAttribute(el: any, name: string, ns?: string | null) {
		if (name.startsWith(SOURCE)) setSource(el, name, '');
		else this.r.removeAttribute(el, name, ns);
	}
	addClass(el: any, name: string) {
		this.r.addClass(el, name);
		if (el[REC] !== undefined) afterClass(el, name, true);
	}
	removeClass(el: any, name: string) {
		this.r.removeClass(el, name);
		if (el[REC] !== undefined) afterClass(el, name, false);
	}
	setStyle(el: any, s: string, v: any, f?: any) {
		this.r.setStyle(el, s, v, f);
	}
	removeStyle(el: any, s: string, f?: any) {
		this.r.removeStyle(el, s, f);
	}
	setProperty(el: any, n: string, v: any) {
		this.r.setProperty(el, n, v);
	}
	setValue(n: any, v: string) {
		this.r.setValue(n, v);
	}
	listen(t: any, e: string, cb: any, o?: any) {
		return this.r.listen(t, e, cb, o);
	}
}

const { setAttribute, removeAttribute, addClass, removeClass } = MergeRenderer.prototype;
function derive(renderer: Renderer2): Renderer2 {
	return Object.assign(Object.create(renderer), { r: renderer, setAttribute, removeAttribute, addClass, removeClass });
}

function install(merge: Merge, factory: RendererFactory2, zone: NgZone, mode: Mode, fixes: boolean): void {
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
	if (mode === 'patch') {
		let proto: any = factory.createRenderer(null, null);
		while (proto.delegate?.addClass) proto = proto.delegate;
		while (proto && !Object.hasOwn(proto, 'addClass')) proto = Object.getPrototypeOf(proto);
		if (!patched.has(proto)) {
			patched.add(proto);
			const { addClass, removeClass, setAttribute, removeAttribute } = proto;
			proto.setAttribute = function (el: Managed, name: string, value: string, namespace?: string) {
				const next = classAttribute(el, name, value);
				if (next !== null) setAttribute.call(this, el, name, next, namespace);
			};
			proto.addClass = function (el: Managed, name: string) {
				addClass.call(this, el, name);
				if (el[REC] !== undefined) afterClass(el, name, true);
			};
			proto.removeClass = function (el: Managed, name: string) {
				removeClass.call(this, el, name);
				if (el[REC] !== undefined) afterClass(el, name, false);
			};
			if (fixes)
				proto.removeAttribute = function (el: Managed, name: string, namespace?: string) {
					if (name.startsWith(SOURCE)) setSource(el, name, '');
					else removeAttribute.call(this, el, name, namespace);
				};
		}
	} else if (!wrapped.has(factory)) {
		wrapped.add(factory);
		const wrappers = new WeakMap<Renderer2, Renderer2>();
		const create = factory.createRenderer;
		factory.createRenderer = function (this: any, host: any, type: any) {
			const renderer = create.call(this, host, type);
			let wrapper = wrappers.get(renderer);
			if (wrapper === undefined)
				wrappers.set(renderer, (wrapper = mode === 'wrap' ? new MergeRenderer(renderer) : derive(renderer)));
			return wrapper;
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
