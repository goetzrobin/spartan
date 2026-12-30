import { ChangeDetectionStrategy, Component, Directive, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelect, BrnSelectTrigger } from '@spartan-ng/brain/select-next';
import { userEvent } from 'vitest/browser';

type Entry = Record<string, unknown>;

declare global {
	interface ImportMeta {
		glob(pattern: string, options: { eager: true }): Record<string, Entry>;
	}
}

/** Every entry point of 2.0, so that a part of a new library is found too. */
const ENTRIES = import.meta.glob('../../../*-next/src/index.ts', { eager: true });

interface Definition {
	selectors: (string | number)[][];
	hostAttrs: (string | number)[] | null;
	hostBindings: ((...parameters: never[]) => void) | null;
}

const definitionOf = (value: unknown): Definition | undefined =>
	typeof value === 'function'
		? ((value as { ɵdir?: Definition; ɵcmp?: Definition }).ɵdir ?? (value as { ɵcmp?: Definition }).ɵcmp)
		: undefined;

/** The names of the parts a person presses. A part with another name counts when its `host` listens to a click. */
const PRESSED =
	/(?:Trigger|Close|Button|Clear|Remove|Action|Cancel|Next|Previous|First|Last|Skip|Submit|Paginator|Toggle|Item|SelectAll|Cell|Day|Month)$/;

const popup = (family: string) => (part: string) =>
	`<div brn${family} defaultOpen><button brn${family}Trigger>Open</button><div brn${family}Popup *brn${family}Portal><form>${part}</form></div></div>`;
const root = (family: string) => (part: string) => `<form><div brn${family}>${part}</div></form>`;
const menuItem = (part: string) =>
	`<div brnMenu defaultOpen><button brnMenuTrigger>Open</button><div brnMenuPopup *brnMenuPortal><form>${part}</form></div></div>`;
const listItem = (family: string) => (part: string) => popup(family)(`<div brn${family}List>${part}</div>`);
const calendar = (part: string) => `<form><div brnCalendarRoot #calendar="brnCalendarRoot">${part}</div></form>`;
const calendarCell =
	'{ date: calendar.focusedDate(), value: 1, selected: false, today: false, disabled: false, tabStop: true }';
const questionnaire = (part: string) =>
	`<form brnQuestionnaire><fieldset brnQuestionnaireItem name="a"></fieldset><fieldset brnQuestionnaireItem name="b"></fieldset>${part}</form>`;
const toast = (part: string) =>
	`<form><div brnToastProvider #provider="brnToastProvider"><button type="button" data-testid="start" (click)="provider.add({ title: 'a' })">Add</button><div brnToastViewport>@for (toast of provider.toasts(); track toast.id) {<div brnToastRoot [toast]="toast">${part}</div>}</div></div></form>`;
const pagination = (part: string) => `<form><nav brnPagination page="2" pageCount="3">${part}</nav></form>`;

interface Place {
	/** The template around the part. A button in it with the test id `start` is pressed first. */
	around: (part: string) => string;
	attributes?: string;
	/** Pressed with a real pointer, for a part that takes a click from code as a key press. */
	pressed?: 'pointer';
}

