'use client';

import { useMutation } from '@tanstack/react-query';
import { KeyRoundIcon, LogOutIcon, UserIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { signOutAction } from '@/app/auth/actions';
import { buttonVariants } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { unwrap } from '@/lib/action-result';

import { useUser } from './user-provider';

function initial(text: string) {
	return (Array.from(text.trim())[0] ?? '?').toLocaleUpperCase();
}

const useLogoutMutation = () =>
	useMutation({
		mutationFn: async () => unwrap(await signOutAction())
	});

export function UserMenu() {
	const user = useUser();
	const router = useRouter();
	const logout = useLogoutMutation();

	if (!user) {
		return (
			<div className="flex gap-2">
				<Link
					href="/auth/login"
					className={buttonVariants({
						variant: 'ghost',
						className:
							'hover:bg-primary-foreground/15 hover:text-primary-foreground'
					})}
				>
					Log in
				</Link>
				<Link
					href="/auth/sign-up"
					className={buttonVariants({
						variant: 'ghost',
						className:
							'hover:bg-primary-foreground/15 hover:text-primary-foreground'
					})}
				>
					Sign up
				</Link>
			</div>
		);
	}

	const displayName = user.name ?? user.email;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label="Account menu"
				className="flex size-9 items-center justify-center rounded-full border-2 border-primary bg-primary-foreground text-sm font-semibold text-primary outline-hidden transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-primary-foreground/50 data-popup-open:ring-3 data-popup-open:ring-primary-foreground/50"
			>
				<span aria-hidden>{initial(displayName)}</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<DropdownMenuGroup>
					<DropdownMenuLabel className="grid gap-0.5">
						{user.name && (
							<span className="truncate text-sm text-foreground">
								{user.name}
							</span>
						)}
						<span className="truncate">{user.email}</span>
					</DropdownMenuLabel>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem render={<Link href="/profile" />}>
					<UserIcon />
					Profile
				</DropdownMenuItem>
				<DropdownMenuItem render={<Link href="/profile/password" />}>
					<KeyRoundIcon />
					Change password
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					variant="destructive"
					disabled={logout.isPending}
					onClick={() =>
						logout.mutate(undefined, {
							onSuccess: () => router.push('/'),
							onError: error => toast.error(error.message)
						})
					}
				>
					<LogOutIcon />
					Log out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export function UserMenuSkeleton() {
	return <Skeleton className="size-9 rounded-full bg-primary-foreground/30" />;
}
