export function brnSelectReleaseClick(release: MouseEvent): PointerEvent {
	return new PointerEvent('click', {
		bubbles: true,
		cancelable: true,
		composed: true,
		detail: 1,
		pointerType: 'mouse',
		shiftKey: release.shiftKey,
		ctrlKey: release.ctrlKey,
		altKey: release.altKey,
		metaKey: release.metaKey,
	});
}
