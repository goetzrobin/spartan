import { booleanAttribute, Component, input, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBold, lucideItalic, lucideUnderline } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button-next';

import { HlmToggleGroup, HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group-next';
import { hlmP } from '@spartan-ng/helm/typography';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmToggleGroup>({
	title: 'Toggle Group Next',
	component: HlmToggleGroup,
	imports: [HlmToggleGroupImports, NgIcon],
	providers: [provideIcons({ lucideBold, lucideItalic, lucideUnderline })],
});

/** One item at a time, and the pressed one can be released. */
export const Default: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Bold, then Italic, then Italic again. Tab into the group and move with the arrow keys.',
		expect:
			'One item is pressed at a time and a second click releases it. The group is one tab stop; Left and Right move between the items and wrap, Home and End jump to the ends.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center gap-4 p-4">
			<button id="before">Before</button>
			<hlm-toggle-group aria-label="Text style">
				<button id="bold" aria-label="Bold" value="bold" hlmToggleGroupItem><ng-icon name="lucideBold" /></button>
				<button id="italic" aria-label="Italic" value="italic" hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
				<button id="underline" aria-label="Underline" value="underline" hlmToggleGroupItem><ng-icon name="lucideUnderline" /></button>
			</hlm-toggle-group>
			<button id="after">After</button>
		</div>
		`,
	}),
};

/** Several items at once, outlined and small. */
export const Outline: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Bold and Italic.',
		expect: 'Both stay pressed: the group is multiple.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center p-4">
			<hlm-toggle-group size="sm" variant="outline" multiple aria-label="Text style">
				<button id="bold" aria-label="Bold" value="bold" hlmToggleGroupItem><ng-icon name="lucideBold" /></button>
				<button id="italic" aria-label="Italic" value="italic" hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
				<button id="underline" aria-label="Underline" value="underline" hlmToggleGroupItem><ng-icon name="lucideUnderline" /></button>
			</hlm-toggle-group>
		</div>
		`,
	}),
};

/** Stacked items; Up and Down move between them. */
export const Vertical: Story<HlmToggleGroup> = {
	notes: {
		try: 'Tab into the group and press Down, Down, Down, then Right.',
		expect: 'Down and Up move and wrap. Left and Right do nothing in a vertical group.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center p-4">
			<hlm-toggle-group orientation="vertical" variant="outline" aria-label="Text style">
				<button id="bold" aria-label="Bold" value="bold" hlmToggleGroupItem><ng-icon name="lucideBold" /></button>
				<button id="italic" aria-label="Italic" value="italic" hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
				<button id="underline" aria-label="Underline" value="underline" hlmToggleGroupItem><ng-icon name="lucideUnderline" /></button>
			</hlm-toggle-group>
		</div>
		`,
	}),
};

/** A disabled group, and a group with one disabled item. */
export const Disabled: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click an item of the first group. Tab into the second group and press Right.',
		expect:
			'Nothing in the first group can be pressed or focused. In the second group the arrow keys skip the disabled Italic.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center gap-6 p-4">
			<hlm-toggle-group id="all" size="sm" disabled aria-label="Disabled text style">
				<button id="all-bold" aria-label="Bold" value="bold" hlmToggleGroupItem><ng-icon name="lucideBold" /></button>
				<button id="all-italic" aria-label="Italic" value="italic" hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
			</hlm-toggle-group>
			<hlm-toggle-group id="one" size="sm" aria-label="Text style">
				<button id="one-bold" aria-label="Bold" value="bold" hlmToggleGroupItem><ng-icon name="lucideBold" /></button>
				<button id="one-italic" aria-label="Italic" value="italic" disabled hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
				<button id="one-underline" aria-label="Underline" value="underline" hlmToggleGroupItem><ng-icon name="lucideUnderline" /></button>
			</hlm-toggle-group>
		</div>
		`,
	}),
};

/** A group that refuses every change, and a group with one item that refuses its own. */
export const Cancelled: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Bold in the first group. In the second group click Bold, then Italic.',
		expect: 'The first group never changes. In the second group Bold never changes, and Italic is pressed as usual.',
	},
	render: () => ({
		template: `
		<div class="flex items-center justify-center gap-6 p-4">
			<hlm-toggle-group id="locked" aria-label="Locked text style" (valueChangeDetails)="$event.cancel()">
				<button id="locked-bold" aria-label="Bold" value="bold" hlmToggleGroupItem><ng-icon name="lucideBold" /></button>
				<button id="locked-italic" aria-label="Italic" value="italic" hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
			</hlm-toggle-group>
			<hlm-toggle-group id="partly" aria-label="Text style">
				<button id="partly-bold" aria-label="Bold" value="bold" hlmToggleGroupItem (pressedChangeDetails)="$event.cancel()"><ng-icon name="lucideBold" /></button>
				<button id="partly-italic" aria-label="Italic" value="italic" hlmToggleGroupItem><ng-icon name="lucideItalic" /></button>
			</hlm-toggle-group>
		</div>
		`,
	}),
};

