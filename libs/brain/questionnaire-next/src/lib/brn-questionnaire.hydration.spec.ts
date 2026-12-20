import { type ApplicationRef, provideZoneChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import {
	BrnQuestionnaireAlignedApp,
	BrnQuestionnaireDuplicatesApp,
	BrnQuestionnaireDynamicApp,
	BrnQuestionnaireMetadataApp,
	BrnQuestionnaireOmittedApp,
	BrnQuestionnaireOrderApp,
	BrnQuestionnaireWarningApp,
} from './__tests__/brn-questionnaire-hydration-apps';
import { BrnQuestionnaireDefaultApp, BrnQuestionnaireMissingApp } from './__tests__/brn-questionnaire-server-apps';

function byTestId<T extends HTMLElement = HTMLElement>(id: string): T {
	const element = document.querySelector<T>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`Missing test element: ${id}`);
	return element;
}

const progress = () => byTestId('progress').textContent?.trim();
const actionsMarkup = () => ['previous', 'skip', 'next', 'submit'].map((name) => byTestId(name).outerHTML).join('');
const formTag = () => /<form[^>]*>/.exec(byTestId('root').outerHTML)?.[0];

describe('BrnQuestionnaire hydrating server-rendered markup', () => {
	let page: ChildNode[] = [];
	let app: ApplicationRef | undefined;
	let errors: unknown[];
	let warnings: string[];

	async function serve(name: string): Promise<void> {
		const response = await fetch(new URL(`./__tests__/brn-questionnaire-${name}-hydration.html`, import.meta.url));
		const template = document.createElement('template');
		template.innerHTML = await response.text();
		page = [...template.content.childNodes];
		document.body.prepend(...page);
	}

	async function hydrate<T>(component: Type<T>): Promise<T> {
		app = await bootstrapApplication(component, {
			providers: [provideZoneChangeDetection(), provideClientHydration()],
		});
		await app.whenStable();
		const instance: unknown = app.components[0]?.instance;
		if (!(instance instanceof component)) throw new Error('The hydrated app has no root component');
		return instance;
	}

	async function stable(): Promise<void> {
		app?.tick();
		await app?.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}

	beforeEach(() => {
		errors = [];
		warnings = [];
		vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => errors.push(args));
		vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => warnings.push(args.map(String).join(' ')));
	});

	afterEach(() => {
		app?.destroy();
		app = undefined;
		page.forEach((node) => node.remove());
		vi.restoreAllMocks();
	});

	it('hydrates without changing collection-derived output [qst-86]', async () => {
		await serve('default');
		const served = { actions: actionsMarkup(), progress: byTestId('progress').outerHTML, root: formTag() };

		await hydrate(BrnQuestionnaireDefaultApp);

		expect(errors).toEqual([]);
		expect(warnings).toEqual([]);
		expect(byTestId('progress').outerHTML).toBe(served.progress);
		expect(actionsMarkup()).toBe(served.actions);
		expect(formTag()).toBe(served.root);
	});

	it('warns after falling back from an invalid default item [qst-87]', async () => {
		await serve('missing');
		await hydrate(BrnQuestionnaireMissingApp);

		expect(progress()).toBe('Question 1 of 2');
		expect(warnings).toContainEqual(expect.stringContaining('defaultItem "missing" does not identify an enabled item'));
	});

	it('joins logical navigation to matching runtime items [qst-88]', async () => {
		await serve('default');
		await hydrate(BrnQuestionnaireDefaultApp);

		byTestId('input-delegation').click();
		await stable();
		byTestId('next').click();
		await stable();

		expect(progress()).toBe('Question 2 of 2');
		expect(byTestId('scope').hidden).toBe(true);
		expect(byTestId('detail').hasAttribute('data-active')).toBe(true);
	});

	it('keeps definition shortcut order authoritative after hydration [qst-89]', async () => {
		await serve('order');

		expect(byTestId('choice-first').dataset['shortcut']).toBe('B');
		expect(byTestId('choice-second').dataset['shortcut']).toBe('A');

		await hydrate(BrnQuestionnaireOrderApp);
		byTestId('order').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'A' }));
		await stable();

		expect(byTestId<HTMLInputElement>('input-second').checked).toBe(true);
		expect(byTestId<HTMLInputElement>('input-first').checked).toBe(false);
		expect(byTestId('input-second').getAttribute('aria-keyshortcuts')).toContain('A');
		expect(warnings).toContainEqual(
			expect.stringContaining('Choice order for item "order" differs between Root.items'),
		);
	});

	it('warns when rendered metadata differs from its definitions [qst-90]', async () => {
		await serve('metadata');
		await hydrate(BrnQuestionnaireMetadataApp);

		expect(warnings).toHaveLength(2);
		expect(warnings).toContainEqual(
			expect.stringContaining('Item "answer" has different required values in Root.items'),
		);
		expect(warnings).toContainEqual(
			expect.stringContaining('Choice "fixed" in item "answer" has different disabled values'),
		);
	});

	it('warns about duplicate item names and choice values [qst-91]', async () => {
		await serve('duplicates');
		await hydrate(BrnQuestionnaireDuplicatesApp);

		expect(warnings).toContainEqual(expect.stringContaining('Item name "answer" is defined more than once'));
		expect(warnings).toContainEqual(
			expect.stringContaining('Choice value "fixed" is defined more than once in item "answer"'),
		);
	});

	it('does not assign post-hydration shortcuts to omitted definitions [qst-92]', async () => {
		await serve('omitted');

		expect(byTestId('shortcut-fixed').hidden).toBe(true);

		await hydrate(BrnQuestionnaireOmittedApp);

		expect(byTestId('shortcut-fixed').hidden).toBe(true);
		expect(byTestId('input-fixed').hasAttribute('aria-keyshortcuts')).toBe(false);
		expect(warnings).toHaveLength(1);
		expect(warnings[0]).toContain('Rendered choice "fixed" in item "answer" is missing from Root.items');
	});

	it('updates authoritative order and falls back when the active item is disabled [qst-93]', async () => {
		await serve('dynamic');
		const questionnaire = await hydrate(BrnQuestionnaireDynamicApp);

		expect(progress()).toBe('Question 2 of 3');

		questionnaire.definitions.set([{ name: 'second' }, { name: 'first' }, { name: 'third' }]);
		await stable();

		expect(progress()).toBe('Question 1 of 3');
		expect(byTestId('previous').hidden).toBe(true);

		questionnaire.definitions.set([{ disabled: true, name: 'second' }, { name: 'first' }, { name: 'third' }]);
		await stable();

		expect(progress()).toBe('Question 1 of 2');
		expect(byTestId('first').hasAttribute('data-active')).toBe(true);
		expect(questionnaire.itemChanges.at(-1)).toBe('first');
		expect(warnings).toHaveLength(1);
		expect(warnings).toContainEqual(expect.stringContaining('defaultItem "second" does not identify an enabled item'));

		questionnaire.definitions.set([{ name: 'first' }, { name: 'third' }, { name: 'fourth' }]);
		await stable();

		expect(progress()).toBe('Question 1 of 3');
		expect(byTestId('next').hidden).toBe(false);
		expect(byTestId('fourth').hidden).toBe(true);
	});

	it('keeps a controlled item aligned with collection updates [qst-94]', async () => {
		await serve('aligned');
		const questionnaire = await hydrate(BrnQuestionnaireAlignedApp);

		questionnaire.item.set('detail');
		await stable();

		expect(progress()).toBe('Question 2 of 2');
		expect(byTestId('scope').hidden).toBe(true);
		expect(byTestId('detail').hasAttribute('data-active')).toBe(true);
	});

	it('reports a mismatch again after it resolves and recurs [qst-95]', async () => {
		await serve('warning');
		const questionnaire = await hydrate(BrnQuestionnaireWarningApp);

		expect(warnings).toEqual([]);

		questionnaire.includeChoice.set(false);
		await stable();

		expect(warnings).toHaveLength(1);

		questionnaire.includeChoice.set(true);
		await stable();
		questionnaire.includeChoice.set(false);
		await stable();

		expect(warnings).toHaveLength(2);
	});
});
