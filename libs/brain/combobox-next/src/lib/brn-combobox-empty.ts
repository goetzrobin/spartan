import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	ElementRef,
	Injector,
	NgZone,
	afterNextRender,
	inject,
} from '@angular/core';
import { type BrnTimeCommand, BrnTimeExecutor, brnProgram } from '@spartan-ng/brain/core';
import { BrnComboboxStore } from './brn-combobox-store';
import {
	BRN_COMBOBOX_LIVE_REGION_QUIET,
	type BrnComboboxLiveRegionCommand,
	nextBrnComboboxLiveRegion,
} from './model/brn-combobox-live-region';

const MARKER = '\u2060';
const RESET = 'live-region-reset';

type ResetWait = BrnTimeCommand<typeof RESET>;

function lastText(root: HTMLElement): Text | null {
	const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	let found: Text | null = null;
	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		if (node instanceof Text && node.data !== '') found = node;
	}
	return found;
}

@Directive({
	selector: '[brnComboboxEmptyRegion]',
	exportAs: 'brnComboboxEmptyRegion',
	host: {
		role: 'status',
		'aria-live': 'polite',
		'aria-atomic': 'true',
	},
})
export class BrnComboboxEmptyRegion {
	public readonly empty = inject(BrnComboboxStore).empty;
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _time = new BrnTimeExecutor<ResetWait>({
		destroyRef: inject(DestroyRef),
		zone: inject(NgZone),
		finished: () => {
			this._program.send({ type: 'marker-elapsed' });
		},
	});
	private readonly _program = brnProgram({
		initial: BRN_COMBOBOX_LIVE_REGION_QUIET,
		update: nextBrnComboboxLiveRegion,
		run: (command: BrnComboboxLiveRegionCommand) => {
			this._run(command);
		},
	});

	constructor() {
		afterNextRender(
			() => {
				this._program.send({ type: 'region-mounted', hasText: lastText(this._element) !== null });
			},
			{ injector: inject(Injector) },
		);
		inject(DestroyRef).onDestroy(() => {
			this._program.send({ type: 'region-destroyed' });
		});
	}

	private _run(command: BrnComboboxLiveRegionCommand): void {
		switch (command.type) {
			case 'mark-text': {
				const text = lastText(this._element);
				if (text !== null) text.data = `${text.data}${MARKER}`;
				return;
			}
			case 'unmark-text': {
				const text = lastText(this._element);
				if (text?.data.endsWith(MARKER)) text.data = text.data.slice(0, -MARKER.length);
				return;
			}
			case 'start-timer': {
				this._time.run({ type: 'after-delay', delay: command.duration, token: RESET });
				return;
			}
			case 'cancel-timer': {
				this._time.cancel(RESET);
				return;
			}
		}
	}
}

@Component({
	selector: '[brnComboboxEmpty],brn-combobox-empty',
	exportAs: 'brnComboboxEmpty',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnComboboxEmptyRegion],
	template: '@if (_region.empty()) {<ng-content />}',
})
export class BrnComboboxEmpty {
	protected readonly _region = inject(BrnComboboxEmptyRegion);
}
