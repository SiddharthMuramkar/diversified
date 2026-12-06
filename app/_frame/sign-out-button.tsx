"use client";

import { useProgressSaving } from "./progress-saving";

export default function SignOutButton() {
  const saving = useProgressSaving();
  return <button className="button" type="submit" disabled={saving}>Sign out</button>;
}
