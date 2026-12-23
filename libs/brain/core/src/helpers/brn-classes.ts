import {
	computed,
	DestroyRef,
	effect,
	ElementRef,
	ENVIRONMENT_INITIALIZER,
	ErrorHandler,
	HostAttributeToken,
	inject,
	type Injector,
	NgZone,
	Renderer2,
	RendererFactory2,
	runInInjectionContext,
	type Signal,
} from '@angular/core';
import type { BrnClassValue } from './brn-class-value';

/**
 * PROTOTYPE "keep": `classes()` stays, the app provider installs the fast path.
 *  - classes('rounded-xl p-6')  fixed: merged at once in the constructor, no effect
 *  - classes(() => variants())  can change: always an effect, as today
 *  - host: { class: 'p-6 ~hlm' } optional third form: merged in the renderer, no constructor work
 * The provider wraps `RendererFactory2.createRenderer` (public API). Without it, the present code runs.
 */
export type BrnClassMerge = (...inputs: BrnClassValue[]) => string;
type Merge = BrnClassMerge;
export type Mode = 'patch' | 'wrap' | 'derive';
export const MARK = ' ~hlm';
export const flags = {
	injectRuntime: false,
	suppressFixed: false,
	share: true,
	raw: false,
	ownCache: true,
	restoreServer: false,
	suppressChanging: true,
};
export interface BrnClassesOptions {
	merge: Merge;
	elementRef?: ElementRef<HTMLElement>;
	injector?: Injector;
}

interface Rec {
	el: Element | null; // null: shared by every element with the same fixed sources and static classes
	merge: Merge;
	sources: (string | null)[]; // null: the effect has not run yet
	source: string;
	base: string;
	wanted: Set<string> | null;
	written: string;
	dirty: boolean;
	adopted: boolean;
	shared: Map<string, Rec> | null;
	ids?: number[];
}
const REC = Symbol('spartanClasses');
/** Classes Angular wrote on an element that has no record yet */
const RAW = Symbol('angularClasses');
type Managed = Element & { [REC]?: Rec; [RAW]?: string };
/** Private use, not whitespace: Angular keeps the text as one class name, so it arrives in one call and in order */
const SEP = '\uE000';
let nextId = 0;
export const fixed = (classes: string) => classes + MARK;
/** For `host: { '[class]': 'cls()' }`. Ids rise in constructor order, which is the order of `classes()` calls today */
export function changing(source: () => any): Signal<string> {
	const id = SEP + ++nextId + SEP;
	return computed(() => {
		const value = source();
		const text = typeof value === 'string' ? value : (hostMerge?.(value) ?? value.filter(Boolean).join(' '));
		// No provider: an ordinary [class], styled but not merged
		return installed ? id + text.trim().split(/\s+/).join(SEP) : text;
	});
}
function packedSource(el: Managed, name: string, add: boolean): void {
	const at = name.indexOf(SEP, 1);
	const id = +name.slice(1, at);
	const text = name.slice(at + 1).replaceAll(SEP, ' ');
	let rec = el[REC];
	if (rec === undefined) {
		const raw = el[RAW] ?? '';
		rec = el[REC] = newRec(el, hostMerge, raw, raw);
		adopt(rec); // only classes of the server or of other code can differ
		rec.adopted = rec.wanted !== null;
	} else rec = own(el, rec);
	const ids = (rec.ids ??= rec.sources.map(() => 0));
	while (ids.length < rec.sources.length) ids.push(Infinity);
	let index = ids.indexOf(id);
	// The new text can arrive before the old one is removed
	if (!add && (index === -1 || rec.sources[index] !== text)) return;
	if (index === -1) {
		index = ids.findIndex((other) => other > id);
		if (index === -1) index = ids.length;
		ids.splice(index, 0, id);
		rec.sources.splice(index, 0, '');
	}
	setSource(rec, index, add ? text : '');
	if (add) write(rec);
	else if (depth === 0) write(rec);
	else if (!rec.dirty) {
		rec.dirty = true;
		dirty.push(rec);
	}
}
const tokens = (text: string) => text.split(/\s+/).filter(Boolean);
const CLASS = new HostAttributeToken('class');
const OPTIONAL = { optional: true } as const;

let errors: ErrorHandler | null = null;
let zone: NgZone | null = null;
let installed = false;
let hostMerge: Merge;
let depth = 0;
let dirty: Rec[] = [];
let observer: MutationObserver | null = null;
/** Angular's last static class write: the element whose directives are constructed next */
let lastEl: Element | null = null;
let lastStatic = '';
let lastServer = '';

