import {
	ChangeDetectionStrategy,
	Component,
	computed,
	type ElementRef,
	input,
	linkedSignal,
	signal,
	viewChild,
} from '@angular/core';
import { FormControl, FormGroup, FormsModule, NgForm, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { BrnPopover, createBrnPopoverHandle } from '@spartan-ng/brain/popover-next';
import { HlmButton } from '@spartan-ng/helm/button-next';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { HlmLabel } from '@spartan-ng/helm/label-next';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import {
	createColumnHelper,
	createSortedRowModel,
	injectTable,
	rowSortingFeature,
	sortFn_alphanumeric,
	sortFn_basic,
	type SortingState,
	tableFeatures,
} from '@tanstack/angular-table';
import { injectVirtualizer } from '@tanstack/angular-virtual';
import { argsToTemplate, defineStories, type Story } from '../src/story';

@Component({
	selector: 'popover-next-signal-form',
	imports: [HlmPopoverImports, HlmButton, HlmLabel, HlmInput, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container
			hlmPopover
			(openChangeDetails)="dirty() && !$event.open && $event.reason !== 'close-press' && $event.cancel()"
		>
			<button id="edit-trigger" variant="outline" hlmPopoverTrigger hlmBtn>Edit name</button>
			<hlm-popover-content class="w-72 gap-3" *hlmPopoverPortal="let ctx">
				<label hlmLabel for="name">Name</label>
				<input hlmInput id="name" [formField]="profile.name" />
				<button id="save" variant="outline" hlmPopoverClose hlmBtn (click)="profile().reset()">Save</button>
			</hlm-popover-content>
		</ng-container>
	`,
})
class PopoverNextSignalForm {
	protected readonly profile = form(signal({ name: '' }));
	protected readonly dirty = () => this.profile().dirty();
}

@Component({
	selector: 'popover-next-reactive-form',
	imports: [HlmPopoverImports, HlmButton, HlmLabel, HlmInput, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container
			hlmPopover
			(openChangeDetails)="dirty() && !$event.open && $event.reason !== 'close-press' && $event.cancel()"
		>
			<button id="edit-trigger" variant="outline" hlmPopoverTrigger hlmBtn>Edit name</button>
			<hlm-popover-content class="w-72 gap-3" *hlmPopoverPortal="let ctx">
				<form [formGroup]="profile" class="contents">
					<label hlmLabel for="name">Name</label>
					<input hlmInput id="name" formControlName="name" />
					<button id="save" type="button" variant="outline" hlmPopoverClose hlmBtn (click)="profile.markAsPristine()">
						Save
					</button>
				</form>
			</hlm-popover-content>
		</ng-container>
	`,
})
class PopoverNextReactiveForm {
	protected readonly profile = new FormGroup({ name: new FormControl('') });
	protected readonly dirty = () => this.profile.dirty;
}

@Component({
	selector: 'popover-next-template-form',
	imports: [HlmPopoverImports, HlmButton, HlmLabel, HlmInput, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container
			hlmPopover
			(openChangeDetails)="dirty() && !$event.open && $event.reason !== 'close-press' && $event.cancel()"
		>
			<button id="edit-trigger" variant="outline" hlmPopoverTrigger hlmBtn>Edit name</button>
			<hlm-popover-content class="w-72 gap-3" *hlmPopoverPortal="let ctx">
				<form #profile="ngForm" class="contents">
					<label hlmLabel for="name">Name</label>
					<input hlmInput id="name" name="name" ngModel />
					<button
						id="save"
						type="button"
						variant="outline"
						hlmPopoverClose
						hlmBtn
						(click)="profile.form.markAsPristine()"
					>
						Save
					</button>
				</form>
			</hlm-popover-content>
		</ng-container>
	`,
})
class PopoverNextTemplateForm {
	private readonly _profile = viewChild(NgForm);
	protected readonly dirty = () => this._profile()?.dirty ?? false;
}

interface TanstackUser {
	id: string;
	name: string;
	joined: number;
}

const tanstackNames = ['Ada', 'Grace', 'Alan', 'Edsger', 'Barbara', 'Donald', 'Margaret', 'Ken', 'Dennis', 'Radia'];
const tanstackFeatures = tableFeatures({
	rowSortingFeature,
	sortedRowModel: createSortedRowModel(),
	sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});
const tanstackColumns = createColumnHelper<typeof tanstackFeatures, TanstackUser>();
type TanstackLayout = 'user' | 'position-follow' | 'position-close';
const tanstackLayouts: readonly { readonly value: TanstackLayout; readonly label: string }[] = [
	{ value: 'user', label: 'Keyed by user' },
	{ value: 'position-follow', label: 'Position, follow' },
	{ value: 'position-close', label: 'Position, close' },
];

@Component({
	selector: 'popover-next-tanstack-users',
	imports: [HlmPopoverImports, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="flex w-96 flex-col gap-2">
			<div class="flex gap-1" role="group" aria-label="Row keys">
				@for (option of layouts; track option.value) {
					<button
						[id]="'tanstack-layout-' + option.value"
						hlmBtn
						size="sm"
						[variant]="layout() === option.value ? 'default' : 'outline'"
						[attr.aria-pressed]="layout() === option.value"
						(click)="layout.set(option.value)"
					>
						{{ option.label }}
					</button>
				}
			</div>
			<div class="flex flex-wrap gap-2">
				<button id="tanstack-add" hlmBtn size="sm" variant="outline" (click)="signUpSoon()">
					{{ pending() ? 'Signing up...' : 'Sign someone up in 3s' }}
				</button>
				<button id="tanstack-delete-top" hlmBtn size="sm" variant="outline" (click)="deleteTopSoon()">
					{{ deletingTop() ? 'Deleting...' : 'Delete top row in 3s' }}
				</button>
				<button id="tanstack-sort" hlmBtn size="sm" variant="outline" (click)="toggleSort()">
					Sort by {{ sorting()[0].id === 'joined' ? 'name' : 'newest' }}
				</button>
			</div>
			<div #scroll id="tanstack-viewport" class="h-60 overflow-auto rounded-md border">
				<div class="relative" [style.height.px]="virtualizer.getTotalSize()">
					@for (item of virtualizer.getVirtualItems(); track item.key) {
						@let row = rows()[item.index];
						<div
							class="absolute inset-x-0 flex h-10 items-center justify-between border-b px-3 text-sm"
							[style.transform]="'translateY(' + item.start + 'px)'"
						>
							<span>{{ row.original.name }}</span>
							<button
								hlmPopoverTrigger
								hlmBtn
								size="sm"
								variant="ghost"
								[handle]="actions"
								[payload]="row.original"
								[id]="'actions-' + row.id"
								[attr.data-index]="item.index"
							>
								Actions
							</button>
						</div>
					}
				</div>
			</div>
		</div>
		<ng-container hlmPopover [handle]="actions" [triggerRenamed]="layout() === 'position-close' ? 'close' : 'follow'">
			<hlm-popover-content class="w-56 gap-2" *hlmPopoverPortal="let ctx; handle: actions">
				@if (ctx.payload; as user) {
					<button id="tanstack-delete" hlmBtn size="sm" variant="destructive" (click)="remove(user)">
						Delete {{ user.name }}
					</button>
					<button id="tanstack-delete-later" hlmBtn size="sm" variant="outline" (click)="removeSoon(user)">
						Delete {{ user.name }} in 3s
					</button>
				}
			</hlm-popover-content>
		</ng-container>
	`,
})
class PopoverNextTanstackUsers {
	public readonly mode = input<'follow' | 'close'>('follow');
	public readonly keyBy = input<'index' | 'id'>('index');
	protected readonly layouts = tanstackLayouts;
	protected readonly layout = linkedSignal<TanstackLayout>(() => {
		if (this.keyBy() === 'id') return 'user';
		return this.mode() === 'close' ? 'position-close' : 'position-follow';
	});
	protected readonly actions = createBrnPopoverHandle<TanstackUser>();
	protected readonly users = signal<TanstackUser[]>(
		tanstackNames.map((name, index) => ({ id: name.toLowerCase(), name, joined: index })),
	);
	protected readonly sorting = signal<SortingState>([{ id: 'joined', desc: true }]);
	protected readonly table = injectTable(() => ({
		features: tanstackFeatures,
		columns: tanstackColumns.columns([
			tanstackColumns.accessor('name', { sortFn: 'alphanumeric' }),
			tanstackColumns.accessor('joined', { sortFn: 'basic' }),
		]),
		data: this.users(),
		getRowId: (user) => user.id,
		state: { sorting: this.sorting() },
	}));
	protected readonly rows = computed(() => this.table.getRowModel().rows);
	private readonly _scroll = viewChild<ElementRef<HTMLDivElement>>('scroll');
	protected readonly virtualizer = injectVirtualizer(() => ({
		scrollElement: this._scroll(),
		count: this.rows().length,
		estimateSize: () => 40,
		getItemKey: this.layout() === 'user' ? (index: number) => this.rows()[index].id : (index: number) => index,
	}));
	protected readonly pending = signal(false);
	protected readonly deletingTop = signal(false);
	private _signups = 0;

	protected signUpSoon(): void {
		this.pending.set(true);
		setTimeout(() => this._addUser(), 3000);
	}

	private _addUser(): void {
		this.pending.set(false);
		this._signups++;
		const name = 'Zoe ' + this._signups;
		this.users.update((users) => [...users, { id: 'zoe-' + this._signups, name, joined: 100 + this._signups }]);
	}

	protected toggleSort(): void {
		this.sorting.update(([current]) => [
			current.id === 'joined' ? { id: 'name', desc: false } : { id: 'joined', desc: true },
		]);
	}

	protected remove(user: TanstackUser): void {
		this.users.update((users) => users.filter((candidate) => candidate.id !== user.id));
	}

	protected removeSoon(user: TanstackUser): void {
		setTimeout(() => this.remove(user), 3000);
	}

	protected deleteTopSoon(): void {
		this.deletingTop.set(true);
		setTimeout(() => {
			this.deletingTop.set(false);
			const top = this.rows()[0]?.original;
			if (top !== undefined) this.remove(top);
		}, 3000);
	}
}

export default defineStories<BrnPopover>({
	title: 'Popover Next',
	component: BrnPopover,
	args: {
		side: 'bottom',
		align: 'center',
	},
	imports: [HlmPopoverImports, HlmButton, HlmLabel, HlmInput, HlmTooltip],
});

const recycledRows = ['Ada', 'Grace', 'Linus', 'Margaret', 'Alan', 'Barbara', 'Dennis', 'Frances'];

@Component({
	selector: 'popover-next-recycled-rows',
	imports: [HlmPopoverImports, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="rows-viewport" class="h-40 w-56 overflow-auto rounded-md border" (scroll)="follow($event)">
			<div class="relative" [style.height.px]="rowCount * 40">
				<div class="absolute inset-x-0 flex flex-col" [style.top.px]="offset() * 40">
					@for (name of visible(); track $index) {
						<button
							hlmPopoverTrigger
							hlmBtn
							variant="ghost"
							class="h-10 justify-start rounded-none"
							[handle]="rows"
							[payload]="name"
							[id]="'row-' + name"
							[attr.data-slot]="$index"
						>
							Edit {{ name }}
						</button>
					}
				</div>
			</div>
		</div>
		<ng-container hlmPopover [handle]="rows" [triggerRenamed]="mode()">
			<hlm-popover-content class="w-56" *hlmPopoverPortal="let ctx; handle: rows">
				<p id="row-content" class="text-sm">Editing {{ ctx.payload }}</p>
			</hlm-popover-content>
		</ng-container>
	`,
})
class PopoverNextRecycledRows {
	public readonly mode = input<'follow' | 'close'>('follow');
	protected readonly rowCount = recycledRows.length;
	protected readonly rows = createBrnPopoverHandle<string>();
	protected readonly offset = signal(0);
	protected readonly visible = computed(() => recycledRows.slice(this.offset(), this.offset() + 4));

	protected follow(event: Event): void {
		const top = event.target instanceof HTMLElement ? event.target.scrollTop : 0;
		this.offset.set(Math.min(Math.floor(top / 40), recycledRows.length - 4));
	}
}

export const Default: Story<BrnPopover> = {
	notes: {
		try: 'Press Open Popover, then Outside Action. Open it again with Enter and close it with Escape or Close.',
		expect:
			'It opens labelled by its title with focus moving inside. A press outside closes it and still reaches Outside Action (the count goes up). It fades out without flashing back, and focus returns to the trigger.',
	},
	render: ({ ...args }) => ({
		props: { ...args, outsideClicks: 0 },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)}>
      <div class='flex flex-col items-center justify-center gap-4 py-80'>
        <div class='flex items-center gap-4'>
          <button id='edit-profile' variant='outline' hlmPopoverTrigger hlmBtn>Open Popover</button>
          <button id='outside-action' variant='outline' hlmBtn (click)='outsideClicks = outsideClicks + 1'>Outside Action</button>
        </div>
        <p id='outside-click-count'>Outside clicks: {{ outsideClicks }}</p>
      </div>
      <hlm-popover-content class='w-80 gap-4' *hlmPopoverPortal='let ctx'>
        <hlm-popover-header>
          <h4 hlmPopoverTitle>Dimensions</h4>
          <p hlmPopoverDescription>Set the dimensions for the layer.</p>
        </hlm-popover-header>
        <div class='grid grid-cols-3 items-center gap-4'>
          <label hlmLabel for='width'>Width</label>
          <input hlmInput id='width' [defaultValue]="'100%'" class='col-span-2 h-8' />
        </div>
        <button id='popover-close' variant='outline' hlmPopoverClose hlmBtn>Close</button>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** Open from the start: as with Base UI, the server leaves the content out and the browser shows it once the page has hydrated. */
export const DefaultOpen: Story<BrnPopover> = {
	notes: {
		try: 'Reload the page and watch the open popover, then press Close.',
		expect:
			'The page hydrates without errors and the popover then appears next to its trigger, which points at it with aria-controls. Close closes it.',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover [defaultOpen]='true' ${argsToTemplate(args)}>
      <div class='flex justify-center py-40'>
        <button id='default-open-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Dimensions</button>
      </div>
      <hlm-popover-content class='w-64 gap-2' *hlmPopoverPortal='let ctx'>
        <h4 hlmPopoverTitle>Dimensions</h4>
        <p id='default-open-text' class='text-sm'>Open from the start.</p>
        <button id='default-open-close' variant='outline' hlmPopoverClose hlmBtn>Close</button>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** Escape closes the popover while a tooltip inside it is open. */
export const EscapeWithTooltip: Story<BrnPopover> = {
	notes: {
		try: 'Press Settings, hover Hover me until its tooltip shows, then press Escape.',
		expect: 'One Escape closes the popover even though the tooltip inside it is open.',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)}>
      <div class='flex justify-center py-40'>
        <button id='tooltip-popover-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Settings</button>
      </div>
      <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx'>
        <button id='tooltip-button' [hlmTooltip]="'Saved automatically'" variant='outline' hlmBtn>Hover me</button>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** Compared with `popover--wide-centered-near-edge` (spartan-ng/spartan#1866). */
export const WideCenteredNearEdge: Story<BrnPopover> = {
	notes: {
		try: 'Press Pick dates near the right edge.',
		expect: 'The 560px content moves inward to stay in the viewport and keeps its width (spartan-ng/spartan#1866).',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)}>
      <div class='flex justify-end py-40 pr-2'>
        <button id='wide-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Pick dates</button>
      </div>
      <hlm-popover-content class='w-[560px] max-w-none' *hlmPopoverPortal='let ctx'>
        <p id='wide-content' class='text-sm'>A range picker is about this wide.</p>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** Compared with `popover--non-button-trigger` (spartan-ng/spartan#1781). */
export const NonButtonTrigger: Story<BrnPopover> = {
	notes: {
		try: 'Click the Ada Lovelace card, then focus it and press Enter.',
		expect: 'A plain card works as a trigger from the mouse and from the keyboard (spartan-ng/spartan#1781).',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)}>
      <div class='flex justify-center py-40'>
        <div id='card-trigger' hlmPopoverTrigger class='rounded-md border p-4'>Ada Lovelace</div>
      </div>
      <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx'>
        <p id='card-content' class='text-sm'>Opened from a card.</p>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** A popover inside a popover: pressing inside the inner one keeps both open, Escape closes the top one. */
export const NestedPopover: Story<BrnPopover> = {
	notes: {
		try: 'Open Outer, then Inner, press the button inside the inner popover, then press Escape twice.',
		expect: 'Pressing inside the inner popover keeps both open. Escape closes the inner one first, then the outer.',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)}>
      <div class='flex justify-center py-40'>
        <button id='outer-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Outer</button>
      </div>
      <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx'>
        <p class='text-sm'>Outer popover</p>
        <ng-container hlmPopover side='right'>
          <button id='inner-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Inner</button>
          <hlm-popover-content class='w-48' *hlmPopoverPortal='let inner'>
            <button id='inner-action' variant='outline' hlmBtn>Inside the inner popover</button>
          </hlm-popover-content>
        </ng-container>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/**
 * spartan-ng/spartan#1103 and #703: with unsaved changes, outside presses and Escape are
 * cancelled; the Save button still closes. 1.x has no way to stop a close.
 */
export const CancelClose: Story<BrnPopover> = {
	notes: {
		try: 'Press Edit name, type in the field, then press outside or Escape. Then press Save.',
		expect:
			'With unsaved text the outside press and Escape are cancelled and it stays open. Save closes it (spartan-ng/spartan#1103).',
	},
	render: ({ ...args }) => ({
		props: { ...args, dirty: false },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)} (openChangeDetails)="dirty && !$event.open && $event.reason !== 'close-press' && $event.cancel()">
      <div class='flex justify-center py-40'>
        <button id='edit-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Edit name</button>
      </div>
      <hlm-popover-content class='w-72 gap-3' *hlmPopoverPortal='let ctx'>
        <label hlmLabel for='name'>Name</label>
        <input hlmInput id='name' (input)='dirty = true' />
        <button id='save' variant='outline' hlmPopoverClose hlmBtn (click)='dirty = false'>Save</button>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** `CancelClose` with a signal form: `form().dirty()` decides whether a close is cancelled. */
export const CancelCloseSignalForm: Story<BrnPopover> = {
	notes: {
		try: 'Press Edit name, type, then press outside or Escape; then Save. Also try an outside press without typing.',
		expect:
			'A dirty signal form cancels the close; Save closes it. A pristine form closes on an outside press, also after a save.',
	},
	imports: [PopoverNextSignalForm],
	render: () => ({
		template: `<div class='flex justify-center py-40'><popover-next-signal-form /></div>`,
	}),
};

/** `CancelClose` with a reactive form: `FormGroup.dirty` decides. */
export const CancelCloseReactiveForm: Story<BrnPopover> = {
	notes: {
		try: 'Press Edit name, type, then press outside or Escape; then Save. Also try an outside press without typing.',
		expect:
			'A dirty FormGroup cancels the close; Save closes it. A pristine form closes on an outside press, also after a save.',
	},
	imports: [PopoverNextReactiveForm],
	render: () => ({
		template: `<div class='flex justify-center py-40'><popover-next-reactive-form /></div>`,
	}),
};

/** `CancelClose` with a template-driven form: `NgForm.dirty` decides. */
export const CancelCloseTemplateForm: Story<BrnPopover> = {
	notes: {
		try: 'Press Edit name, type, then press outside or Escape; then Save. Also try an outside press without typing.',
		expect:
			'A dirty NgForm cancels the close; Save closes it. A pristine form closes on an outside press, also after a save.',
	},
	imports: [PopoverNextTemplateForm],
	render: () => ({
		template: `<div class='flex justify-center py-40'><popover-next-template-form /></div>`,
	}),
};

/** Compared with `popover--near-viewport-edge`: shifted into the viewport, then follows its trigger. */
export const NearViewportEdge: Story<BrnPopover> = {
	notes: {
		try: 'Scroll down to Edge, open it, then scroll so the trigger leaves the view.',
		expect:
			'The content keeps its own width, is shifted into the viewport, then follows its trigger out of view instead of sticking to the edge.',
	},
	args: {
		align: 'start',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)}>
      <div class='flex justify-end py-[900px]'>
        <button id='edge-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Edge</button>
      </div>
      <hlm-popover-content class='w-80' *hlmPopoverPortal='let ctx'>
        <p id='edge-content' class='text-sm'>Content wider than its trigger.</p>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** Compared with `popover--close-on-scroll`: `scrollBehavior='close'` closes it when the page scrolls. */
export const CloseOnScroll: Story<BrnPopover> = {
	notes: {
		try: 'Scroll down to Closes on scroll, open it, then scroll the page.',
		expect: "scrollBehavior='close' closes the popover as soon as the page scrolls.",
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <ng-container hlmPopover ${argsToTemplate(args)} scrollBehavior='close'>
      <div class='flex justify-center py-[900px]'>
        <button id='closing-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Closes on scroll</button>
      </div>
      <hlm-popover-content class='w-80' *hlmPopoverPortal='let ctx'>
        <p id='closing-content' class='text-sm'>Dismissed as soon as the page scrolls.</p>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/** Compared with `popover--scroll-container`: follows a trigger inside a container that scrolls on its own. */
export const ScrollContainer: Story<BrnPopover> = {
	notes: {
		try: 'Open the popover inside the bordered box, then scroll the box.',
		expect: 'The panel stays on its trigger while the container scrolls.',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <div id='scroll-container' class='h-64 w-full overflow-y-auto rounded-md border'>
      <div class='h-[180px]'></div>
      <div class='flex justify-center'>
        <ng-container hlmPopover ${argsToTemplate(args)}>
          <button id='scroll-trigger' variant='outline' hlmPopoverTrigger hlmBtn>Open Popover</button>
          <hlm-popover-content class='w-80' *hlmPopoverPortal='let ctx'>
            <p id='scroll-content' class='text-sm'>This panel follows its trigger while the container scrolls.</p>
          </hlm-popover-content>
        </ng-container>
      </div>
      <div class='h-[180px]'></div>
    </div>
    `,
	}),
};

/** `openOnHover` opens after `delay` and closes `closeDelay` after the pointer leaves trigger and popup. */
export const Hover: Story<BrnPopover> = {
	notes: {
		try: 'Rest the pointer on Hover me and move into the popup; then try Slow hover and leave it. Click a trigger and leave.',
		expect:
			'It opens after the delay, stays open while crossing into the popup and closes after closeDelay. A click keeps it open after the pointer leaves. A touch pointer does not open it.',
	},
	render: ({ ...args }) => ({
		props: { ...args },
		template: `
    <div class='flex justify-center gap-24 py-40'>
      <ng-container hlmPopover ${argsToTemplate(args)}>
        <button id='hover-trigger' variant='outline' hlmPopoverTrigger openOnHover hlmBtn>Hover me</button>
        <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx'>
          <p class='text-sm'>Opened on hover. <a id='hover-link' href='#hover' class='underline'>A link</a></p>
        </hlm-popover-content>
      </ng-container>
      <ng-container hlmPopover ${argsToTemplate(args)}>
        <button id='slow-trigger' variant='outline' hlmPopoverTrigger openOnHover delay='1000' closeDelay='500' hlmBtn>
          Slow hover
        </button>
        <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx'>
          <p id='slow-content' class='text-sm'>Opens after a second, closes half a second after you leave.</p>
        </hlm-popover-content>
      </ng-container>
    </div>
    `,
	}),
};

/** Triggers outside the popover share it through a handle; the popup opens next to whichever was pressed and shows its payload. */
export const DetachedTriggers: Story<BrnPopover> = {
	notes: {
		try: 'Press Bold, then Italic, then Link.',
		expect: 'One popup opens next to whichever trigger was pressed and shows its payload.',
	},
	render: ({ ...args }) => ({
		props: { ...args, toolbar: createBrnPopoverHandle() },
		template: `
    <div class='flex justify-center gap-6 py-40'>
      <button id='detached-bold' variant='outline' hlmPopoverTrigger [handle]='toolbar' payload='Bold' hlmBtn>Bold</button>
      <button id='detached-italic' variant='outline' hlmPopoverTrigger [handle]='toolbar' payload='Italic' hlmBtn>Italic</button>
      <button id='detached-link' variant='outline' hlmPopoverTrigger [handle]='toolbar' payload='Link' hlmBtn>Link</button>
    </div>
    <ng-container hlmPopover ${argsToTemplate(args)} [handle]='toolbar'>
      <hlm-popover-content class='w-64' *hlmPopoverPortal='let ctx; handle: toolbar'>
        <p id='detached-content' class='text-sm'>{{ ctx.payload }} settings. One popover, three triggers.</p>
      </hlm-popover-content>
    </ng-container>
    `,
	}),
};

/**
 * Four buttons show a window of eight rows and are reused as you scroll the box, the way a virtual
 * list reuses them, so each button's id changes. Open a row, then scroll: the popup stays with its
 * row. It hides while the row is out of view and comes back when you scroll back.
 */
export const RecycledRowsFollow: Story<BrnPopover> = {
	notes: {
		try: 'Press Edit Ada, then scroll the list down and back up.',
		expect: "The popup stays with Ada's row: it hides while the row is scrolled out of view and comes back with it.",
	},
	imports: [PopoverNextRecycledRows],
	render: () => ({
		template: `<div class='flex justify-center py-20'><popover-next-recycled-rows mode='follow' /></div>`,
	}),
};

/** Same rows, but scrolling closes the popup when its button moves to another row. */
export const RecycledRowsClose: Story<BrnPopover> = {
	notes: {
		try: 'Press Edit Ada, then scroll the list.',
		expect: 'The popup closes when its button is reused for another row.',
	},
	imports: [PopoverNextRecycledRows],
	render: () => ({
		template: `<div class='flex justify-center py-20'><popover-next-recycled-rows mode='close' /></div>`,
	}),
};

/**
 * A real TanStack Table with TanStack Virtual. Rows are keyed by position, the virtualizer's
 * default. Press "Sign someone up in 3s", then open the actions on the top row. When the new user
 * arrives they take the top row's button, and the open menu moves down with its user.
 *
 * The buttons on top switch between the three ways to key rows. "Delete top row in 3s" removes the
 * row at the top, and "Delete ... in 3s" in the menu removes the menu's own user while it is open.
 */
export const TanstackKeyedByPositionFollow: Story<BrnPopover> = {
	notes: {
		try: 'Press Sign someone up in 3s, then open Actions on the top row and wait. Also try a delete from the menu.',
		expect: 'When the new user arrives the open menu moves down with its user. Deleting the open user hides the menu.',
	},
	imports: [PopoverNextTanstackUsers],
	render: () => ({
		template: `<div class='flex justify-center py-20'><popover-next-tanstack-users mode='follow' keyBy='index' /></div>`,
	}),
};

/** Same table, keyed by position, but the menu closes when its button moves to another user. */
export const TanstackKeyedByPositionClose: Story<BrnPopover> = {
	notes: {
		try: 'Press Sign someone up in 3s, then open Actions on the top row and wait.',
		expect: "When the new user takes the top row's button the open menu closes.",
	},
	imports: [PopoverNextTanstackUsers],
	render: () => ({
		template: `<div class='flex justify-center py-20'><popover-next-tanstack-users mode='close' keyBy='index' /></div>`,
	}),
};

/**
 * Same table, keyed by user id. Each button stays with its user, so no id ever changes: the menu
 * moves down with its user and keeps offering the right delete.
 */
export const TanstackKeyedByUser: Story<BrnPopover> = {
	notes: {
		try: 'Press Sign someone up in 3s, then open Actions on the top row and wait.',
		expect: 'Rows are keyed by user, so no id changes: the menu moves down with its user and keeps the right delete.',
	},
	imports: [PopoverNextTanstackUsers],
	render: () => ({
		template: `<div class='flex justify-center py-20'><popover-next-tanstack-users keyBy='id' /></div>`,
	}),
};
