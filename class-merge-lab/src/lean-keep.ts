import {
	DestroyRef,
	effect,
	ElementRef,
	ErrorHandler,
	HostAttributeToken,
	inject,
	Injector,
	NgZone,
	Renderer2,
	RendererFactory2,
	runInInjectionContext,
} from '@angular/core';
import { consumerAfterComputation, consumerBeforeComputation, REACTIVE_NODE } from '@angular/core/primitives/signals';

/**
 * PROTOTYPE. Drop-in replacement for `brnClasses` (libs/brain/core/src/helpers/brn-classes.ts).
 *
 * 1. A source without signal reads is merged once in the constructor: no effect.
 * 2. `addClass` / `removeClass` are patched once on the renderer prototype, in place of four own
 *    properties on every `classList`.
 * 3. Merges are cached by (source text, base text), and flushed when change detection ends.
 * 4. One shared observer for writes that do not go through Angular.
 * 5. Nothing writes an inline `transition`.
 *
 * `NODE_CACHE` adds the private part: the merged static classes are stored on the TNode, so Angular
 * writes them itself for the second and later elements of a template location.
 */
export type ClassMerge = (...inputs: any[]) => string;
export interface LeanClassesOptions {
	merge: ClassMerge;
	elementRef?: ElementRef<HTMLElement>;
	injector?: Injector;
}

/** The merge state of one element, or (on the TNode) of every element of a template location. */
interface Rec {
	el: Element | null;
	merge: ClassMerge;
	errors: ErrorHandler | null;
	/** Source texts by registration order; null until a signal source ran */
	sources: (string | null)[];
	/** Static host and template classes, as Angular wrote them */
	base: string;
	/** `base` plus the dynamic classes in write order, from the first dynamic write on */
	wanted: Set<string> | null;
	written: string;
	dirty: boolean;
	/** `wanted` holds classes found on the element; those of the sources are taken out at the first write */
	adopted: boolean;
}
interface NodeInjectorPrivate {
	_tNode?: { classes: string | null };
}

const REC = Symbol('spartanClasses');
type Managed = Element & { [REC]?: Rec };

const CLASS = new HostAttributeToken('class');
const OPTIONAL = { optional: true } as const;
const MAX_CACHE = 2000;

export const flags = {
	nodeCache: false,
	observe: true,
	detect: true,
	suppress: true,
	late: 'ctor' as 'ctor' | 'late' | 'verify',
};
export const stats = { elements: 0, effects: 0, merges: 0, writes: 0, observerCallbacks: 0 };

// -- merge cache -------------------------------------------------------------------------------
let caches = new WeakMap<ClassMerge, Map<string, Map<string, string>>>();
let cacheSize = 0;
function mergeCached(merge: ClassMerge, source: string, base: string): string {
	let bySource = caches.get(merge);
	if (!bySource) caches.set(merge, (bySource = new Map()));
	let byBase = bySource.get(source);
	if (!byBase) bySource.set(source, (byBase = new Map()));
	let merged = byBase.get(base);
	if (merged === undefined) {
		stats.merges++;
		merged = merge([source, base]);
		if (++cacheSize > MAX_CACHE) {
			caches = new WeakMap();
			cacheSize = 0;
		}
		byBase.set(base, merged);
	}
	return merged;
}
const tokens = (text: string) => text.split(/\s+/).filter(Boolean);

function sourceText(rec: Rec): string {
	if (rec.sources.length === 1) return rec.sources[0] ?? '';
	let text = '';
	for (const source of rec.sources) if (source) text = text ? `${text} ${source}` : source;
	return text;
}

// -- renderer patch ----------------------------------------------------------------------------
const patchedPrototypes = new WeakSet<object>();
const patchedFactories = new WeakSet<object>();
let changeDetectionDepth = 0;
let dirty: Rec[] = [];
/** The element whose server-rendered class Angular just overwrote with the static classes, at hydration */
let overwritten: Element | null = null;
let overwrittenClass = '';

