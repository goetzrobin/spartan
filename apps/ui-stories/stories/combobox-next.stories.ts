import { type BrnCombobox } from '@spartan-ng/brain/combobox-next';
import { HlmCombobox, HlmComboboxImports } from '@spartan-ng/helm/combobox-next';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnCombobox>({
	title: 'Combobox Next',
	component: HlmCombobox,
	imports: [HlmComboboxImports],
});

/** A single combobox with the input beside the trigger. */
export const Default: Story<BrnCombobox> = {
	notes: {
		try: 'Type "an", move with the arrow keys and press Enter.',
		expect:
			'The list filters while typing, the highlighted item follows the arrow keys, and Enter fills the input with the item and closes the list.',
	},
	render: () => ({
		template: `
    <div hlmCombobox class='w-64'>
      <input hlmComboboxInput id='fruit' aria-label='Fruit' placeholder='Select a fruit' />
      <button hlmComboboxTrigger id='fruit-trigger' aria-label='Open fruits'>▾</button>
      <button hlmComboboxClear id='fruit-clear' aria-label='Clear'>×</button>
      <div hlmComboboxContent *hlmComboboxPortal>
        <div hlmComboboxEmpty>No fruit found.</div>
        <div hlmComboboxList>
          <div hlmComboboxItem value='Apple'>Apple<span hlmComboboxItemIndicator>✓</span></div>
          <div hlmComboboxItem value='Banana'>Banana<span hlmComboboxItemIndicator>✓</span></div>
          <div hlmComboboxItem value='Mango'>Mango<span hlmComboboxItemIndicator>✓</span></div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** A multiple combobox: picks toggle and keep the list open. */
export const Multiple: Story<BrnCombobox> = {
	notes: {
		try: 'Pick two fruits, then press Backspace in the empty input.',
		expect: 'Each pick marks its item selected and keeps the list open. Backspace drops the last picked fruit.',
	},
	render: () => ({
		template: `
    <div hlmCombobox multiple class='w-80'>
      <div hlmComboboxChips>
        <input hlmComboboxInput id='fruits' aria-label='Fruits' placeholder='Add fruits' />
      </div>
      <div hlmComboboxContent *hlmComboboxPortal>
        <div hlmComboboxEmpty>No fruit found.</div>
        <div hlmComboboxList>
          <div hlmComboboxItem value='Apple'>Apple</div>
          <div hlmComboboxItem value='Banana'>Banana</div>
          <div hlmComboboxItem value='Mango'>Mango</div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** A multiple combobox with a select-all row: it takes the items the filter text leaves. */
export const SelectAll: Story<BrnCombobox> = {
	notes: {
		try: 'Press "Select all", pick Banana again, then type "an" and press "Select all".',
		expect:
			'The first press selects every fruit and marks the row ✓. Picking Banana leaves some selected and marks the row –. With "an" typed, the press selects only Banana and Mango.',
	},
	render: () => ({
		template: `
    <div hlmCombobox multiple class='w-80'>
      <div hlmComboboxChips>
        <input hlmComboboxInput id='select-all-fruits' aria-label='Fruits' placeholder='Add fruits' />
      </div>
      <div hlmComboboxContent *hlmComboboxPortal>
        <div hlmComboboxEmpty>No fruit found.</div>
        <div hlmComboboxList>
          <div hlmComboboxSelectAll #all='hlmComboboxSelectAll'>
            Select all<span hlmComboboxSelectAllIndicator>{{ all.state() === 'mixed' ? '–' : '✓' }}</span>
          </div>
          <div hlmComboboxItem value='Apple'>Apple<span hlmComboboxItemIndicator>✓</span></div>
          <div hlmComboboxItem value='Banana'>Banana<span hlmComboboxItemIndicator>✓</span></div>
          <div hlmComboboxItem value='Mango'>Mango<span hlmComboboxItemIndicator>✓</span></div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** The input and its buttons in one box, which draws the border and the focus ring. */
export const InputGroup: Story<BrnCombobox> = {
	imports: [HlmInputGroupImports],
	notes: {
		try: 'Press the free area of the box, then pick a fruit.',
		expect:
			'The box shows the focus ring, and the popup opens below the box and is as wide as the box. After the pick the clear button takes the place of the arrow.',
	},
	render: () => ({
		template: `
    <div hlmCombobox class='w-64'>
      <div hlmComboboxInputGroup>
        <input hlmComboboxInput id='fruit' aria-label='Fruit' placeholder='Select a fruit' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmComboboxTrigger id='fruit-trigger' aria-label='Open fruits'>▾</button>
          <button hlmComboboxClear id='fruit-clear' aria-label='Clear'>×</button>
        </hlm-input-group-addon>
      </div>
      <div hlmComboboxContent *hlmComboboxPortal>
        <div hlmComboboxList>
          <div hlmComboboxItem value='Apple'>Apple</div>
          <div hlmComboboxItem value='Banana'>Banana</div>
        </div>
      </div>
    </div>
       `,
	}),
};

/** An invalid single and an invalid multiple combobox, each with one error border. */
export const Invalid: Story<BrnCombobox> = {
	imports: [HlmInputGroupImports],
	notes: {
		try: 'Look at both boxes, then move the focus into each.',
		expect: 'Each box has one red border, also with the focus in it. A screen reader announces both inputs as invalid.',
	},
	render: () => ({
		template: `
    <div class='flex w-64 flex-col gap-4'>
      <div hlmCombobox forceInvalid>
        <div hlmComboboxInputGroup>
          <input hlmComboboxInput id='fruit' aria-label='Fruit' placeholder='Select a fruit' />
          <hlm-input-group-addon align='inline-end'>
            <button hlmComboboxTrigger id='fruit-trigger' aria-label='Open fruits'>▾</button>
          </hlm-input-group-addon>
        </div>
        <div hlmComboboxContent *hlmComboboxPortal>
          <div hlmComboboxList><div hlmComboboxItem value='Apple'>Apple</div></div>
        </div>
      </div>
      <div hlmCombobox multiple forceInvalid>
        <div hlmComboboxChips>
          <input hlmComboboxInput id='fruits' aria-label='Fruits' placeholder='Add fruits' />
        </div>
        <div hlmComboboxContent *hlmComboboxPortal>
          <div hlmComboboxList><div hlmComboboxItem value='Apple'>Apple</div></div>
        </div>
      </div>
    </div>
       `,
	}),
};