type City = { name: string; population: number };
const CITIES: City[] = [
	{ name: 'Sparta', population: 23234233 },
	{ name: 'Athens', population: 989889 },
	{ name: 'Corinth', population: 988989 },
	{ name: 'Syracuse', population: 998889 },
];

@Component({
	selector: 'hlm-toggle-group-next-story',
	imports: [HlmToggleGroupImports, HlmButton, FormsModule],
	template: `
		<div class="flex space-x-4 p-4">
			<hlm-toggle-group
				aria-label="Cities"
				[disabled]="disabled()"
				[nullable]="nullable()"
				[multiple]="multiple()"
				[(ngModel)]="selected"
			>
				@for (city of cities(); track city.name) {
					<button [value]="city" hlmToggleGroupItem>
						{{ city.name }}
					</button>
				}
			</hlm-toggle-group>

			<button hlmBtn size="sm" (click)="setToSyracuse()">Set to Syracuse</button>
			<button hlmBtn size="sm" (click)="addCity()">Add Piraeus</button>
		</div>

		<p class="${hlmP}">{{ multiple() ? 'Cities selected' : 'City selected' }}: {{ selectedCities() }}</p>
	`,
})
class HlmToggleGroupNextStory {
	public readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly nullable = input<boolean, unknown>(true, { transform: booleanAttribute });
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly startsWithSparta = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly selected = signal<readonly City[]>([]);
	public readonly cities = signal<readonly City[]>(CITIES);

	ngOnInit() {
		if (this.startsWithSparta()) this.selected.set([CITIES[0]]);
	}

	selectedCities(): string {
		const selected = this.selected();
		if (selected.length === 0) return this.multiple() ? 'No cities selected' : 'No city selected';
		return selected.map((city) => city.name).join(',');
	}

	setToSyracuse() {
		this.selected.set([CITIES[3]]);
	}

	addCity() {
		this.cities.update((cities) => [...cities, { name: 'Piraeus', population: 998889 }]);
	}
}

export const ToggleGroupSingleNullable: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Sparta, then Syracuse, then "Set to Syracuse".',
		expect: 'One city is pressed at a time and the line below names it.',
	},
	imports: [HlmToggleGroupNextStory],
	render: () => ({
		template: '<hlm-toggle-group-next-story/>',
	}),
};

export const ToggleGroupMultipleNullable: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Sparta, Syracuse and Athens, then Syracuse again.',
		expect: 'Each click presses or releases one city; the others keep their state.',
	},
	imports: [HlmToggleGroupNextStory],
	render: () => ({
		template: '<hlm-toggle-group-next-story multiple/>',
	}),
};

export const ToggleGroupSingle: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Sparta, then Syracuse, then "Add Piraeus" and click Piraeus.',
		expect:
			'Sparta starts pressed. The pressed city cannot be released, only replaced. The added city joins the group.',
	},
	imports: [HlmToggleGroupNextStory],
	render: () => ({
		template: '<hlm-toggle-group-next-story nullable="false" startsWithSparta/>',
	}),
};

export const ToggleGroupDisabled: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click a city.',
		expect: 'Nothing changes: the group is disabled.',
	},
	imports: [HlmToggleGroupNextStory],
	render: () => ({
		template: '<hlm-toggle-group-next-story [disabled]="true"/>',
	}),
};

export const ToggleGroupMultiple: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Sparta, then Syracuse, then Sparta.',
		expect: 'The last pressed city cannot be released; with two pressed, either can.',
	},
	imports: [HlmToggleGroupNextStory],
	render: () => ({
		template: '<hlm-toggle-group-next-story multiple nullable="false" startsWithSparta/>',
	}),
};

@Component({
	selector: 'hlm-toggle-group-next-form-story',
	imports: [HlmToggleGroupImports, FormsModule, ReactiveFormsModule],
	template: `
		<form class="flex space-x-4 p-4" [formGroup]="citiesForm">
			<hlm-toggle-group aria-label="Cities" formControlName="selectedCity" [nullable]="false">
				@for (city of cities; track city.name) {
					<button [value]="city" hlmToggleGroupItem>
						{{ city.name }}
					</button>
				}
			</hlm-toggle-group>
		</form>

		<pre class="${hlmP}" data-testid="selectedCity">{{ selectedNames() }}</pre>
	`,
})
class HlmToggleGroupNextFormStory {
	protected readonly cities: City[] = CITIES;
	protected readonly citiesForm = new FormGroup({
		selectedCity: new FormControl<readonly City[]>([CITIES[0]]),
	});

	protected selectedNames(): string {
		return (this.citiesForm.controls.selectedCity.getRawValue() ?? []).map((city) => city.name).join(',');
	}
}

export const ToggleGroupForm: Story<HlmToggleGroup> = {
	notes: {
		try: 'Click Syracuse.',
		expect: 'The form control holds the pressed city, and the line below prints it.',
	},
	imports: [HlmToggleGroupNextFormStory],
	render: () => ({
		template: '<hlm-toggle-group-next-form-story/>',
	}),
};
