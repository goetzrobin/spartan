import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { BrnSelect } from '@spartan-ng/brain/select-next';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelect, HlmSelectImports } from '@spartan-ng/helm/select-next';
import { defineStories, type Story } from '../src/story';

const FRUITS = { apple: 'Apple', banana: 'Banana', blueberry: 'Blueberry', grapes: 'Grapes', pineapple: 'Pineapple' };

const FOOD = { ...FRUITS, carrot: 'Carrot', broccoli: 'Broccoli', spinach: 'Spinach' };

const ZONES = Array.from({ length: 30 }, (_, index) => ({ value: `utc${index - 11}`, label: `UTC ${index - 11}:00` }));

@Component({
	selector: 'select-next-form-story',
	imports: [HlmSelectImports, HlmButton, HlmLabel, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form class="flex w-56 flex-col items-start gap-4" [formGroup]="form" (ngSubmit)="submit()">
			<label for="form-fruit" hlmLabel>Favourite fruit</label>
			<hlm-select class="contents" formControlName="fruit" name="fruit" [items]="fruits">
				<button id="form-fruit" class="w-full" hlmSelectTrigger>
					<hlm-select-value placeholder="Select a fruit" />
					<hlm-select-trigger-icon />
				</button>
				<hlm-select-content id="form-fruit-list" *hlmSelectPortal>
					<hlm-select-group>
						<hlm-select-item id="form-apple" value="apple">Apple</hlm-select-item>
						<hlm-select-item id="form-banana" value="banana">Banana</hlm-select-item>
						<hlm-select-item id="form-grapes" value="grapes">Grapes</hlm-select-item>
					</hlm-select-group>
				</hlm-select-content>
			</hlm-select>
			<div class="flex gap-2">
				<button id="submit" type="submit" hlmBtn>Submit</button>
				<button id="reset" type="button" variant="outline" hlmBtn (click)="form.reset()">Reset</button>
			</div>
		</form>
		<p class="mt-4 text-sm" data-testid="status">{{ form.status }}</p>
		<p class="text-sm" data-testid="value">{{ form.value.fruit ?? 'none' }}</p>
		<p class="text-sm" data-testid="submitted">{{ submitted() }}</p>
	`,
})
class SelectNextFormStory {
	protected readonly fruits = FRUITS;
	protected readonly form = new FormGroup({
		fruit: new FormControl<string | null>(null, { validators: [Validators.required] }),
	});
	protected readonly submitted = signal('nothing submitted');

	protected submit(): void {
		this.submitted.set(this.form.valid ? `submitted ${String(this.form.value.fruit)}` : 'invalid');
	}
}

export default defineStories<BrnSelect>({
	title: 'Select Next',
	component: HlmSelect,
	imports: [HlmSelectImports, HlmLabel, HlmButton, SelectNextFormStory],
});

/** A trigger that shows the chosen value and opens a list of options over it, with the chosen option on the value. */
export const Default: Story<BrnSelect> = {
	notes: {
		try: 'Press the trigger, move with the arrow keys, Home, End and typing, then press Enter. Open it again and press Escape.',
		expect:
			'The list opens over the trigger, as wide as the trigger, with the chosen option (the first one while nothing is chosen) on the value. Enter or a click picks the option, shows its label in the trigger and closes the list. Escape closes it and returns focus to the trigger.',
	},
	render: () => ({
		props: { fruits: FRUITS },
		template: `
    <div class='flex flex-col items-center gap-2 py-40'>
      <label for='fruit' hlmLabel>Fruit</label>
      <hlm-select class='contents' [items]='fruits'>
        <button id='fruit' class='w-48' hlmSelectTrigger>
          <hlm-select-value placeholder='Select a fruit' />
          <hlm-select-trigger-icon />
        </button>
        <hlm-select-content id='fruit-list' *hlmSelectPortal>
          <hlm-select-group>
            <hlm-select-item id='apple' value='apple'>Apple</hlm-select-item>
            <hlm-select-item id='banana' value='banana'>Banana</hlm-select-item>
            <hlm-select-item id='blueberry' value='blueberry'>Blueberry</hlm-select-item>
            <hlm-select-item id='grapes' value='grapes'>Grapes</hlm-select-item>
            <hlm-select-item id='pineapple' value='pineapple'>Pineapple</hlm-select-item>
          </hlm-select-group>
        </hlm-select-content>
      </hlm-select>
      <button id='after' variant='ghost' hlmBtn>After</button>
    </div>
    `,
	}),
};

/** A list that opens below the trigger instead of over it. */
export const Anchored: Story<BrnSelect> = {
	notes: {
		try: 'Press the trigger, choose Banana, then press the trigger again.',
		expect:
			'The list opens below the trigger both times and never covers it. Banana is highlighted when the list opens again.',
	},
	render: () => ({
		props: { fruits: FRUITS },
		template: `
    <div class='flex flex-col items-center gap-2 py-40'>
      <label for='anchored-fruit' hlmLabel>Fruit</label>
      <hlm-select class='contents' [items]='fruits' [alignItemWithTrigger]='false'>
        <button id='anchored-fruit' class='w-48' hlmSelectTrigger>
          <hlm-select-value placeholder='Select a fruit' />
          <hlm-select-trigger-icon />
        </button>
        <hlm-select-content id='anchored-fruit-list' *hlmSelectPortal>
          <hlm-select-group>
            <hlm-select-item id='anchored-apple' value='apple'>Apple</hlm-select-item>
            <hlm-select-item id='anchored-banana' value='banana'>Banana</hlm-select-item>
            <hlm-select-item id='anchored-grapes' value='grapes'>Grapes</hlm-select-item>
          </hlm-select-group>
        </hlm-select-content>
      </hlm-select>
    </div>
    `,
	}),
};

/** A field at the top of the popup that filters the options as you type. */
export const Filterable: Story<BrnSelect> = {
	notes: {
		try: 'Press the trigger and type "an". Type "x", then press the clear button.',
		expect:
			'The list opens below the trigger with focus in the field. "an" leaves Banana and Pineapple. "anx" leaves no option and shows "No fruit found". The clear button empties the field, brings every option back and keeps focus in the field.',
	},
	render: () => ({
		props: { fruits: FRUITS },
		template: `
    <div class='flex flex-col items-center gap-2 py-40'>
      <label for='filter-fruit' hlmLabel>Fruit</label>
      <div class='contents' hlmSelectFilterProvider>
        <hlm-select class='contents' [items]='fruits'>
          <button id='filter-fruit' class='w-48' hlmSelectTrigger>
            <hlm-select-value placeholder='Select a fruit' />
            <hlm-select-trigger-icon />
          </button>
          <hlm-select-content id='filter-fruit-content' *hlmSelectPortal>
            <input id='filter-fruit-input' hlmSelectInput aria-label='Filter fruit' placeholder='Search fruit' />
            <button id='filter-fruit-clear' hlmSelectClear aria-label='Clear filter'>x</button>
            <hlm-select-item id='filter-apple' value='apple'>Apple</hlm-select-item>
            <hlm-select-item id='filter-banana' value='banana'>Banana</hlm-select-item>
            <hlm-select-item id='filter-blueberry' value='blueberry'>Blueberry</hlm-select-item>
            <hlm-select-item id='filter-grapes' value='grapes'>Grapes</hlm-select-item>
            <hlm-select-item id='filter-pineapple' value='pineapple'>Pineapple</hlm-select-item>
            <hlm-select-empty>No fruit found</hlm-select-empty>
          </hlm-select-content>
        </hlm-select>
      </div>
    </div>
    `,
	}),
};

/** Two groups, each named by its label, with a separator between them. */
export const Groups: Story<BrnSelect> = {
	notes: {
		try: 'Open the list and move through it with the arrow keys.',
		expect:
			'The labels and the separator are skipped: only options are highlighted. A screen reader announces each group by its label.',
	},
	render: () => ({
		props: { food: FOOD },
		template: `
    <div class='flex flex-col items-center gap-2 py-40'>
      <label for='food' hlmLabel>Food</label>
      <hlm-select class='contents' [items]='food'>
        <button id='food' class='w-48' hlmSelectTrigger>
          <hlm-select-value placeholder='Select food' />
          <hlm-select-trigger-icon />
        </button>
        <hlm-select-content id='food-list' *hlmSelectPortal>
          <hlm-select-group id='fruits'>
            <hlm-select-label id='fruits-label'>Fruits</hlm-select-label>
            <hlm-select-item id='apple' value='apple'>Apple</hlm-select-item>
            <hlm-select-item id='banana' value='banana'>Banana</hlm-select-item>
          </hlm-select-group>
          <hlm-select-separator id='separator' />
          <hlm-select-group id='vegetables'>
            <hlm-select-label id='vegetables-label'>Vegetables</hlm-select-label>
            <hlm-select-item id='carrot' value='carrot'>Carrot</hlm-select-item>
            <hlm-select-item id='broccoli' value='broccoli'>Broccoli</hlm-select-item>
            <hlm-select-item id='spinach' value='spinach'>Spinach</hlm-select-item>
          </hlm-select-group>
        </hlm-select-content>
      </hlm-select>
    </div>
    `,
	}),
};

/** An option that cannot be chosen. */
export const DisabledItem: Story<BrnSelect> = {
	notes: {
		try: 'Open the list, click Banana, then move over it with the arrow keys and press Enter on it.',
		expect: 'Banana is dimmed. A click or Enter on it changes nothing and the list stays open.',
	},
	render: () => ({
		props: { fruits: FRUITS },
		template: `
    <div class='flex flex-col items-center gap-2 py-40'>
      <label for='fruit' hlmLabel>Fruit</label>
      <hlm-select class='contents' [items]='fruits'>
        <button id='fruit' class='w-48' hlmSelectTrigger>
          <hlm-select-value placeholder='Select a fruit' />
          <hlm-select-trigger-icon />
        </button>
        <hlm-select-content id='fruit-list' *hlmSelectPortal>
          <hlm-select-group>
            <hlm-select-item id='apple' value='apple'>Apple</hlm-select-item>
            <hlm-select-item id='banana' value='banana' disabled>Banana</hlm-select-item>
            <hlm-select-item id='grapes' value='grapes'>Grapes</hlm-select-item>
          </hlm-select-group>
        </hlm-select-content>
      </hlm-select>
    </div>
    `,
	}),
};

/** Several options can be chosen; the list stays open. */
export const Multiple: Story<BrnSelect> = {
	notes: {
		try: 'Open the list, click Apple and Grapes, click Apple again, then press Escape.',
		expect:
			'Each click toggles the option and its tick; the list stays open. The trigger lists the chosen labels, or the placeholder when none is chosen.',
	},
	render: () => ({
		props: { fruits: FRUITS },
		template: `
    <div class='flex flex-col items-center gap-2 py-40'>
      <label for='fruit' hlmLabel>Fruits</label>
      <hlm-select class='contents' multiple [items]='fruits'>
        <button id='fruit' class='w-64' hlmSelectTrigger>
          <hlm-select-value placeholder='Select fruits' />
          <hlm-select-trigger-icon />
        </button>
        <hlm-select-content id='fruit-list' *hlmSelectPortal>
          <hlm-select-group>
            <hlm-select-item id='apple' value='apple'>Apple</hlm-select-item>
            <hlm-select-item id='banana' value='banana'>Banana</hlm-select-item>
            <hlm-select-item id='grapes' value='grapes'>Grapes</hlm-select-item>
          </hlm-select-group>
        </hlm-select-content>
      </hlm-select>
    </div>
    `,
	}),
};

/** A list longer than its popup, with an arrow at each end that scrolls while the pointer rests on it. */
export const Scrollable: Story<BrnSelect> = {
	notes: {
		try: 'Open the list, rest the pointer on the arrow at the bottom, then on the one at the top. Press End and Home.',
		expect:
			'The bottom arrow shows while there is more below and scrolls the list while hovered; the top arrow appears once the list has scrolled. End and Home jump to the last and first option.',
	},
	render: () => ({
		props: { zones: ZONES },
		template: `
    <div class='flex flex-col items-center gap-2 py-20'>
      <label for='zone' hlmLabel>Time zone</label>
      <hlm-select class='contents' [items]='zones'>
        <button id='zone' class='w-48' hlmSelectTrigger>
          <hlm-select-value placeholder='Select a time zone' />
          <hlm-select-trigger-icon />
        </button>
        <hlm-select-content id='zone-list' class='max-h-48' *hlmSelectPortal>
          <hlm-select-group>
            @for (zone of zones; track zone.value) {
              <hlm-select-item [id]='zone.value' [value]='zone.value'>{{ zone.label }}</hlm-select-item>
            }
          </hlm-select-group>
        </hlm-select-content>
      </hlm-select>
    </div>
    `,
	}),
};

/** A required select in a reactive form. */
export const InForm: Story<BrnSelect> = {
	notes: {
		try: 'Press Submit, choose a fruit, press Submit again, then Reset.',
		expect:
			'The form is invalid until a fruit is chosen. The value below follows the choice, Submit reports it and Reset clears it back to the placeholder.',
	},
	render: () => ({
		template: '<select-next-form-story />',
	}),
};
