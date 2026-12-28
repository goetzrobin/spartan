import {
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	Directive,
	ElementRef,
	HostAttributeToken,
	inject,
	input,
	type Signal,
	viewChild,
} from '@angular/core';
import { brnDefaultButtonType } from '@spartan-ng/brain/core';
import { injectBrnToastProvider } from './brn-toast-provider';
import { type BrnToastRoot, injectBrnToastRoot } from './brn-toast-root';
import { brnToastActionRendered, type BrnToastLabelSource } from './model/brn-toast-labels';
import type { BrnToastCloseFocus } from './model/brn-toast-model';

interface BrnToastActionBindings {
	readonly id: Signal<string | null>;
	readonly disabled: Signal<boolean>;
	readonly children: Signal<string | null>;
	click(): void;
}

function actionBindings(root: BrnToastRoot, disabled: Signal<boolean>): BrnToastActionBindings {
	const hostId = inject(new HostAttributeToken('id'), { optional: true });
	const isDisabled = computed(() => disabled() || (root.actionProps()?.disabled ?? false));
	return {
		id: computed(() => root.actionProps()?.id ?? hostId),
		disabled: isDisabled,
		children: computed(() => root.actionProps()?.children ?? null),
		click: () => {
			if (!isDisabled()) root.actionProps()?.onClick?.();
		},
	};
}

@Directive({
	selector: 'button[brnToastAction]',
	exportAs: 'brnToastAction',
	host: {
		'[attr.data-type]': '_root.type()',
		'[attr.id]': '_action.id()',
		'[disabled]': '_action.disabled()',
		'[hidden]': '_action.children() === ""',
		'(click)': '_action.click()',
	},
})
export class BrnToastAction {
	protected readonly _root = injectBrnToastRoot('BrnToastAction');

	public readonly disabled = input(false, { transform: booleanAttribute });

	protected readonly _action = actionBindings(this._root, this.disabled);

	constructor() {
		brnDefaultButtonType();
	}
}

@Component({
	selector: 'brn-toast-action',
	exportAs: 'brnToastAction',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		role: 'button',
		'[attr.tabindex]': '_action.disabled() ? -1 : 0',
		'[attr.aria-disabled]': '_action.disabled() ? "true" : null',
		'[attr.data-type]': '_root.type()',
		'[attr.id]': '_action.id()',
		'[hidden]': '!_rendered()',
		'(click)': '_action.click()',
		'(keydown)': '_keydown($event)',
		'(keyup)': '_keyup($event)',
	},
	template: `
		@if (_action.children() !== null) {
			{{ _action.children() }}
		} @else {
			<ng-content><ng-container #fallback /></ng-content>
		}
	`,
})
export class BrnToastActionElement {
	protected readonly _root = injectBrnToastRoot('BrnToastActionElement');
	private readonly _fallback = viewChild('fallback', { read: ElementRef });

	public readonly disabled = input(false, { transform: booleanAttribute });

	protected readonly _action = actionBindings(this._root, this.disabled);
	protected readonly _source = computed<BrnToastLabelSource>(() =>
		this._fallback() === undefined ? 'projected' : 'fallback',
	);
	protected readonly _rendered = computed(() => brnToastActionRendered(this._source(), this._action.children()));

	protected _keydown(event: KeyboardEvent): void {
		if (this._action.disabled() || event.target !== event.currentTarget) return;
		if (event.key !== 'Enter' && event.key !== ' ') return;
		if (event.defaultPrevented) return;
		event.preventDefault();
		if (event.key === 'Enter') this._activate(event);
	}

	protected _keyup(event: KeyboardEvent): void {
		if (this._action.disabled() || event.target !== event.currentTarget) return;
		if (event.key === ' ' && !event.defaultPrevented) this._activate(event);
	}

	private _activate(event: KeyboardEvent): void {
		if (event.currentTarget instanceof HTMLElement) event.currentTarget.click();
	}
}

@Directive({
	selector: 'button[brnToastClose]',
	exportAs: 'brnToastClose',
	host: {
		'[attr.data-type]': '_root.type()',
		'[attr.aria-hidden]': '_root.closeHidden() ? "true" : null',
		'(click)': '_root.close()',
		'(focus)': '_focusChanged("focused")',
		'(blur)': '_focusChanged("unfocused")',
	},
})
export class BrnToastClose {
	protected readonly _root = injectBrnToastRoot('BrnToastClose');
	private readonly _provider = injectBrnToastProvider('BrnToastClose');

	constructor() {
		brnDefaultButtonType();
	}

	protected _focusChanged(focus: BrnToastCloseFocus): void {
		this._provider.send({ type: 'close-focus-changed', id: this._root.id(), focus });
	}
}
