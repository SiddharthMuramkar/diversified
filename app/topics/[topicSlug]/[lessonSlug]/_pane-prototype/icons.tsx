// Throwaway prototype (#42). 16-unit stroke icons; their drawn size is --pp-icon.
import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export const PinIcon = () => <Icon><path d="M9.6 1.9 14.1 6.4M10.7 3 6.6 6.1 3.9 6.4l5.7 5.7.3-2.7 3.1-4.1M6.7 9.3 2.3 13.7" /></Icon>;
export const CloseIcon = () => <Icon><path d="m3.6 3.6 8.8 8.8m0-8.8-8.8 8.8" /></Icon>;
export const TutorIcon = () => <Icon><path d="M2.5 3.5h11v7H7l-3 2v-2H2.5zM5.5 7h5" /></Icon>;
export const WidgetIcon = () => <Icon><path d="M2.5 3h11v10h-11zM2.5 6h11M6 6v7" /></Icon>;
export const PinnedIcon = () => <Icon><path d="M4 2.5h8v11l-4-2.6-4 2.6z" /></Icon>;
export const NotesIcon = () => <Icon><path d="M4.5 2.5h7.5v11l-3.75-2.4-3.75 2.4zM2.5 4.5v7" /></Icon>;
export const SunIcon = () => <Icon><circle cx="8" cy="8" r="2.6" /><path d="M8 1.6v1.5m0 9.8v1.5M1.6 8h1.5m9.8 0h1.5M3.5 3.5l1 1m7 7 1 1m-9 0 1-1m7-7 1-1" /></Icon>;
export const MoonIcon = () => <Icon><path d="M13.6 9.6A5.9 5.9 0 0 1 6.4 2.4a5.9 5.9 0 1 0 7.2 7.2Z" /></Icon>;
export const OpenedIcon = () => <Icon><path d="M4 4l7.5 7.5M11.5 6v5.5H6" /></Icon>;
export const ReplacedIcon = () => <Icon><path d="M3 5.5h9.5m-2.5-2.5 2.5 2.5-2.5 2.5M13 10.5H3.5m2.5 2.5-2.5-2.5 2.5-2.5" /></Icon>;
export const FoldedIcon = () => <Icon><path d="M12 12 4.5 4.5M4.5 10V4.5H10" /></Icon>;
export const AskedIcon = () => <Icon><path d="M6 6.2a2 2 0 1 1 2.9 1.8c-.6.3-.9.7-.9 1.4M8 11.9v.1" /><circle cx="8" cy="8" r="6" /></Icon>;
