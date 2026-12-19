import {
	booleanAttribute,
	computed,
	contentChild,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	untracked,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { BrnCommandGroupLabel } from './brn-command-group-label';
import { BRN_COMMAND_GROUP, type BrnCommandGroupRef, injectBrnCommand } from './brn-command-token';

@Directive({
	selector: '[brnCommandGroup]',
	exportAs: 'brnCommandGroup',
	providers: [{ provide: BRN_COMMAND_GROUP, useExisting: forwardRef(() => BrnCommandGroup) }],
	host: {
		role: 'group',
		'[id]': 'key',
		'[hidden]': '_command.groupHidden(key)',
		'[attr.aria-labelledby]': '_labelId()',
	},
})
export class BrnCommandGroup implements BrnCommandGroupRef, OnChanges, OnInit {
	protected readonly _command = injectBrnCommand('brnCommandGroup');
	private readonly _parent = inject(BRN_COMMAND_GROUP, { optional: true, skipSelf: true });
	public readonly key = inject(BrnIds).next('brn-command-group-');

	public readonly forceMount = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _label = contentChild(BrnCommandGroupLabel);
	protected readonly _labelId = computed(() => this._label()?.id() ?? null);

	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._command.groupRemoved(this.key);
	});

	public ngOnInit(): void {
		this._registered();
	}

	public ngOnChanges(): void {
		this._registered();
	}

	private _registered(): void {
		this._command.groupRegistered(this.key, this._parent?.key ?? null, untracked(this.forceMount));
	}
}