/** Function sources without a signal read, to run (again) when the first pass ends */
let lateSources: { rec: Rec; index: number; source: () => any; injector: Injector }[] = [];
function runLateSources(): void {
	const batch = lateSources;
	lateSources = [];
	for (const { rec, index, source, injector } of batch) {
		const text = staticText(source, rec.merge);
		if (text === NOT_STATIC) {
			// It reads a signal now (a branch that was closed before)
			effect(
				() => {
					const value = source();
					rec.sources[index] = typeof value === 'string' ? value : rec.merge(value);
					write(rec);
				},
				{ injector },
			);
		} else if (rec.sources[index] !== text) {
			rec.sources[index] = text;
			write(rec);
		}
	}
}

function flush(): void {
	const batch = dirty;
	dirty = [];
	for (const rec of batch) if (rec.dirty) write(rec);
}

function patchFactory(factory: RendererFactory2): void {
	patchedFactories.add(factory);
	const begin = factory.begin;
	const end = factory.end;
	factory.begin = function (this: RendererFactory2) {
		changeDetectionDepth++;
		begin?.call(this);
	};
	factory.end = function (this: RendererFactory2) {
		end?.call(this);
		// Patched during a pass: that pass ends without having begun here
		if (changeDetectionDepth > 0) changeDetectionDepth--;
		if (changeDetectionDepth === 0 && lateSources.length > 0) runLateSources();
		if (changeDetectionDepth === 0 && dirty.length > 0) flush();
	};
}

/** Patches the prototype that implements `addClass`: for DOM renderers that is DefaultDomRenderer2. */
function patchRenderer(renderer: Renderer2): void {
	let proto: any = renderer;
	while (proto && !Object.hasOwn(proto, 'addClass')) proto = Object.getPrototypeOf(proto);
	// The animations renderer delegates to the DOM renderer, so the patch has to go one level down
	const delegate = (renderer as any).delegate;
	if (delegate && typeof delegate.addClass === 'function') return patchRenderer(delegate);
	if (!proto || patchedPrototypes.has(proto)) return;
	patchedPrototypes.add(proto);

	const { addClass, removeClass, setAttribute } = proto;
	proto.addClass = function (el: Managed, name: string) {
		const rec = el[REC];
		if (rec === undefined) return addClass.call(this, el, name);
		const own = own_(el, rec);
		adoptOutsideWrite(own);
		// Native first: it rejects invalid names, and code that reads the DOM sees the class
		addClass.call(this, el, name);
		const wanted = (own.wanted ??= new Set(tokens(own.base)));
		wanted.delete(name);
		wanted.add(name);
		touched(own);
	};
	proto.removeClass = function (el: Managed, name: string) {
		const rec = el[REC];
		if (rec === undefined) return removeClass.call(this, el, name);
		const own = own_(el, rec);
		adoptOutsideWrite(own);
		removeClass.call(this, el, name);
		(own.wanted ??= new Set(tokens(own.base))).delete(name);
		touched(own);
	};
	proto.setAttribute = function (el: Managed, name: string, value: string, namespace?: string) {
		if (name === 'class') {
			const current = el.getAttribute('class');
			if (current) {
				overwritten = el;
				overwrittenClass = current;
			}
		}
		return setAttribute.call(this, el, name, value, namespace);
	};
}

/** A record of its own for an element that still shares the one of its template location */
function own_(el: Managed, rec: Rec): Rec {
	if (rec.el !== null) return rec;
	return (el[REC] = { ...rec, el, sources: rec.sources.slice() });
}

function touched(rec: Rec): void {
	rec.written = rec.el!.getAttribute('class') ?? '';
	if (changeDetectionDepth === 0) {
		write(rec);
	} else if (!rec.dirty) {
		rec.dirty = true;
		dirty.push(rec);
	}
}

