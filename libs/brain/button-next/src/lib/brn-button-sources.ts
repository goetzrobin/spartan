import type { BrnButtonActiveSources, BrnButtonSourceRegistration } from './model/brn-button-model';

export function brnActiveSources(sources: readonly BrnButtonSourceRegistration[]): BrnButtonActiveSources {
	const kinds = sources.filter((source) => source.active()).map((source) => source.kind);
	return {
		disabled: kinds.includes('disabled'),
		announced: kinds.includes('announced'),
		announcedAndStyled: kinds.includes('announced-and-styled'),
	};
}
