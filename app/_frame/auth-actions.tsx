import { signOutAction } from "../actions";
import SignInLinks from "./sign-in-links";
import SignOutButton from "./sign-out-button";

export default function AuthActions({ authenticated, authEnabled }: { authenticated: boolean; authEnabled: boolean }) {
  if (authenticated) {
    return <form action={signOutAction}><SignOutButton /></form>;
  }
  if (!authEnabled) return null;
  return <SignInLinks />;
}
