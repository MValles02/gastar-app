<script module lang="ts">
	import type { AccountIconKey, CategoryIconKey } from '#lib/appearance.ts';

	export type IconName =
		| AccountIconKey
		| CategoryIconKey
		| 'search'
		| 'close'
		| 'filters'
		| 'home'
		| 'accounts'
		| 'plus'
		| 'movements'
		| 'categories'
		| 'profile'
		| 'chevron-left'
		| 'chevron-right'
		| 'transfer'
		| 'plan'
		| 'chart'
		| 'bell'
		| 'alert'
		| 'logout'
		| 'check'
		| 'eye'
		| 'eye-off'
		| 'mail'
		| 'clock'
		| 'file-up'
		| 'lock'
		| 'key'
		| 'refresh'
		| 'trash'
		| 'undo'
		| 'arrow-up-right'
		| 'arrow-down'
		| 'loader'
		| 'link'
		| 'unlink'
		| 'pause'
		| 'play'
		| 'archive'
		| 'archive-restore'
		| 'calendar'
		| 'repeat'
		| 'pencil'
		| 'gauge'
		| 'arrow-down-up'
		| 'palette';
</script>

<script lang="ts">
	import type { Component } from 'svelte';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import LogOut from '@lucide/svelte/icons/log-out';
	import FileUp from '@lucide/svelte/icons/file-up';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import Banknote from '@lucide/svelte/icons/banknote';
	import Bus from '@lucide/svelte/icons/bus';
	import Car from '@lucide/svelte/icons/car';
	import Clapperboard from '@lucide/svelte/icons/clapperboard';
	import Gift from '@lucide/svelte/icons/gift';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import HandCoins from '@lucide/svelte/icons/hand-coins';
	import HeartPulse from '@lucide/svelte/icons/heart-pulse';
	import PawPrint from '@lucide/svelte/icons/paw-print';
	import Plane from '@lucide/svelte/icons/plane';
	import ShoppingCart from '@lucide/svelte/icons/shopping-cart';
	import Shirt from '@lucide/svelte/icons/shirt';
	import Utensils from '@lucide/svelte/icons/utensils';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import Trash from '@lucide/svelte/icons/trash';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Archive from '@lucide/svelte/icons/archive';
	import ArchiveRestore from '@lucide/svelte/icons/archive-restore';
	import Calendar from '@lucide/svelte/icons/calendar';
	import Repeat from '@lucide/svelte/icons/repeat';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Gauge from '@lucide/svelte/icons/gauge';
	import ArrowDownUp from '@lucide/svelte/icons/arrow-down-up';
	import Palette from '@lucide/svelte/icons/palette';
	import Zap from '@lucide/svelte/icons/zap';
	import Bell from '@lucide/svelte/icons/bell';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import Check from '@lucide/svelte/icons/check';
	import Clock from '@lucide/svelte/icons/clock';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CircleDollarSign from '@lucide/svelte/icons/circle-dollar-sign';
	import Coins from '@lucide/svelte/icons/coins';
	import CreditCard from '@lucide/svelte/icons/credit-card';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import House from '@lucide/svelte/icons/house';
	import Landmark from '@lucide/svelte/icons/landmark';
	import Key from '@lucide/svelte/icons/key';
	import Lock from '@lucide/svelte/icons/lock';
	import Link from '@lucide/svelte/icons/link';
	import Unlink from '@lucide/svelte/icons/unlink';
	import List from '@lucide/svelte/icons/list';
	import Mail from '@lucide/svelte/icons/mail';
	import PiggyBank from '@lucide/svelte/icons/piggy-bank';
	import Plus from '@lucide/svelte/icons/plus';
	import Search from '@lucide/svelte/icons/search';
	import ListFilter from '@lucide/svelte/icons/list-filter';
	import X from '@lucide/svelte/icons/x';
	import Smartphone from '@lucide/svelte/icons/smartphone';
	import Tag from '@lucide/svelte/icons/tag';
	import User from '@lucide/svelte/icons/user';
	import Vault from '@lucide/svelte/icons/vault';
	import Wallet from '@lucide/svelte/icons/wallet';

	/** Lucide at stroke 1.75; `size` picks --icon-sm, --icon-md or --icon-lg (default lg). Classes spelled out so Tailwind sees them. */
	let { name, size = 'lg' }: { name: IconName; size?: 'sm' | 'md' | 'lg' } = $props();

	const sizeClass = { sm: 'size-icon-sm', md: 'size-icon-md', lg: 'size-icon-lg' } as const;

	const icons: Record<
		IconName,
		Component<{ class?: string; strokeWidth?: number; 'aria-hidden'?: 'true' }>
	> = {
		home: House,
		accounts: Wallet,
		plus: Plus,
		movements: List,
		categories: Tag,
		profile: User,
		'chevron-left': ChevronLeft,
		'chevron-right': ChevronRight,
		transfer: ArrowLeftRight,
		plan: CalendarCheck,
		chart: ChartColumn,
		bell: Bell,
		alert: CircleAlert,
		logout: LogOut,
		check: Check,
		eye: Eye,
		'eye-off': EyeOff,
		mail: Mail,
		clock: Clock,
		'file-up': FileUp,
		lock: Lock,
		key: Key,
		refresh: RefreshCw,
		trash: Trash,
		undo: Undo2,
		'arrow-up-right': ArrowUpRight,
		'arrow-down': ArrowDown,
		loader: LoaderCircle,
		link: Link,
		unlink: Unlink,
		pause: Pause,
		play: Play,
		archive: Archive,
		'archive-restore': ArchiveRestore,
		calendar: Calendar,
		repeat: Repeat,
		pencil: Pencil,
		gauge: Gauge,
		'arrow-down-up': ArrowDownUp,
		palette: Palette,
		tag: Tag,
		search: Search,
		close: X,
		filters: ListFilter,
		bank: Landmark,
		wallet: Wallet,
		cash: Banknote,
		card: CreditCard,
		'piggy-bank': PiggyBank,
		dollar: CircleDollarSign,
		coins: Coins,
		safe: Vault,
		briefcase: Briefcase,
		phone: Smartphone,
		cart: ShoppingCart,
		food: Utensils,
		transport: Bus,
		car: Car,
		health: HeartPulse,
		education: GraduationCap,
		entertainment: Clapperboard,
		gift: Gift,
		travel: Plane,
		services: Zap,
		clothing: Shirt,
		pets: PawPrint,
		salary: HandCoins
	};

	const Lucide = $derived(icons[name]);
</script>

<Lucide class={sizeClass[size]} strokeWidth={1.75} aria-hidden="true" />
