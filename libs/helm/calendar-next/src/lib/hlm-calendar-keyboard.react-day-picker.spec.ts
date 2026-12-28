import { fireEvent, render, screen } from '@testing-library/angular';
import { HlmCalendarImports } from '../index';

const imports = [...HlmCalendarImports];
const LABEL = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const today = new Date(2022, 5, 10);
const first = new Date(2022, 5, 1);
const last = new Date(2022, 5, 30);

type Direction = 'ltr' | 'rtl';

const dateButton = (date: Date): HTMLButtonElement =>
	screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`^(Today, )?${LABEL.format(date)}(, selected)?$`) });

async function keyboard(dir: Direction): Promise<void> {
	await render(`<hlm-calendar mode="single" [dir]="dir" [today]="today" />`, {
		imports,
		componentProperties: { dir, today },
	});
}

interface Move {
	readonly title: string;
	readonly dir: Direction;
	readonly from: Date;
	readonly key: string;
	readonly shiftKey: boolean;
	readonly focus: Date;
	readonly grid: string;
}

function move(
	title: string,
	dir: Direction,
	from: Date,
	key: string,
	focus: Date,
	grid: string,
	shiftKey = false,
): Move {
	return { title, dir, from, key, shiftKey, focus, grid };
}

const MOVES: readonly Move[] = [
	move('should focus the next day [rdp-512]', 'rtl', first, 'ArrowLeft', new Date(2022, 5, 2), 'June 2022'),
	move('should display the previous month [rdp-513]', 'ltr', first, 'ArrowLeft', new Date(2022, 4, 31), 'May 2022'),
	move('should focus the previous day [rdp-514]', 'ltr', first, 'ArrowLeft', new Date(2022, 4, 31), 'May 2022'),
	move('should display the previous month [rdp-519]', 'rtl', first, 'ArrowRight', new Date(2022, 4, 31), 'May 2022'),
	move('should focus the previous day [rdp-520]', 'rtl', first, 'ArrowRight', new Date(2022, 4, 31), 'May 2022'),
	move('should focus the next day [rdp-521]', 'ltr', first, 'ArrowRight', new Date(2022, 5, 2), 'June 2022'),
	move('should display the previous month [rdp-526]', 'ltr', first, 'ArrowUp', new Date(2022, 4, 25), 'May 2022'),
	move(
		'should focus the day in the previous week [rdp-527]',
		'ltr',
		first,
		'ArrowUp',
		new Date(2022, 4, 25),
		'May 2022',
	),
	move('should display the same month [rdp-530]', 'ltr', first, 'ArrowDown', new Date(2022, 5, 8), 'June 2022'),
	move('should focus the day in the next week [rdp-531]', 'ltr', first, 'ArrowDown', new Date(2022, 5, 8), 'June 2022'),
	move('should display the previous month [rdp-534]', 'ltr', first, 'PageUp', new Date(2022, 4, 1), 'May 2022'),
	move(
		'should focus the day in the previous month [rdp-535]',
		'ltr',
		first,
		'PageUp',
		new Date(2022, 4, 1),
		'May 2022',
	),
	move('should display the next month [rdp-536]', 'ltr', first, 'PageDown', new Date(2022, 6, 1), 'July 2022'),
	move('should focus the day in the next month [rdp-537]', 'ltr', first, 'PageDown', new Date(2022, 6, 1), 'July 2022'),
	move('should display the previous year [rdp-538]', 'ltr', first, 'PageUp', new Date(2021, 5, 1), 'June 2021', true),
	move(
		'should focus the day in the previous year [rdp-539]',
		'ltr',
		first,
		'PageUp',
		new Date(2021, 5, 1),
		'June 2021',
		true,
	),
	move('should display the next year [rdp-540]', 'ltr', first, 'PageDown', new Date(2023, 5, 1), 'June 2023', true),
	move(
		'should focus the day in the next yeaer [rdp-541]',
		'ltr',
		first,
		'PageDown',
		new Date(2023, 5, 1),
		'June 2023',
		true,
	),
	move('should focus the start of the week [rdp-542]', 'ltr', first, 'Home', new Date(2022, 4, 29), 'May 2022'),
	move('should focus the start of the week', 'rtl', first, 'Home', new Date(2022, 4, 29), 'May 2022'),
	move('should focus the end of the week [rdp-543]', 'ltr', first, 'End', new Date(2022, 5, 4), 'June 2022'),
	move('should focus the end of the week', 'rtl', first, 'End', new Date(2022, 5, 4), 'June 2022'),
	move('should focus the previous day [rdp-544]', 'rtl', last, 'ArrowRight', new Date(2022, 5, 29), 'June 2022'),
	move('should display the next month [rdp-545]', 'ltr', last, 'ArrowRight', new Date(2022, 6, 1), 'July 2022'),
	move('should focus the next day [rdp-546]', 'ltr', last, 'ArrowRight', new Date(2022, 6, 1), 'July 2022'),
	move('should display the next month [rdp-547]', 'rtl', last, 'ArrowLeft', new Date(2022, 6, 1), 'July 2022'),
	move('should focus the next day [rdp-548]', 'rtl', last, 'ArrowLeft', new Date(2022, 6, 1), 'July 2022'),
	move('should display the same month [rdp-549]', 'ltr', last, 'ArrowLeft', new Date(2022, 5, 29), 'June 2022'),
	move('should focus the previous day [rdp-550]', 'ltr', last, 'ArrowLeft', new Date(2022, 5, 29), 'June 2022'),
	move('should display the same month [rdp-551]', 'ltr', last, 'ArrowUp', new Date(2022, 5, 23), 'June 2022'),
	move(
		'should focus the day in the previous week [rdp-552]',
		'ltr',
		last,
		'ArrowUp',
		new Date(2022, 5, 23),
		'June 2022',
	),
	move('should display the next month [rdp-553]', 'ltr', last, 'ArrowDown', new Date(2022, 6, 7), 'July 2022'),
	move('should focus the day in the next week [rdp-554]', 'ltr', last, 'ArrowDown', new Date(2022, 6, 7), 'July 2022'),
	move('should display the next month [rdp-515]', 'rtl', first, 'ArrowLeft', new Date(2022, 6, 1), 'July 2022', true),
	move(
		'should focus the first day in the next month [rdp-516]',
		'rtl',
		first,
		'ArrowLeft',
		new Date(2022, 6, 1),
		'July 2022',
		true,
	),
	move(
		'should display the previous month [rdp-517]',
		'ltr',
		first,
		'ArrowLeft',
		new Date(2022, 4, 1),
		'May 2022',
		true,
	),
	move(
		'should focus the last day in the previous month [rdp-518]',
		'ltr',
		first,
		'ArrowLeft',
		new Date(2022, 4, 1),
		'May 2022',
		true,
	),
	move(
		'should display the previous month [rdp-522]',
		'rtl',
		first,
		'ArrowRight',
		new Date(2022, 4, 1),
		'May 2022',
		true,
	),
	move(
		'should focus the last day in the previous month [rdp-523]',
		'rtl',
		first,
		'ArrowRight',
		new Date(2022, 4, 1),
		'May 2022',
		true,
	),
	move('should display the next month [rdp-524]', 'ltr', first, 'ArrowRight', new Date(2022, 6, 1), 'July 2022', true),
	move(
		'should focus the first day in the next month [rdp-525]',
		'ltr',
		first,
		'ArrowRight',
		new Date(2022, 6, 1),
		'July 2022',
		true,
	),
	move('should display the previous year [rdp-528]', 'ltr', first, 'ArrowUp', new Date(2021, 5, 1), 'June 2021', true),
	move(
		'should focus the day in the previous year [rdp-529]',
		'rtl',
		first,
		'ArrowUp',
		new Date(2021, 5, 1),
		'June 2021',
		true,
	),
	move('should display the next year [rdp-532]', 'ltr', first, 'ArrowDown', new Date(2023, 5, 1), 'June 2023', true),
	move(
		'should focus the day in the next year [rdp-533]',
		'rtl',
		first,
		'ArrowDown',
		new Date(2023, 5, 1),
		'June 2023',
		true,
	),
];

