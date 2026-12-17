import { DOCUMENT } from '@angular/common';
import {
	afterNextRender,
	DestroyRef,
	Directive,
	effect,
	ElementRef,
	inject,
	input,
	output,
	untracked,
} from '@angular/core';
import { EXPLORER_TRANSITION_MESSAGE } from './explorer-selection';
import type { ExplorerDirection, ExplorerEvent, ExplorerTransition } from './explorer-state';

const REDUCED_MOTION_STYLE = 'spartan-explorer-reduced-motion';
const REDUCED_MOTION_CSS =
	'*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; }';

/**
 * Turns animations and transitions off in a document by adding a `<style>` while `reducedMotion` is on,
 * and removes it when off. A plain `*` rule that exists only while on is cheap. A permanent
 * `:root:has(...) *` rule is not: Chrome then restyles the whole document on every DOM insert.
 */
export function applyExplorerReducedMotion(document: Document, reducedMotion: boolean): void {
	const existing = document.getElementById(REDUCED_MOTION_STYLE);
	if (reducedMotion && existing === null) {
		const style = document.createElement('style');
		style.id = REDUCED_MOTION_STYLE;
		style.textContent = REDUCED_MOTION_CSS;
		document.head.append(style);
	}
	if (!reducedMotion) existing?.remove();
}

/**
 * The bridge between the explorer and the story page in its iframe. It is the one place that
 * touches the preview: it reports what it observes there as `ExplorerEvent`s (a document loaded,
 * the page set `data-test-ready`, the frame was resized, the page posted a popover transition),
 * and it applies the preview controls (theme, direction, reduced motion) to each document.
 */
@Directive({
	selector: 'iframe[spartanExplorerFrame]',
	host: {
		'(load)': '_loaded()',
		'(window:message)': '_message($event)',
	},
})
export class ExplorerFrame {
	private readonly _frame: HTMLIFrameElement = inject<ElementRef<HTMLIFrameElement>>(ElementRef).nativeElement;
	private readonly _view = inject(DOCUMENT).defaultView;

	/** Changes once per loaded document, so the controls are applied to each new one. */
	public readonly load = input.required<number>();
	public readonly dark = input.required<boolean>();
	public readonly direction = input.required<ExplorerDirection>();
	public readonly reducedMotion = input.required<boolean>();
	public readonly frameEvent = output<ExplorerEvent>();

	constructor() {
		const destroyRef = inject(DestroyRef);
		afterNextRender(() => {
			const resize = new ResizeObserver(([entry]) => {
				const { width, height } = entry.contentRect;
				this.frameEvent.emit({ type: 'preview-resized', width: Math.round(width), height: Math.round(height) });
			});
			resize.observe(this._frame);
			destroyRef.onDestroy(() => resize.disconnect());
		});

		effect(() => {
			this.load();
			const dark = this.dark();
			const direction = this.direction();
			const reducedMotion = this.reducedMotion();
			untracked(() => this._apply(dark, direction, reducedMotion));
		});

		effect((onCleanup) => {
			this.load();
			const watched = untracked(() => this._watchReady());
			onCleanup(() => watched?.disconnect());
		});
	}

	protected _loaded(): void {
		const src = this._src();
		if (src !== null) this.frameEvent.emit({ type: 'preview-loaded', src, at: performance.now() });
	}

	protected _message(event: MessageEvent): void {
		const window = this._frame.contentWindow;
		if (window === null || event.source !== window || event.origin !== this._view?.location.origin) return;
		const data = event.data as { type?: unknown; transition?: ExplorerTransition } | null;
		if (data?.type !== EXPLORER_TRANSITION_MESSAGE || data.transition === undefined) return;
		this.frameEvent.emit({ type: 'transition-reported', transition: data.transition, at: performance.now() });
	}

	private _src(): string | null {
		const location = this._frame.contentWindow?.location;
		return location === undefined || location.href === 'about:blank' ? null : location.pathname + location.search;
	}

	private _watchReady(): MutationObserver | null {
		const document = this._frame.contentDocument;
		const src = this._src();
		if (document === null || src === null) return null;
		const ready = () => document.querySelector('#test-root[data-test-ready]') !== null;
		if (ready()) {
			this.frameEvent.emit({ type: 'preview-ready', src });
			return null;
		}
		const observer = new MutationObserver(() => {
			if (!ready()) return;
			observer.disconnect();
			this.frameEvent.emit({ type: 'preview-ready', src });
		});
		observer.observe(document.documentElement, {
			subtree: true,
			attributes: true,
			attributeFilter: ['data-test-ready'],
		});
		return observer;
	}

	private _apply(dark: boolean, direction: ExplorerDirection, reducedMotion: boolean): void {
		const document = this._frame.contentDocument;
		if (document === null || this._src() === null) return;
		document.documentElement.classList.toggle('dark', dark);
		if (direction === 'rtl') document.documentElement.dir = 'rtl';
		else document.documentElement.removeAttribute('dir');
		applyExplorerReducedMotion(document, reducedMotion);
	}
}
