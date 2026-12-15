import { booleanAttribute, computed, Directive, DOCUMENT, ElementRef, inject, input } from '@angular/core';
import { BrnIds, brnOptionalId } from '@spartan-ng/brain/core';
import { brnReadingDirectionOf } from './brn-resizable-dom';
import { BRN_RESIZABLE_GROUP, brnConsumed, type BrnResizableHandleRef } from './brn-resizable-token';
import { brnSeparatorState } from './model/brn-resizable-derived';
import type { BrnResizeKey } from './model/brn-resizable-model';
import { brnSeparatorAriaOf } from './model/brn-resizable-views';

const RESIZE_KEYS: readonly BrnResizeKey[] = [
	'ArrowLeft',
	'ArrowRight',
	'ArrowUp',
	'ArrowDown',
	'Home',
	'End',
	'Enter',
];
const CYCLE_KEY = 'F6';

function resizeKey(key: string): BrnResizeKey | null {
	return RESIZE_KEYS.find((candidate) => candidate === key) ?? null;
}

@Directive({
	selector: 'brn-resizable-handle, [brnResizableHandle], [brnResizeHandle]',
	exportAs: 'brnResizableHandle',
	host: {
		role: 'separator',
		'[id]': 'handleId()',
		'[attr.data-testid]': 'handleId()',
		'[attr.tabindex]': 'disabled() ? null : 0',
		'[attr.aria-orientation]': '_group.options().orientation === "vertical" ? "horizontal" : "vertical"',
		'[attr.aria-valuenow]': '_aria()?.valueNow ?? null',
		'[attr.aria-valuemin]': '_aria()?.valueMin ?? null',
		'[attr.aria-valuemax]': '_aria()?.valueMax ?? null',
		'[attr.aria-controls]': '_controls()',
		'[attr.aria-disabled]': '_inert() ? "true" : null',
		'[attr.data-separator]': '_separatorState()',
		'[attr.data-panel-group-direction]': '_group.options().orientation',
		'[attr.data-orientation]': '_group.options().orientation',
		'[attr.data-disabled]': '_inert() ? "" : null',
		'[style.flex-grow]': '0',
		'[style.flex-shrink]': '0',
		'[style.touch-action]': '"none"',
		'(keydown)': '_keydown($event)',
		'(dblclick)': '_doubleClicked($event)',
	},
})
export class BrnResizableHandle implements BrnResizableHandleRef {
	protected readonly _group = inject(BRN_RESIZABLE_GROUP);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _generatedId = inject(BrnIds).next('brn-resizable-handle-');

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptionalId });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly withHandle = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly handleId = computed(() => this.id() ?? this._generatedId);
	protected readonly _inert = computed(
		() => this._group.options().disabled || this._group.context().inert.includes(this),
	);
	protected readonly _aria = computed(() => brnSeparatorAriaOf(this._group.state(), this._group.separationOf(this)));
	protected readonly _controls = computed(() => {
		const aria = this._aria();
		return aria !== null && (this._group.separationOf(this)?.panels[0].explicitId() ?? false)
			? aria.valueControls
			: null;
	});
	protected readonly _separatorState = computed(() => brnSeparatorState(this._group.state(), this));

	protected _keydown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		if (event.key === CYCLE_KEY) {
			const direction = event.shiftKey ? 'backward' : 'forward';
			if (brnConsumed(this._group.send({ type: 'cycle-key-pressed', handle: this, direction }))) {
				event.preventDefault();
			}
			return;
		}
		const key = resizeKey(event.key);
		if (key === null) return;
		const around = this._group.separationOf(this);
		const direction = brnReadingDirectionOf(this._document, this.element);
		const outcome = this._group.send({ type: 'key-pressed', handle: this, key, around, direction });
		if (brnConsumed(outcome)) event.preventDefault();
	}

	protected _doubleClicked(event: MouseEvent): void {
		if (event.defaultPrevented) return;
		this._group.send({ type: 'handle-double-clicked', handle: this, around: this._group.separationOf(this) });
	}
}
