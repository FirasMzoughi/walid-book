import type { ReactNode, SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

/** Line icons on a 24px grid. `mirrored` icons point the other way in right-to-left pages. */
function icon(paths: ReactNode, mirrored = false) {
  return function Icon({ className, ...props }: Props) {
    const classes = ["icon", mirrored && "mirror", className].filter(Boolean).join(" ");
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={classes}
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const Icon = {
  Eye: icon(
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
  ),
  BookOpen: icon(
    <>
      <path d="M12 6.5C10.4 5 8 4.5 4 4.5v13.5c4 0 6.4.5 8 2 1.6-1.5 4-2 8-2V4.5c-4 0-6.4.5-8 2Z" />
      <path d="M12 6.5V20" />
    </>,
  ),
  /** The library mark: two spines and a leaning book. */
  Books: icon(
    <>
      <rect x="3.5" y="4" width="4.5" height="16" rx="1" />
      <rect x="9" y="6.5" width="4" height="13.5" rx="1" />
      <path d="m14.6 7.6 3.5-.9 3.2 12.4-3.5.9-3.2-12.4Z" />
      <path d="M5.75 8v2.5M11 10v2" />
    </>,
  ),
  Layers: icon(
    <>
      <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5Z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5" />
      <path d="m3.5 16.5 8.5 4.5 8.5-4.5" opacity=".45" />
    </>,
  ),
  Users: icon(
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6" />
      <path d="M18.5 14.3A6.5 6.5 0 0 1 21.5 20" />
    </>,
  ),
  Logout: icon(
    <>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="m9 16-4-4 4-4" />
      <path d="M5 12h10" />
    </>,
    true,
  ),
  Sun: icon(
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>,
  ),
  Moon: icon(<path d="M20 14.6A8 8 0 0 1 9.4 4 8 8 0 1 0 20 14.6Z" />),
  Globe: icon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z" />
    </>,
  ),
  Plus: icon(<path d="M12 5v14M5 12h14" />),
  Search: icon(
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>,
  ),
  ChevronStart: icon(<path d="m14.5 18-6-6 6-6" />, true),
  ChevronEnd: icon(<path d="m9.5 18 6-6-6-6" />, true),
  ArrowBack: icon(<path d="M19 12H5m6 6-6-6 6-6" />, true),
  ZoomIn: icon(
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5" />
    </>,
  ),
  ZoomOut: icon(
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2M8.5 11h5" />
    </>,
  ),
  Fit: icon(
    <>
      <path d="M8 3.5H5.5a2 2 0 0 0-2 2V8M16 3.5h2.5a2 2 0 0 1 2 2V8M8 20.5H5.5a2 2 0 0 1-2-2V16M16 20.5h2.5a2 2 0 0 0 2-2V16" />
      <rect x="8" y="7.5" width="8" height="9" rx="1" />
    </>,
  ),
  Expand: icon(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />),
  Trash: icon(
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="m6 7 .9 12.1A1 1 0 0 0 7.9 20h8.2a1 1 0 0 0 1-.9L18 7" />
      <path d="M9 7V4.5h6V7" />
    </>,
  ),
  Pencil: icon(
    <>
      <path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </>,
  ),
  Replace: icon(
    <>
      <path d="M19.5 10A7.5 7.5 0 0 0 6 6.6L4.5 8" />
      <path d="M4.5 4v4h4" />
      <path d="M4.5 14A7.5 7.5 0 0 0 18 17.4l1.5-1.4" />
      <path d="M19.5 20v-4h-4" />
    </>,
  ),
  Upload: icon(
    <>
      <path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5" />
      <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
    </>,
  ),
  File: icon(
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>,
  ),
  Lock: icon(
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>,
  ),
  Check: icon(<path d="m5 12.5 4.5 4.5L19 7.5" />),
  X: icon(<path d="M18 6 6 18M6 6l12 12" />),
  Bag: icon(
    <>
      <path d="M5 8h14l-1.2 11.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z" />
      <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
    </>,
  ),
  Clock: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>,
  ),
  CheckCircle: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.2 2.4 2.4 4.6-4.8" />
    </>,
  ),
  XCircle: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" />
    </>,
  ),
  Infinity: icon(
    <path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4Zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4Z" />,
  ),
  Devices: icon(
    <>
      <rect x="2.5" y="5" width="14" height="10" rx="1.5" />
      <path d="M6 19h7M9.5 15v4" />
      <rect x="16.5" y="9" width="5" height="10.5" rx="1.2" />
    </>,
  ),
  Grid: icon(
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>,
  ),
  Inbox: icon(
    <>
      <path d="M4 13.5 6.3 5.6A1.5 1.5 0 0 1 7.7 4.5h8.6a1.5 1.5 0 0 1 1.4 1.1l2.3 7.9V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18v-4.5Z" />
      <path d="M4 13.5h4.5l1 2h5l1-2H20" />
    </>,
  ),
  Gear: icon(
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3 1a7.5 7.5 0 0 0-2.6-1.5L14 2.6h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.6l-2.3-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.3 1 2-3.4-2-1.5Z" />
    </>,
  ),
  Help: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.2-2.4 3.7M12 16.8v.2" />
    </>,
  ),
  Coins: icon(
    <>
      <ellipse cx="9" cy="7" rx="5.5" ry="2.5" />
      <path d="M3.5 7v4.5C3.5 12.9 6 14 9 14s5.5-1.1 5.5-2.5V7" />
      <path d="M9.5 16.4c.9.4 2.1.6 3.5.6 3 0 5.5-1.1 5.5-2.5V10c0-1.1-1.5-2-3.6-2.4" />
      <path d="M3.5 11.5V16c0 1.4 2.5 2.5 5.5 2.5" opacity=".5" />
    </>,
  ),
  Smartphone: icon(
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
      <path d="M10.8 18.5h2.4" />
    </>,
  ),
  Monitor: icon(
    <>
      <rect x="2.5" y="4" width="19" height="12.5" rx="1.8" />
      <path d="M8.5 20.5h7M12 16.5v4" />
    </>,
  ),
  Phone: icon(
    <path d="M6.6 3.5h2.6l1.4 4.2-2 1.5a11 11 0 0 0 6.2 6.2l1.5-2 4.2 1.4v2.6a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1Z" />,
  ),
  Mail: icon(
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>,
  ),
  Sparkle: icon(<path d="M12 3.5c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5ZM18.5 15.5c.3 1.9 1 2.7 3 3-2 .3-2.7 1-3 3-.3-2-1-2.7-3-3 2-.3 2.7-1.1 3-3Z" />),
  Calculator: icon(
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <rect x="8" y="6" width="8" height="3.5" rx=".8" />
      <path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.8h.01M12 16.8h.01M15.5 16.8h.01" strokeWidth={2.4} />
    </>,
  ),
  Flask: icon(
    <>
      <path d="M9.5 3.5h5M10.5 3.5V9L5 18.5A1.4 1.4 0 0 0 6.2 20.5h11.6a1.4 1.4 0 0 0 1.2-2L13.5 9V3.5" />
      <path d="M7.4 14.5h9.2" />
    </>,
  ),
  Shield: icon(
    <>
      <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6l-7-2.5Z" />
      <path d="m9 12 2.2 2.2L15.2 10" />
    </>,
  ),
  Alert: icon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16.2v.3" />
    </>,
  ),
  ArrowUp: icon(<path d="M12 19V5M6 11l6-6 6 6" />),
  ArrowDown: icon(<path d="M12 5v14M6 13l6 6 6-6" />),
  Tag: icon(
    <>
      <path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.2 7.2a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.2-7.2a1 1 0 0 1-.3-.7Z" />
      <circle cx="8.5" cy="8.5" r="1.5" />
    </>,
  ),
  Calendar: icon(
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>,
  ),
};