// -- merge cache, dropped when it grows too big (values from a server's many requests)
const MAX = 2000;
let size = 0;
let caches = new WeakMap<Merge, Map<string, Map<string, string>>>();
const roots = new Map<string, Map<string, Rec>>();
const statics = new Map<string, Rec | null>();
function full(): void {
	if (++size <= MAX) return;
	size = 0;
	caches = new WeakMap();
	roots.clear();
	statics.clear();
}
function merged(merge: Merge, source: string, base: string): string {
	if (!flags.ownCache) return merge(source, base);
	let bySource = caches.get(merge);
	if (bySource === undefined) caches.set(merge, (bySource = new Map()));
	let byBase = bySource.get(source);
	if (byBase === undefined) bySource.set(source, (byBase = new Map()));
	let value = byBase.get(base);
	if (value === undefined) {
		byBase.set(base, (value = merge(source, base)));
		full();
	}
	return value;
}
const newRec = (el: Element | null, merge: Merge, base: string, written: string): Rec => ({
	el,
	merge,
	sources: [],
	source: '',
	base,
	wanted: null,
	written,
	dirty: false,
	adopted: false,
	shared: null,
});
function own(el: Managed, rec: Rec): Rec {
	return rec.el !== null
		? rec
		: (el[REC] = { ...rec, el, sources: rec.sources.slice(), ids: rec.ids?.slice(), shared: null });
}

// -- element writes
function elementOf(rec: Rec): Element {
	if (rec.el === null)
		throw new Error(
			'Class record has no element. A shared record was written before an element took its own copy. Fix: call `own(el, rec)` before the write.',
		);
	return rec.el;
}
function adopt(rec: Rec): void {
	const current = elementOf(rec).getAttribute('class') ?? '';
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
	adopt(rec);
	if (rec.adopted) {
		rec.adopted = false;
		const base = tokens(rec.base);
		for (const name of tokens(rec.source)) if (!base.includes(name)) rec.wanted?.delete(name);
	}
	let next: string;
	try {
		next = merged(rec.merge, rec.source, rec.wanted === null ? rec.base : [...rec.wanted].join(' '));
	} catch (error) {
		if (errors === null) throw error;
		errors.handleError(error);
		return;
	}
	if (next === rec.written) return;
	elementOf(rec).setAttribute('class', next);
	rec.written = next;
}