describe('HlmCalendar (react-day-picker Keyboard example)', () => {
	it('should display the previous month [rdp-509]', async () => {
		await keyboard('ltr');
		fireEvent.click(screen.getByRole('button', { name: 'Go to the previous month' }));
		expect(await screen.findByRole('grid', { name: 'May 2022' })).toBeInTheDocument();
	});

	it('should display the next month [rdp-510]', async () => {
		await keyboard('ltr');
		fireEvent.click(screen.getByRole('button', { name: 'Go to the next month' }));
		expect(await screen.findByRole('grid', { name: 'July 2022' })).toBeInTheDocument();
	});

	it('the day button should be focused [rdp-511]', async () => {
		await keyboard('ltr');
		dateButton(first).focus();
		expect(document.activeElement).toBe(dateButton(first));
		await vi.waitFor(() => expect(dateButton(first)).toHaveAttribute('data-focused', ''));
	});

	for (const { title, dir, from, key, shiftKey, focus, grid } of MOVES) {
		it(`${title} (${dir}, ${shiftKey ? 'Shift + ' : ''}${key} from day ${from.getDate()})`, async () => {
			await keyboard(dir);
			dateButton(from).focus();
			fireEvent.keyDown(dateButton(from), { key, shiftKey });
			expect(await screen.findByRole('grid', { name: grid })).toBeInTheDocument();
			await vi.waitFor(() => expect(dateButton(focus)).toHaveFocus());
			expect(screen.getAllByRole('grid')).toHaveLength(1);
		});
	}
});

