export type BrnUnset<Value> = Value | null | undefined;

export function brnOptional<Value>(value: BrnUnset<Value>): Value | undefined {
	return value ?? undefined;
}
