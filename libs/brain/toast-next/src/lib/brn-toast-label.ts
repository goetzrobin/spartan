import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	type OnInit,
	type Signal,
	viewChild,
} from '@angular/core';
import { type BrnToastRoot, injectBrnToastRoot } from './brn-toast-root';
import { type BrnToastLabelPart, brnToastLabelRendered, type BrnToastLabelSource } from './model/brn-toast-labels';

function registerLabelPart(
	root: BrnToastRoot,
	part: BrnToastLabelPart,
	source: BrnToastLabelSource,
	destroyRef: DestroyRef,
): void {
	root.labelPartChanged({ type: 'part-mounted', part, source });
	destroyRef.onDestroy(() => {
		root.labelPartChanged({ type: 'part-unmounted', part, source });
	});
}

@Directive({
	selector: '[brnToastTitle]',
	exportAs: 'brnToastTitle',
	host: {
		'[id]': '_root.baseId() + "-title"',
		'[attr.data-type]': '_root.type()',
	},
})
export class BrnToastTitle {
	protected readonly _root = injectBrnToastRoot('BrnToastTitle');

	constructor() {
		registerLabelPart(this._root, 'title', 'projected', inject(DestroyRef));
	}
}

@Directive({
	selector: '[brnToastDescription]',
	exportAs: 'brnToastDescription',
	host: {
		'[id]': '_root.baseId() + "-description"',
		'[attr.data-type]': '_root.type()',
	},
})
export class BrnToastDescription {
	protected readonly _root = injectBrnToastRoot('BrnToastDescription');

	constructor() {
		registerLabelPart(this._root, 'description', 'projected', inject(DestroyRef));
	}
}

interface BrnToastLabelElementParts {
	readonly rendered: Signal<boolean>;
	readonly id: Signal<string | null>;
	readonly text: Signal<string | null>;
	register(): void;
}

function labelElement(
	root: BrnToastRoot,
	part: BrnToastLabelPart,
	fallback: Signal<unknown>,
): BrnToastLabelElementParts {
	const destroyRef = inject(DestroyRef);
	const source = computed<BrnToastLabelSource>(() => (fallback() === undefined ? 'projected' : 'fallback'));
	const text = computed(() => root.labelText(part));
	const rendered = computed(() => brnToastLabelRendered(source(), text()));
	return {
		rendered,
		text,
		id: computed(() => (rendered() ? `${root.baseId()}-${part}` : null)),
		register: () => {
			registerLabelPart(root, part, source(), destroyRef);
		},
	};
}

@Component({
	selector: 'brn-toast-title',
	exportAs: 'brnToastTitle',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		role: 'heading',
		'aria-level': '2',
		'[attr.id]': '_label.id()',
		'[hidden]': '!_label.rendered()',
		'[attr.data-type]': '_root.type()',
	},
	template: '<ng-content><ng-container #fallback>{{ _label.text() }}</ng-container></ng-content>',
})
export class BrnToastTitleElement implements OnInit {
	protected readonly _root = injectBrnToastRoot('BrnToastTitleElement');
	private readonly _fallback = viewChild('fallback', { read: ElementRef });
	protected readonly _label = labelElement(this._root, 'title', this._fallback);

	ngOnInit(): void {
		this._label.register();
	}
}

@Component({
	selector: 'brn-toast-description',
	exportAs: 'brnToastDescription',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.id]': '_label.id()',
		'[hidden]': '!_label.rendered()',
		'[attr.data-type]': '_root.type()',
	},
	template: '<ng-content><ng-container #fallback>{{ _label.text() }}</ng-container></ng-content>',
})
export class BrnToastDescriptionElement implements OnInit {
	protected readonly _root = injectBrnToastRoot('BrnToastDescriptionElement');
	private readonly _fallback = viewChild('fallback', { read: ElementRef });
	protected readonly _label = labelElement(this._root, 'description', this._fallback);

	ngOnInit(): void {
		this._label.register();
	}
}