// -- renderer hook
function beforeAttribute(el: Managed, name: string, value: string): string {
	if (name !== 'class') return value;
	let rec = statics.get(value);
	if (rec === undefined) {
		const at = value.lastIndexOf(MARK.trim());
		rec = null;
		if (at !== -1) {
			const fixed = value.slice(0, at).replaceAll(MARK.trim(), '').trim();
			rec = newRec(null, hostMerge, value.slice(at + MARK.length - 1).trim(), '');
			rec.sources.push(fixed);
			rec.source = fixed;
			rec.written = merged(hostMerge, fixed, rec.base);
		}
		statics.set(value, rec);
		full();
	}
	lastEl = el;
	lastStatic = value;
	lastServer = el.getAttribute('class') ?? '';
	if (rec === null) {
		if (flags.raw) el[RAW] = value;
		return value;
	}
	el[REC] = rec;
	return rec.written;
}
/** Before the native call: an outside write shows as a difference here. */
function beforeClass(el: Managed, current: Rec): Rec {
	const rec = own(el, current);
	adopt(rec);
	return rec;
}
function afterClass(rec: Rec, name: string, add: boolean): void {
	const wanted = (rec.wanted ??= new Set(tokens(rec.base)));
	wanted.delete(name);
	if (add) wanted.add(name);
	rec.written = elementOf(rec).getAttribute('class') ?? '';
	if (depth === 0) write(rec);
	else if (!rec.dirty) {
		rec.dirty = true;
		dirty.push(rec);
	}
}
class MergeRenderer extends Renderer2 {
	public override destroyNode: any;
	constructor(private readonly r: any) {
		super();
		this.destroyNode = r.destroyNode;
	}
	public get data() {
		return this.r.data;
	}
	/** Private: BrowserAnimationBuilder tells animation renderers apart by these fields */
	public get ɵtype() {
		return this.r.ɵtype;
	}
	public get engine() {
		return this.r.engine;
	}
	public get delegate() {
		return this.r;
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
		this.r.removeChild(p, c, host, animate);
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
		this.r.setAttribute(el, name, beforeAttribute(el, name, value), ns);
	}
	removeAttribute(el: any, name: string, ns?: string | null) {
		this.r.removeAttribute(el, name, ns);
	}
	addClass(el: any, name: string) {
		if (name.startsWith(SEP)) {
			packedSource(el, name, true);
			return;
		}
		const rec = el[REC] === undefined ? null : beforeClass(el, el[REC]);
		this.r.addClass(el, name);
		if (rec !== null) afterClass(rec, name, true);
		else if (flags.raw) el[RAW] = el[RAW] ? el[RAW] + ' ' + name : name;
	}
	removeClass(el: any, name: string) {
		if (name.startsWith(SEP)) {
			packedSource(el, name, false);
			return;
		}
		const rec = el[REC] === undefined ? null : beforeClass(el, el[REC]);
		this.r.removeClass(el, name);
		if (rec !== null) afterClass(rec, name, false);
		else if (el[RAW] !== undefined)
			el[RAW] = tokens(el[RAW])
				.filter((other) => other !== name)
				.join(' ');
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
const { setAttribute, addClass, removeClass } = MergeRenderer.prototype;
const derive = (r: Renderer2): Renderer2 => Object.assign(Object.create(r), { r, setAttribute, addClass, removeClass });

const hooked = new WeakSet();
function install(merge: Merge, factory: RendererFactory2, ngZone: NgZone, handler: ErrorHandler, mode: Mode): void {
	hostMerge = merge;
	zone = ngZone;
	errors = handler;
	installed = true;
	if (!hooked.has(factory)) {
		hooked.add(factory);
		const { begin, end, createRenderer } = factory;
		factory.begin = function () {
			depth++;
			begin?.call(factory);
		};
		factory.end = function () {
			end?.call(factory);
			if (depth > 0) depth--;
			if (depth > 0 || dirty.length === 0) return;
			const batch = dirty;
			dirty = [];
			for (const rec of batch) if (rec.dirty) write(rec);
		};
		if (mode === 'patch') {
			let proto: any = factory.createRenderer(null, null);
			while (proto.delegate?.addClass) proto = proto.delegate;
			while (proto && !Object.hasOwn(proto, 'addClass')) proto = Object.getPrototypeOf(proto);
			if (!hooked.has(proto)) {
				hooked.add(proto);
				const { addClass, removeClass, setAttribute } = proto;
				proto.setAttribute = function (el: any, name: string, value: string, ns?: string) {
					setAttribute.call(this, el, name, beforeAttribute(el, name, value), ns);
				};
				proto.addClass = function (el: any, name: string) {
					const rec = el[REC] === undefined ? null : beforeClass(el, el[REC]);
					addClass.call(this, el, name);
					if (rec !== null) afterClass(rec, name, true);
				};
				proto.removeClass = function (el: any, name: string) {
					const rec = el[REC] === undefined ? null : beforeClass(el, el[REC]);
					removeClass.call(this, el, name);
					if (rec !== null) afterClass(rec, name, false);
				};
			}
		} else {
			const wrappers = new WeakMap<Renderer2, Renderer2>();
			factory.createRenderer = (host: any, type: any) => {
				const renderer = createRenderer.call(factory, host, type);
				let wrapper = wrappers.get(renderer);
				if (wrapper === undefined)
					wrappers.set(renderer, (wrapper = mode === 'wrap' ? new MergeRenderer(renderer) : derive(renderer)));
				return wrapper;
			};
		}
	}
	if (observer === null && typeof MutationObserver !== 'undefined')
		ngZone.runOutsideAngular(() => {
			observer = new MutationObserver((records) => {
				for (const { target } of records) {
					const rec = (target as Managed)[REC];
					if (rec !== undefined && (target as Element).getAttribute('class') !== rec.written)
						write(own(target as Managed, rec));
				}
			});
			observer.observe(document, { attributes: true, attributeFilter: ['class'], subtree: true });
		});
}
export function provideClassMerge(merge: Merge, mode: Mode = 'wrap') {
	return {
		provide: ENVIRONMENT_INITIALIZER,
		multi: true,
		useValue: () => {
			install(merge, inject(RendererFactory2), inject(NgZone), inject(ErrorHandler), mode);
		},
	};
}

// -- transition suppression for changing sources, as in the present code
const suppressed = new Map<HTMLElement, [string, string]>();
let scheduled = false;
function suppress(el: HTMLElement): void {
	if (!el.style || typeof requestAnimationFrame === 'undefined' || suppressed.has(el)) return;
	suppressed.set(el, [el.style.getPropertyValue('transition'), el.style.getPropertyPriority('transition')]);
	el.style.setProperty('transition', 'none', 'important');
}
function restore(el: HTMLElement): void {
	const previous = suppressed.get(el);
	if (previous === undefined) return;
	suppressed.delete(el);
	if (previous[0]) el.style.setProperty('transition', previous[0], previous[1]);
	else el.style.removeProperty('transition');
}
function scheduleRestore(): void {
	if (scheduled) return;
	if (zone === null)
		throw new Error(
			'Class merge has no zone. `scheduleRestore` ran before `install`. Fix: add `provideClassMerge(merge)` to the app providers.',
		);
	scheduled = true; // before the call: a mocked requestAnimationFrame can call back at once
	zone.runOutsideAngular(() =>
		requestAnimationFrame(() => {
			scheduled = false;
			for (const el of [...suppressed.keys()]) {
				// Its effect has not run yet: that run asks for the next frame. Destroyed before it ran: let go
				if (el.isConnected && (el as unknown as Managed)[REC]?.sources.includes(null)) continue;
				restore(el);
			}
		}),
	);
}

// -- registration
function setSource(rec: Rec, index: number, text: string): void {
	rec.sources[index] = text;
	rec.source = rec.sources.length === 1 ? text : rec.sources.filter(Boolean).join(' ');
}

export function brnClasses(source: string | (() => any), options: BrnClassesOptions): void {
	if (options.injector) {
		const { injector, ...rest } = options;
		runInInjectionContext(injector, () => {
			brnClasses(source, rest);
		});
		return;
	}
	const { merge, elementRef } = options;
	// LAB ONLY: installs itself, so that the specs need no provider
	const factory = inject(RendererFactory2);
	if (!hooked.has(factory)) install(merge, factory, inject(NgZone), inject(ErrorHandler), 'patch');
	const el = (elementRef ?? inject(ElementRef)).nativeElement as Managed;
	if (flags.injectRuntime) inject(RendererFactory2);
	const fixed = typeof source === 'string';
	let rec = el[REC];

	if (rec === undefined) {
		const seen = lastEl === el;
		const base = seen ? lastStatic : ((elementRef ? null : inject(CLASS, OPTIONAL)) ?? '');
		// Fixed and nothing on the element that we do not know: one record for all equal elements
		if (flags.share && fixed && !elementRef && (seen || (el.getAttribute('class') ?? '') === base)) {
			let byBase = roots.get(source);
			if (byBase === undefined) roots.set(source, (byBase = new Map()));
			let shared = byBase.get(base);
			if (shared?.merge !== merge) {
				shared = newRec(null, merge, base, merged(merge, source, base));
				shared.sources.push(source);
				shared.source = source;
				byBase.set(base, shared);
			}
			el[REC] = shared;
			if (shared.written !== base) el.setAttribute('class', shared.written);
			if (flags.suppressFixed) suppress(el as any);
			return;
		}
		rec = el[REC] = newRec(el, merge, base, base);
		if (!seen) adopt(rec);
		rec.adopted = rec.wanted !== null;
		if (flags.restoreServer && !fixed && seen && lastServer !== '') {
			// Hydration: keep the server's classes until the inputs are known
			el.setAttribute('class', lastServer);
			rec.written = lastServer;
		}
	} else rec = own(el, rec);

	const index = rec.sources.length;
	if (fixed) {
		rec.sources.push(source);
		setSource(rec, index, source);
		if (!rec.sources.includes(null)) write(rec);
	} else {
		rec.sources.push(null);
		if (flags.suppressChanging) suppress(el as any);
		const mine = rec;
		effect(() => {
			const value = source();
			setSource(mine, index, typeof value === 'string' ? value : merge(value));
			write(mine);
			if (suppressed.has(el as any)) scheduleRestore();
		});
	}
	if (elementRef)
		inject(DestroyRef).onDestroy(() => {
			restore(el as any);
			setSource(rec, index, '');
			write(rec);
			if (rec.sources.every((other) => other === '')) delete el[REC];
		});
}