/** Where each part without a static type stands in a form. */
const PLACES = new Map<string, Place>(
	Object.entries({
		BrnAccordionTrigger: {
			around: (part) => `<form><div brnAccordion><div brnAccordionItem><h3>${part}</h3></div></div></form>`,
		},
		BrnAlertDialogClose: { around: popup('AlertDialog') },
		BrnAlertDialogTrigger: { around: root('AlertDialog') },
		BrnAutocompleteClear: { around: root('Autocomplete') },
		BrnAutocompleteItem: { around: listItem('Autocomplete'), attributes: 'value="a"' },
		BrnAutocompleteTrigger: { around: root('Autocomplete') },
		BrnButton: { around: (part) => `<form>${part}</form>` },
		BrnCalendarDay: {
			around: (part) =>
				calendar(
					`<table brnCalendarGrid><tbody><tr><td [brnCalendarCell]="calendar.focusedDate()">${part}</td></tr></tbody></table>`,
				),
			attributes: '[brnCalendarDay]="calendar.focusedDate()"',
		},
		BrnCalendarMonthCell: { around: calendar, attributes: `[brnCalendarMonthCell]="${calendarCell}"` },
		BrnCalendarNextMonth: { around: calendar },
		BrnCalendarPreviousMonth: { around: calendar },
		BrnCalendarViewTrigger: { around: calendar, attributes: 'brnCalendarViewTrigger="months"' },
		BrnCalendarYearCell: { around: calendar, attributes: `[brnCalendarYearCell]="${calendarCell}"` },
		BrnCheckboxButton: { around: root('CheckboxRoot') },
		BrnCollapsibleTrigger: { around: root('Collapsible') },
		BrnComboboxChipRemove: {
			around: (part) =>
				`<form><div brnCombobox multiple [defaultValue]="['a']"><div brnComboboxChips><div brnComboboxChip>a ${part}</div></div></div></form>`,
			pressed: 'pointer',
		},
		BrnComboboxClear: { around: root('Combobox') },
		BrnComboboxItem: { around: listItem('Combobox'), attributes: 'value="a"' },
		BrnComboboxSelectAll: { around: listItem('Combobox') },
		BrnComboboxTrigger: { around: root('Combobox') },
		BrnCommandItem: { around: (part) => `<form><div brnCommand><div brnCommandList>${part}</div></div></form>` },
		BrnDatePickerClear: { around: root('DatePicker') },
		BrnDatePickerTrigger: { around: root('DatePicker') },
		BrnDialogClose: { around: popup('Dialog') },
		BrnDialogTrigger: { around: root('Dialog') },
		BrnDrawerClose: {
			around: (part) =>
				`<div brnDrawer defaultOpen><div brnDrawerViewport *brnDrawerPortal><div brnDrawerPopup><form>${part}</form></div></div></div>`,
		},
		BrnDrawerTrigger: { around: root('Drawer') },
		BrnMenubarTrigger: {
			around: (part) => `<form><div brnMenubar><div brnMenubarMenu>${part}</div></div></form>`,
		},
		BrnMenuCheckboxItem: { around: menuItem },
		BrnMenuItem: { around: menuItem },
		BrnMenuRadioItem: {
			around: (part) => menuItem(`<div brnMenuRadioGroup>${part}</div>`),
			attributes: 'value="a"',
		},
		BrnMenuTrigger: { around: root('Menu') },
		BrnMessageScrollerButton: {
			around: (part) =>
				`<form><div brnMessageScrollerProvider><div brnMessageScroller><div brnMessageScrollerViewport><div brnMessageScrollerContent></div></div>${part}</div></div></form>`,
		},
		BrnNavigationMenuTrigger: {
			around: (part) =>
				`<form><nav brnNavigationMenu><ul brnNavigationMenuList><li brnNavigationMenuItem>${part}</li></ul></nav></form>`,
		},
		BrnPaginationButton: { around: pagination, attributes: 'page="1"' },
		BrnPaginationFirst: { around: pagination },
		BrnPaginationLast: { around: pagination },
		BrnPaginationNext: { around: pagination },
		BrnPaginationPrevious: { around: pagination },
		BrnPopoverClose: { around: popup('Popover') },
		BrnPopoverTrigger: { around: root('Popover') },
		BrnQuestionnaireNext: { around: questionnaire },
		BrnQuestionnairePrevious: { around: questionnaire },
		BrnQuestionnaireSkip: { around: questionnaire },
		BrnRadioButton: { around: (part) => `<form><span brnRadioRoot value="a">${part}</span></form>` },
		BrnSelectItem: { around: listItem('Select'), attributes: 'value="a"' },
		BrnSelectTrigger: { around: root('Select') },
		BrnSheetClose: { around: popup('Sheet') },
		BrnSheetTrigger: { around: root('Sheet') },
		BrnSubmenuTrigger: { around: (part) => menuItem(`<div brnSubmenu>${part}</div>`) },
		BrnSwitchButton: { around: root('SwitchRoot') },
		BrnTabsPaginator: {
			around: (part) =>
				`<form><div brnTabs><div brnTabsPaginatedList style="display: flex; width: 100px"><div brnTabsPaginatedViewport style="flex: 1 1 0; min-width: 0; overflow: hidden"><div brnTabsPaginatedTrack><div brnTabsPaginatedContent style="display: flex"><button brnTabsTrigger value="a" style="flex: none; width: 300px">a</button><button brnTabsTrigger value="b" style="flex: none; width: 300px">b</button></div></div></div>${part}</div></div></form>`,
			attributes: 'brnTabsPaginator="after"',
		},
		BrnTabsTrigger: {
			around: (part) => `<form><div brnTabs><div brnTabsList>${part}</div></div></form>`,
			attributes: 'value="a"',
		},
		BrnToastAction: { around: toast },
		BrnToastClose: { around: toast },
		BrnToggle: { around: (part) => `<form>${part}</form>` },
		BrnTooltipTrigger: { around: root('Tooltip') },
	}),
);

/** The parts that are no button, or a button that submits on purpose. */
const OTHERS: Record<string, string> = {
	BrnAccordionItem: 'it holds a trigger and is not pressed',
	BrnCalendarCell: 'the cell around the button of a day',
	BrnCalendarMonth: 'it holds the days of one month and is not pressed',
	BrnCompositeItem: 'it only moves the focus, and does nothing on a press',
	BrnCompositeRoot: 'it holds the items and is not pressed',
	BrnContextMenuTrigger: 'the area of a context menu, which Base UI renders as a div',
	BrnFieldItem: 'it holds a control and is not pressed',
	BrnFieldLabel: 'a label',
	BrnHoverCardTrigger: 'it does nothing on a press, and Base UI renders a link',
	BrnMessageScrollerItem: 'a message, which is not pressed',
	BrnNavigationMenuItem: 'it holds a trigger and is not pressed',
	BrnNavigationMenuLink: 'a link',
	BrnPaginationControl: 'the shared base of the pagination buttons, which have a place each',
	BrnQuestionnaireSubmit: 'it submits the form on purpose',
	BrnSelectLabel: 'a label',
	BrnSliderLabel: 'a label',
	BrnToastViewport: 'the region that holds the toasts',
};