describe('HlmCalendar (react-day-picker Keyboard example, when week is set to start on a Monday)', () => {
	async function monday(from: Date, key: string): Promise<void> {
		await render(`<hlm-calendar mode="single" [today]="today" [weekStartsOn]="1" />`, {
			imports,
			componentProperties: { today },
		});
		dateButton(from).focus();
		fireEvent.keyDown(dateButton(from), { key });
	}

	it('should focus the start of the week being Monday [rdp-555]', async () => {
		await monday(first, 'Home');
		expect(await screen.findByRole('grid', { name: 'May 2022' })).toBeInTheDocument();
		await vi.waitFor(() => expect(dateButton(new Date(2022, 4, 30))).toHaveFocus());
	});

	it('should focus the end of the week being Sunday [rdp-556]', async () => {
		await monday(first, 'End');
		await vi.waitFor(() => expect(dateButton(new Date(2022, 5, 5))).toHaveFocus());
		expect(screen.getByRole('grid')).toHaveAccessibleName('June 2022');
	});
});

describe('HlmCalendar homeEndScope', () => {
	async function scoped(scope: 'week' | 'month', key: string): Promise<void> {
		const from = new Date(2022, 5, 15);
		await render(`<hlm-calendar mode="single" [today]="today" [homeEndScope]="scope" />`, {
			imports,
			componentProperties: { today, scope },
		});
		dateButton(from).focus();
		fireEvent.keyDown(dateButton(from), { key });
	}

	it('moves Home and End within the week by default', async () => {
		await scoped('week', 'Home');
		await vi.waitFor(() => expect(dateButton(new Date(2022, 5, 12))).toHaveFocus());
	});

	it('moves Home to the first day of the month with homeEndScope month, as 1.x', async () => {
		await scoped('month', 'Home');
		await vi.waitFor(() => expect(dateButton(new Date(2022, 5, 1))).toHaveFocus());
	});

	it('moves End to the last day of the month with homeEndScope month, as 1.x', async () => {
		await scoped('month', 'End');
		await vi.waitFor(() => expect(dateButton(new Date(2022, 5, 30))).toHaveFocus());
	});

	it('moves End to the last day of the week with homeEndScope week', async () => {
		await scoped('week', 'End');
		await vi.waitFor(() => expect(dateButton(new Date(2022, 5, 18))).toHaveFocus());
	});
});