// -- element writes ----------------------------------------------------------------------------
function write(rec: Rec): void {
	rec.dirty = false;
	adoptOutsideWrite(rec);
	const source = sourceText(rec);
	if (rec.adopted) {
		rec.adopted = false;
		const base = tokens(rec.base);
		for (const name of tokens(source)) if (!base.includes(name)) rec.wanted?.delete(name);
	}
	let next: string;
	try {
		next = mergeCached(rec.merge, source, rec.wanted === null ? rec.base : [...rec.wanted].join(' '));
	} catch (error) {
		if (!rec.errors) throw error;
		rec.errors.handleError(error);
		return;
	}
	if (next !== rec.written) {
		stats.writes++;
		rec.el!.setAttribute('class', next);
		rec.written = next;
	}
}

/** Takes over classes written without Angular (`classList`, `className`) since the last write. */
function adoptOutsideWrite(rec: Rec): void {
	const current = rec.el!.getAttribute('class') ?? '';
	if (current === rec.written) return;
	const before = new Set(tokens(rec.written));
	const now = tokens(current);
	const wanted = (rec.wanted ??= new Set(tokens(rec.base)));
	const added = now.filter((name) => !before.has(name));
	// Nothing of ours is left: the whole list was replaced, so classes the merge had dropped go too
	if (before.size > 0 && added.length === now.length) wanted.clear();
	else for (const name of before) if (!now.includes(name)) wanted.delete(name);
	for (const name of added) wanted.add(name);
	rec.written = current;
}

let observer: MutationObserver | null = null;
function observe(zone: NgZone): void {
	zone.runOutsideAngular(() => {
		observer = new MutationObserver((records) => {
			stats.observerCallbacks++;
			for (const { target } of records) {
				const rec = (target as Managed)[REC];
				if (!rec) continue;
				const current = (target as Element).getAttribute('class') ?? '';
				if (current !== rec.written) write(own_(target as Managed, rec));
			}
		});
		observer.observe(document, { attributes: true, attributeFilter: ['class'], subtree: true });
	});
}

// -- transition suppression: as in the present code, restored for all elements in one frame ---------
const suppressed = new Map<HTMLElement, [string, string]>();
let restoreFrame: number | null = null;
function suppressTransition(el: HTMLElement): void {
	if (!el.style || typeof requestAnimationFrame === 'undefined') return;
	suppressed.set(el, [el.style.getPropertyValue('transition'), el.style.getPropertyPriority('transition')]);
	el.style.setProperty('transition', 'none', 'important');
}
function restoreTransition(el: HTMLElement): void {
	const previous = suppressed.get(el);
	if (!previous) return;
	suppressed.delete(el);
	if (previous[0]) el.style.setProperty('transition', previous[0], previous[1]);
	else el.style.removeProperty('transition');
}
/** One frame after the merge, outside the zone: the frame would otherwise run change detection again */
function scheduleRestore(zone: NgZone): void {
	restoreFrame ??= zone.runOutsideAngular(() =>
		requestAnimationFrame(() => {
			restoreFrame = null;
			for (const el of [...suppressed.keys()]) {
				// Its effect has not run yet: that run asks for the next frame
				if (!(el as Managed)[REC]?.sources.includes(null)) restoreTransition(el);
			}
		}),
	);
}

// -- registration ------------------------------------------------------------------------------
const DETECT = { ...REACTIVE_NODE, consumerAllowSignalWrites: false, kind: 'spartan-classes' };
const NOT_STATIC = Symbol();

/** The text of a source that reads no signal, or NOT_STATIC (also for an input that is not set yet). */
function staticText(source: () => any, merge: ClassMerge): string | typeof NOT_STATIC {
	const node = Object.create(DETECT);
	const previous = consumerBeforeComputation(node);
	let value: any;
	try {
		value = source();
	} catch {
		return NOT_STATIC;
	} finally {
		consumerAfterComputation(node, previous);
	}
	if (node.producers !== undefined) return NOT_STATIC;
	return typeof value === 'string' ? value : merge(value);
}