const isPressed = (name: string, { hostBindings }: Definition) =>
	PRESSED.test(name) || /["'`]click["'`]/.test(String(hostBindings));

const parts = Object.values(ENTRIES).flatMap((entry) =>
	Object.entries(entry).flatMap(([name, value]) => {
		const definition = definitionOf(value);
		const attribute = definition?.selectors.find(
			([element, first]) => (element === '' || element === 'button') && typeof first === 'string' && first !== '',
		)?.[1];
		return definition === undefined || attribute === undefined || !isPressed(name, definition)
			? []
			: [{ name, attribute: String(attribute), definition }];
	}),
);
const hasStaticType = ({ hostAttrs }: Definition) => {
	const at = hostAttrs?.indexOf('type') ?? -1;
	return at !== -1 && hostAttrs?.[at + 1] === 'button';
};
const imports = [
	...new Set(Object.values(ENTRIES).flatMap((entry) => Object.values(entry).filter((value) => definitionOf(value)))),
] as Type<unknown>[];

@Directive({ selector: '[brnTestSubmits]', host: { type: 'submit' } })
class Submits {}

@Directive({ selector: 'a[brnTestTriggerLink]', hostDirectives: [BrnSelectTrigger] })
class TriggerLink {}

@Component({
	selector: 'brn-test-trigger-link',
	imports: [BrnSelect, TriggerLink],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect><a brnTestTriggerLink data-testid="part">x</a></div>
	`,
})
class LinkHost {}

describe('a part of 2.0 on a button in a form', () => {
	const submitted = vi.fn((event: Event) => {
		event.preventDefault();
	});

	beforeEach(() => {
		submitted.mockClear();
		document.addEventListener('submit', submitted, true);
	});

	afterEach(() => {
		document.removeEventListener('submit', submitted, true);
	});

	const show = async (name: string, element: string, type: string): Promise<HTMLElement> => {
		const place = PLACES.get(name);
		const attribute = parts.find((part) => part.name === name)?.attribute;
		if (place === undefined || attribute === undefined)
			throw new Error(`${name} has no place in a form or is not exported`);
		const attributes = place.attributes?.includes(attribute)
			? place.attributes
			: `${attribute} ${place.attributes ?? ''}`;
		const part = `<${element} ${attributes} ${type} data-testid="part">x</${element}>`;
		class Host {}
		Component({ selector: 'brn-test-host', imports: [Submits, ...imports], template: place.around(part) })(Host);
		const fixture = TestBed.createComponent(Host);
		await fixture.whenStable();
		document.querySelector<HTMLElement>('[data-testid="start"]')?.click();
		await expect.poll(() => document.querySelector('[data-testid="part"]')).not.toBeNull();
		return document.querySelector<HTMLElement>('[data-testid="part"]') as HTMLElement;
	};

	it('has a test, or a reason to have none', () => {
		const known = new Set([...PLACES.keys(), ...Object.keys(OTHERS)]);

		expect(parts.length).toBeGreaterThan(40);
		expect(
			parts.filter(({ name, definition }) => !known.has(name) && !hasStaticType(definition)).map(({ name }) => name),
		).toEqual([]);
		expect([...known].filter((name) => !parts.some((part) => part.name === name))).toEqual([]);
	});

	it.each([...PLACES.keys()])('%s does not submit it without a type', async (name) => {
		const part = await show(name, 'button', '');

		expect(part.getAttribute('type')).toBe('button');
		part.click();
		expect(submitted).not.toHaveBeenCalled();
	});

	it.each([...PLACES.keys()])('%s submits it with the type submit', async (name) => {
		const part = await show(name, 'button', 'type="submit"');
		if (PLACES.get(name)?.pressed === 'pointer') await userEvent.click(part);
		else part.click();

		expect(submitted).toHaveBeenCalledTimes(1);
	});

	it.each([...PLACES.keys()])('%s keeps the type of a directive of the user', async (name) => {
		expect((await show(name, 'button', 'brnTestSubmits')).getAttribute('type')).toBe('submit');
	});

	it.each([...PLACES.keys()])(
		'%s keeps a type that is bound as an attribute or a property, and sets none on a link',
		async (name) => {
			for (const bound of ['[attr.type]', '[type]']) {
				expect((await show(name, 'button', `${bound}="'submit'"`)).getAttribute('type')).toBe('submit');
				TestBed.resetTestingModule();
			}
			expect((await show(name, 'a', '')).getAttribute('type')).toBeNull();
		},
	);

	it('sets no type on a link that takes a part as a host directive', async () => {
		await TestBed.createComponent(LinkHost).whenStable();

		const link = document.querySelector('[data-testid="part"]');
		expect(link?.getAttribute('role')).toBe('combobox');
		expect(link?.hasAttribute('type')).toBe(false);
	});
});
