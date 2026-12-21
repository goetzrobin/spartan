export function brnClosestLinkHref(target: EventTarget | null): string | null {
	const href = target instanceof Element ? (target.closest('a')?.getAttribute('href') ?? null) : null;
	return href === '' ? null : href;
}
