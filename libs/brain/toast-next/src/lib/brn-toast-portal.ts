import {
	afterNextRender,
	DestroyRef,
	Directive,
	DOCUMENT,
	type EmbeddedViewRef,
	inject,
	input,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';

@Directive({
	selector: '[brnToastPortal]',
	exportAs: 'brnToastPortal',
})
export class BrnToastPortal {
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _document = inject(DOCUMENT);
	private readonly _destroyRef = inject(DestroyRef);

	public readonly container = input<HTMLElement | null>(null, { alias: 'brnToastPortalContainer' });

	constructor() {
		afterNextRender(() => {
			this._mount();
		});
	}

	private _mount(): void {
		const view: EmbeddedViewRef<unknown> = this._viewContainer.createEmbeddedView(this._template);
		const target = this.container() ?? this._document.body;
		const nodes: readonly Node[] = view.rootNodes;
		for (const node of nodes) target.appendChild(node);
		this._destroyRef.onDestroy(() => {
			for (const node of nodes) node.parentNode?.removeChild(node);
		});
	}
}
