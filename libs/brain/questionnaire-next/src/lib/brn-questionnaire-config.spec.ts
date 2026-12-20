import { provideBrnQuestionnaireConfig } from './brn-questionnaire-config';
import { byTestId, choiceTemplate, itemTemplate, keydown, renderQuestionnaire } from './brn-questionnaire-testing.test';

const item = (name: string) => byTestId<HTMLFieldSetElement>(name);

function template(root: string): string {
	return `
		<form brnQuestionnaire data-testid="root" ${root} (itemChange)="itemChanged($event)">
			${itemTemplate('disabled', 'disabled')}
			${itemTemplate('first', 'required')}
			${itemTemplate('second', 'required')}
		</form>
	`;
}

async function renderWith(root: string, config: Parameters<typeof provideBrnQuestionnaireConfig>[0] | null) {
	const changes: string[] = [];
	await renderQuestionnaire(
		template(root),
		{ itemChanged: (name: string) => changes.push(name) },
		config === null ? [] : [provideBrnQuestionnaireConfig(config)],
	);
	return changes;
}

describe('BrnQuestionnaire config', () => {
	it('reports and focuses the first item on the first render with initialNavigation, as 1.x did [ng-qst-1]', async () => {
		const changes = await renderWith('initialNavigation', null);

		expect(item('first').hasAttribute('data-active')).toBe(true);
		expect(changes).toEqual(['first']);
		expect(document.activeElement).toBe(item('first'));
	});

	it('reports and focuses the default item on the first render with initialNavigation [ng-qst-1]', async () => {
		const changes = await renderWith('initialNavigation defaultItem="second"', null);

		expect(item('second').hasAttribute('data-active')).toBe(true);
		expect(changes).toEqual(['second']);
		expect(document.activeElement).toBe(item('second'));
	});

	it('takes initialNavigation from provideBrnQuestionnaireConfig [ng-qst-2]', async () => {
		const changes = await renderWith('', { initialNavigation: true });

		expect(changes).toEqual(['first']);
		expect(document.activeElement).toBe(item('first'));
	});

	it('lets an input of false win over the config [ng-qst-2]', async () => {
		expect(await renderWith('[initialNavigation]="false"', { initialNavigation: true })).toEqual([]);
		expect(document.activeElement).toBe(document.body);
	});

	it('falls back to the config when the input is null [ng-qst-2]', async () => {
		expect(await renderWith('[initialNavigation]="null"', { initialNavigation: true })).toEqual(['first']);
	});

	describe('shortcutsWithoutChoices', () => {
		const omitted = (root: string) => `
			<form brnQuestionnaire data-testid="root" [items]="items" shortcuts="numbers" ${root}>
				<fieldset brnQuestionnaireItem data-testid="answer" name="answer">
					<legend brnQuestionnaireTitle>Answer</legend>
					${choiceTemplate('red', 'red', 'Red')}
					${choiceTemplate('blue', 'blue', 'Blue')}
				</fieldset>
			</form>
		`;
		const items = [{ name: 'answer' }];

		it('gives no shortcut to the choices of an item whose definition lists none [qst-92]', async () => {
			await renderQuestionnaire(omitted(''), { items });

			expect(byTestId('red').hasAttribute('data-shortcut')).toBe(false);
			await keydown(byTestId('answer'), '1');
			expect(byTestId<HTMLInputElement>('red').querySelector('input')?.checked).toBe(false);
		});

		it('numbers those choices in DOM order with shortcutsWithoutChoices, as 1.x did [ng-qst-3]', async () => {
			await renderQuestionnaire(omitted('shortcutsWithoutChoices'), { items });

			expect(byTestId('red').dataset['shortcut']).toBe('1');
			expect(byTestId('blue').dataset['shortcut']).toBe('2');
			await keydown(byTestId('answer'), '2');
			expect(byTestId('blue').querySelector('input')?.checked).toBe(true);
		});

		it('takes shortcutsWithoutChoices from provideBrnQuestionnaireConfig [ng-qst-3]', async () => {
			await renderQuestionnaire(omitted(''), { items }, [
				provideBrnQuestionnaireConfig({ shortcutsWithoutChoices: true }),
			]);

			expect(byTestId('red').dataset['shortcut']).toBe('1');
		});

		it('lets an input of false win over the config [ng-qst-3]', async () => {
			await renderQuestionnaire(omitted('[shortcutsWithoutChoices]="false"'), { items }, [
				provideBrnQuestionnaireConfig({ shortcutsWithoutChoices: true }),
			]);

			expect(byTestId('red').hasAttribute('data-shortcut')).toBe(false);
		});
	});
});
