import {
	DestroyRef,
	Directive,
	DOCUMENT,
	type EmbeddedViewRef,
	inject,
	input,
	type OnInit,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';

@Directive({
	selector: '[brnToastPortal]',
	exportAs: 'brnToastPortal',
})
export class BrnToastPortal implements OnInit {
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _document = inject(DOCUMENT);
	private readonly _destroyRef = inject(DestroyRef);

	public readonly container = input<HTMLElement | null>(null, { alias: 'brnToastPortalContainer' });

	ngOnInit(): void {
		const view: EmbeddedViewRef<unknown> = this._viewContainer.createEmbeddedView(this._template);
		const target = this.container() ?? this._document.body;
		for (const node of view.rootNodes) target.appendChild(node);
		this._destroyRef.onDestroy(() => {
			for (const node of view.rootNodes) node.parentNode?.removeChild(node);
		});
	}
}
