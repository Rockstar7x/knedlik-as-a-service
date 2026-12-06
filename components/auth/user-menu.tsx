'use client';

import { KeyRoundIcon, LogOutIcon, UserIcon } from 'lucide-react';
import Link from 'next/link';
import { startTransition } from 'react';

import { signOut } from '@/app/auth/actions';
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

import { useUser } from './user-provider';

/** First letter of the name (or of the email), e.g. "K" for Katka. */
function initial(text: string) {
	// Array.from splits by code points, so a letter outside the BMP stays whole.
	return (Array.from(text.trim())[0] ?? '?').toLocaleUpperCase();
}

export function UserMenu() {
	const user = useUser();

	if (!user) {
		return (
			<div className="flex gap-2">
				{/* The header is bg-primary, so the buttons use its foreground colour. */}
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
			<DropdownMenuTrigger className="flex size-9 items-center justify-center rounded-full border-2 border-primary bg-primary-foreground text-sm font-semibold text-primary transition-opacity outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-primary-foreground/50 data-popup-open:ring-3 data-popup-open:ring-primary-foreground/50">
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
					// signOut() redirects to the home page.
					onClick={() => startTransition(() => signOut())}
				>
					<LogOutIcon />
					Log out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** Shown while UserMenu waits for the user: the round avatar. */
export function UserMenuSkeleton() {
	return <Skeleton className="size-9 rounded-full bg-primary-foreground/30" />;
}
