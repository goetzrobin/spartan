import { provideBrnQuestionnaireConfig } from './brn-questionnaire-config';
import { byTestId, itemTemplate, renderQuestionnaire } from './brn-questionnaire-testing.test';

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
});
