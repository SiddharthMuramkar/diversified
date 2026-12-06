'use server';

import { signOut } from '@workos-inc/authkit-nextjs';
import { redirect } from 'next/navigation';
import { hasAuthConfiguration } from '@/lib/auth-config';

export async function signOutAction() {
  if (!hasAuthConfiguration()) redirect('/');
  await signOut();
}
