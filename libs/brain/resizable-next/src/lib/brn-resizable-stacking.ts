import { brnPx } from '@spartan-ng/brain/core';
import { brnDoRectsIntersect, type BrnRect } from './model/brn-resizable-hit-regions';

const STACKING_PROPERTIES =
	/\b(?:position|zIndex|opacity|transform|webkitTransform|mixBlendMode|filter|webkitFilter|isolation)\b/;
const FLEX_DISPLAYS: readonly string[] = ['flex', 'inline-flex'];
const OPAQUE = 1;
const IN_FRONT = 1;
const BEHIND = -1;
const UNORDERED = 0;
const BASE_Z_INDEX = 0;

function isElement(node: unknown): node is Element {
	return node instanceof Node && node.nodeType === Node.ELEMENT_NODE;
}

function parentOf(node: Node): Node | null {
	const parent = node.parentNode;
	return parent instanceof ShadowRoot ? parent.host : parent;
}

function ancestorsOf(node: Node): readonly Node[] {
	const parent = parentOf(node);
	return parent === null ? [node] : [node, ...ancestorsOf(parent)];
}

function styleOf(element: Element): CSSStyleDeclaration | null {
	return element.ownerDocument.defaultView?.getComputedStyle(element) ?? null;
}

function isFlexItem(element: Element): boolean {
	const parent = parentOf(element);
	const style = styleOf(isElement(parent) ? parent : element);
	return style !== null && FLEX_DISPLAYS.includes(style.display);
}

function createsStackingContext(element: Element): boolean {
	const style = styleOf(element);
	if (style === null) return false;
	if (style.position === 'fixed') return true;
	if (style.zIndex !== 'auto' && (style.position !== 'static' || isFlexItem(element))) return true;
	return (
		Number(style.opacity) < OPAQUE ||
		style.transform !== 'none' ||
		style.getPropertyValue('-webkit-transform') !== 'none' ||
		style.mixBlendMode !== 'normal' ||
		style.filter !== 'none' ||
		style.getPropertyValue('-webkit-filter') !== 'none' ||
		style.isolation === 'isolate' ||
		STACKING_PROPERTIES.test(style.willChange) ||
		style.getPropertyValue('-webkit-overflow-scrolling') === 'touch'
	);
}

function stackingContextOf(nodes: readonly Node[]): Element | null {
	return (
		[...nodes]
			.reverse()
			.filter(isElement)
			.find((node) => createsStackingContext(node)) ?? null
	);
}

function zIndexOf(element: Element | null): number {
	const zIndex = element === null ? NaN : Number(styleOf(element)?.zIndex);
	return Number.isFinite(zIndex) ? zIndex : BASE_Z_INDEX;
}

function sharedTail(a: readonly Node[], b: readonly Node[]): number {
	const limit = Math.min(a.length, b.length);
	const differs = Array.from({ length: limit }, (_, index) => index).find(
		(index) => a[a.length - 1 - index] !== b[b.length - 1 - index],
	);
	return differs ?? limit;
}

export function brnCompareStacking(a: Element, b: Element): number {
	const chainA = ancestorsOf(a);
	const chainB = ancestorsOf(b);
	const shared = sharedTail(chainA, chainB);
	if (shared === 0) return UNORDERED;
	const ownA = chainA.slice(0, chainA.length - shared);
	const ownB = chainB.slice(0, chainB.length - shared);
	const zA = zIndexOf(stackingContextOf(ownA));
	const zB = zIndexOf(stackingContextOf(ownB));
	if (zA !== zB) return Math.sign(zA - zB);
	const common = chainA[chainA.length - shared];
	if (common === undefined) return UNORDERED;
	const furthestA = ownA.at(-1);
	const furthestB = ownB.at(-1);
	const last = Array.from(common.childNodes)
		.reverse()
		.find((child) => child === furthestA || child === furthestB);
	if (last === undefined) return UNORDERED;
	return last === furthestA ? IN_FRONT : BEHIND;
}

export function brnRectOf(element: Element): BrnRect {
	const rect = element.getBoundingClientRect();
	return { x: brnPx(rect.x), y: brnPx(rect.y), width: brnPx(rect.width), height: brnPx(rect.height) };
}

function elementsUp(element: Element): readonly Element[] {
	const parent = element.parentElement;
	return parent === null ? [element] : [element, ...elementsUp(parent)];
}

export function brnViableHitTarget(group: HTMLElement, region: BrnRect, target: EventTarget | null): boolean {
	if (!isElement(target) || target.contains(group) || group.contains(target)) return true;
	if (brnCompareStacking(target, group) <= UNORDERED) return true;
	const decisive = elementsUp(target).find(
		(element) => element.contains(group) || brnDoRectsIntersect(brnRectOf(element), region),
	);
	return decisive === undefined || decisive.contains(group);
}