export function leanClasses(source: string | (() => any[] | string), options: LeanClassesOptions): void {
	if (options.injector) {
		const { injector, ...rest } = options;
		runInInjectionContext(injector, () => leanClasses(source, rest));
		return;
	}
	const { merge } = options;
	const el = (options.elementRef ?? inject(ElementRef)).nativeElement as Managed;
	const text = typeof source === 'string' ? source : flags.detect ? staticText(source, merge) : NOT_STATIC;
	let rec = el[REC];

	if (rec === undefined) {
		const factory = inject(RendererFactory2);
		if (!patchedFactories.has(factory)) {
			patchFactory(factory);
			patchRenderer(factory.createRenderer(null, null));
			if (flags.observe && observer === null && typeof MutationObserver !== 'undefined') observe(inject(NgZone));
		}
		stats.elements++;
		if (flags.suppress) {
			suppressTransition(el as unknown as HTMLElement);
			if (suppressed.size > 0) scheduleRestore(inject(NgZone));
		}
	}

	let templateBase: string | undefined;
	if (flags.nodeCache && rec === undefined && !options.elementRef) {
		const tNode = (inject(Injector) as NodeInjectorPrivate)._tNode;
		templateBase = tNode && templateRecords.get(tNode)?.base;
		if (tNode && text !== NOT_STATIC && overwritten !== el) {
			const shared = templateRecord(tNode, text, merge);
			if (shared) {
				// Later elements: Angular wrote the merged classes already. First element: write them now.
				el[REC] = shared;
				if (templateRecordIsNew) el.setAttribute('class', shared.written);
				return;
			}
		}
	}

	if (rec === undefined) {
		const attribute = (options.elementRef ? null : inject(CLASS, OPTIONAL)) ?? '';
		const base = templateBase ?? attribute;
		rec = el[REC] = {
			el,
			merge,
			errors: inject(ErrorHandler, OPTIONAL),
			sources: [],
			base,
			wanted: null,
			written: attribute,
			dirty: false,
			adopted: false,
		};
		// Classes from a directive constructed earlier, or server-rendered ones Angular left in place
		if (options.elementRef || overwritten !== el) adoptOutsideWrite(rec);
		rec.adopted = rec.wanted !== null;
	} else {
		rec = own_(el, rec);
	}

	const index = rec.sources.length;
	if (text !== NOT_STATIC) {
		const late = flags.late !== 'ctor' && typeof source !== 'string';
		if (late) lateSources.push({ rec, index, source: source as () => any, injector: inject(Injector) });
		rec.sources.push(late && flags.late === 'late' ? null : text);
		if (!rec.sources.includes(null)) write(rec);
	} else {
		rec.sources.push(null);
		// Hydration: keep the server's classes until the inputs are known
		if (overwritten === el) {
			el.setAttribute('class', overwrittenClass);
			rec.written = overwrittenClass;
		}
		stats.effects++;
		const own = rec;
		const zone = inject(NgZone);
		effect(() => {
			const value = (source as () => any)();
			own.sources[index] = typeof value === 'string' ? value : merge(value);
			write(own);
			if (suppressed.has(el as unknown as HTMLElement)) scheduleRestore(zone);
		});
	}
	if (overwritten === el) overwritten = null;

	// On the directive's own element the source lives as long as the element does
	if (options.elementRef) {
		const own = rec;
		inject(DestroyRef).onDestroy(() => {
			restoreTransition(el as unknown as HTMLElement);
			own.sources[index] = '';
			write(own);
			if (own.sources.every((other) => other === '')) delete el[REC];
		});
	}
}

// -- private: merged static classes on the TNode -------------------------------------------------
const templateRecords = new WeakMap<object, Rec>();
let templateRecordIsNew = false;
function templateRecord(tNode: { classes: string | null }, text: string, merge: ClassMerge): Rec | null {
	const known = templateRecords.get(tNode);
	templateRecordIsNew = known === undefined;
	if (known) return known.sources[0] === text && known.merge === merge ? known : null;
	const base = tNode.classes ?? '';
	const merged = mergeCached(merge, text, base);
	tNode.classes = merged;
	const rec: Rec = {
		el: null,
		merge,
		errors: null,
		sources: [text],
		base,
		wanted: null,
		written: merged,
		dirty: false,
		adopted: false,
	};
	templateRecords.set(tNode, rec);
	return rec;
}
