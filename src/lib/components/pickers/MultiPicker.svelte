<script lang="ts">
	import { toneOf } from '#lib/appearance.ts';
	import { es } from '#lib/copy/es.ts';
	import { ARCHIVED_LABEL } from '#lib/movement.ts';
	import OptionList from './OptionList.svelte';
	import type { PickerItem } from './OptionPicker.svelte';
	import Picker from './Picker.svelte';

	/**
	 * A row that opens the picker list with several choices: toggling keeps it open. Empty
	 * selection reads "Todas".
	 */
	let {
		legend,
		title,
		plural,
		items,
		value = $bindable()
	}: {
		legend: string;
		title: string;
		/** Summary noun for two or more selected ("cuentas" gives "2 cuentas"). */
		plural: string;
		items: PickerItem[];
		value: string[];
	} = $props();

	const labelId = $props.id();

	const summary = $derived(
		value.length === 0
			? es.movements.all
			: value.length === 1
				? (items.find((i) => i.id === value[0])?.name ?? '1')
				: `${value.length} ${plural}`
	);
</script>

<Picker
	{labelId}
	label={legend}
	{title}
	value={summary}
	placeholder={value.length === 0}
	scrollMargin={false}
	valueClass="truncate"
>
	<OptionList
		{items}
		empty={{ icon: 'filters', text: es.ui.noOptions }}
		key={(item) => item.id}
		title={(item) => item.name}
		glyph={(item) => ({ icon: item.icon, tone: toneOf(item.color) })}
		description={(item) => (item.archived ? ARCHIVED_LABEL : undefined)}
		meta={(item) => item.meta}
		value={(item) => item.id}
		on={(item) => value.includes(item.id)}
		onpick={(item) =>
			(value = value.includes(item.id) ? value.filter((v) => v !== item.id) : [...value, item.id])}
	/>
</Picker>
