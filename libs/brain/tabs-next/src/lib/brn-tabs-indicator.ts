import { isPlatformServer } from '@angular/common';
import {
	booleanAttribute,
	computed,
	CSP_NONCE,
	DestroyRef,
	Directive,
	DOCUMENT,
	ElementRef,
	inject,
	input,
	type OnInit,
	PLATFORM_ID,
} from '@angular/core';
import { brnTabsDropPrehydrationScript, brnTabsPlacePrehydrationScript } from './brn-tabs-dom';
import { brnTabsListParent, brnTabsParent } from './brn-tabs-token';
import { brnTabsIndicatorShown } from './model/brn-tabs-derived';

@Directive({
	selector: '[brnTabsIndicator]',
	exportAs: 'brnTabsIndicator',
	host: {
		role: 'presentation',
		'[attr.hidden]': '_shown() ? null : ""',
		'[attr.data-orientation]': '_orientation()',
		'[attr.data-activation-direction]': '_direction()',
		'[style.--active-tab-left.px]': '_box()?.left',
		'[style.--active-tab-right.px]': '_box()?.right',
		'[style.--active-tab-top.px]': '_box()?.top',
		'[style.--active-tab-bottom.px]': '_box()?.bottom',
		'[style.--active-tab-width.px]': '_box()?.width',
		'[style.--active-tab-height.px]': '_box()?.height',
	},
})
export class BrnTabsIndicator implements OnInit {
	protected readonly _list = brnTabsListParent('indicator');
	private readonly _root = brnTabsParent('indicator');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _server = isPlatformServer(inject(PLATFORM_ID));
	private readonly _nonce = inject(CSP_NONCE, { optional: true });

	public readonly renderBeforeHydration = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _box = computed(() => this._root.machine().box);
	protected readonly _shown = computed(() => brnTabsIndicatorShown(this._box()));
	protected readonly _orientation = computed(() => this._root.machine().orientation);
	protected readonly _direction = computed(() => this._root.machine().direction);

	constructor() {
		if (!this._server) brnTabsDropPrehydrationScript(this._element);
		this._root.send({ type: 'indicator-added' });
		inject(DestroyRef).onDestroy(() => {
			this._root.send({ type: 'indicator-removed' });
		});
	}

	ngOnInit(): void {
		if (!this._server || !this.renderBeforeHydration()) return;
		brnTabsPlacePrehydrationScript(this._document, this._element, this._nonce);
	}
}
