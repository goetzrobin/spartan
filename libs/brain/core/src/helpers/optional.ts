export type BrnUnset<Value> = Value | null | undefined;

export function brnOptional<Value>(value: BrnUnset<Value>): Value | undefined {
	return value ?? undefined;
}

export function brnOptionalId(value: BrnUnset<string>): string | undefined {
	return value === null || value === '' ? undefined : value;
}
