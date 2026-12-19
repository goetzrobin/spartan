import {
	booleanAttribute,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { injectBrnMessageScrollerHost } from './brn-message-scroller-token';

function messageIdOf(value: unknown): string | undefined {
	return value === undefined || value === null || value === '' ? undefined : String(value);
}

@Directive({
	selector: '[brnMessageScrollerItem],brn-message-scroller-item',
	exportAs: 'brnMessageScrollerItem',
	host: {
		'[attr.data-message-id]': 'messageId() ?? null',
		'[attr.data-scroll-anchor]': 'scrollAnchor() ? "true" : "false"',
	},
})
export class BrnMessageScrollerItem implements OnInit, OnChanges {
	private readonly _scroller = injectBrnMessageScrollerHost('Item');
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly messageId = input<string | undefined, unknown>(undefined, { transform: messageIdOf });
	public readonly scrollAnchor = input<boolean, unknown>(false, { transform: booleanAttribute });

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._unregister(this.messageId());
		});
	}

	ngOnInit(): void {
		this._register(this.messageId());
	}

	ngOnChanges(changes: SimpleChanges<BrnMessageScrollerItem>): void {
		const change = changes.messageId;
		if (change === undefined || change.firstChange) return;
		this._unregister(messageIdOf(change.previousValue));
		this._register(this.messageId());
	}

	private _register(messageId: string | undefined): void {
		if (messageId !== undefined) this._scroller.send({ type: 'message-registered', messageId, part: this.element });
	}

	private _unregister(messageId: string | undefined): void {
		if (messageId !== undefined) this._scroller.send({ type: 'message-unregistered', messageId, part: this.element });
	}
}
