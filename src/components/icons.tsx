import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function BrushIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14.5 4.5l5 5-9 9c-1.2 1.2-4.6 1.9-6.2.3C2.7 17.2 3.4 13.8 4.6 12.6l9.9-8.1z" />
      <path d="M12 7l5 5" />
    </svg>
  );
}

export function EraserIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 20H8.5" />
      <path d="M18.3 8.2l-8.5 8.5a2 2 0 01-2.8 0l-3-3a2 2 0 010-2.8l8.5-8.5a2 2 0 012.8 0l3 3a2 2 0 010 2.8z" />
      <path d="M9.5 5.4l6 6" />
    </svg>
  );
}

export function FillIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 3l10 10-5.6 5.6a2 2 0 01-2.8 0L4 14a2 2 0 010-2.8L9.5 5.5" />
      <path d="M18.5 14s2 2.2 2 3.5a2 2 0 11-4 0c0-1.3 2-3.5 2-3.5z" />
    </svg>
  );
}

export function PickerIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20l4.5-1 9.7-9.7a1.8 1.8 0 000-2.5l-1-1a1.8 1.8 0 00-2.5 0L5 15.5 4 20z" />
      <path d="M13 4.5l6.5 6.5" />
    </svg>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="9" r="1.5" />
      <path d="M20.5 16l-4.7-4.7a1 1 0 00-1.4 0L5 20.7" />
    </svg>
  );
}

export function TextIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 6.5V5h14v1.5" />
      <path d="M12 5v14" />
      <path d="M9 19h6" />
    </svg>
  );
}

/* --------------------------------- shell ---------------------------------- */

export function CaseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="6.5" y="3" width="11" height="18" rx="3" />
      <circle cx="9.8" cy="6.3" r="1.1" />
      <path d="M14 18.5h.01" />
    </svg>
  );
}

export function SmartphoneIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2" />
      <path d="M12 19.5v2" />
      <path d="M2.5 12h2" />
      <path d="M19.5 12h2" />
      <path d="M5.3 5.3l1.4 1.4" />
      <path d="M17.3 17.3l1.4 1.4" />
      <path d="M18.7 5.3l-1.4 1.4" />
      <path d="M6.7 17.3l-1.4 1.4" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
    </svg>
  );
}

export function MonitorIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="4" width="19" height="12.5" rx="2" />
      <path d="M8.5 20.5h7" />
      <path d="M12 16.5v4" />
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.1 9a3 3 0 015.8 1c0 2-3 2.2-3 4" />
      <path d="M12 17.5h.01" />
    </svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 8.5A2.5 2.5 0 017 6h1l1.2-1.8a1 1 0 01.83-.45h3.94a1 1 0 01.83.45L16.5 6H17a2.5 2.5 0 012.5 2.5v8A2.5 2.5 0 0117 19H7a2.5 2.5 0 01-2.5-2.5v-8z" />
      <circle cx="12" cy="12.5" r="3.2" />
    </svg>
  );
}

export function UndoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
    </svg>
  );
}

export function RedoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M15 14l5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 000 11H13" />
    </svg>
  );
}

export function LayersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.5L3 6.75l9 4.25 9-4.25L12 2.5z" />
      <path d="M3 12l9 4.25L21 12" />
      <path d="M3 17l9 4.25L21 17" />
    </svg>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1-5.4-2.9-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8L12 3z" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function XIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 7h15" />
      <path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7" />
      <path d="M6.5 7l.8 12a2 2 0 002 1.9h5.4a2 2 0 002-1.9l.8-12" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export function SaveIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M15.5 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V6.5L15.5 3z" />
      <path d="M15 3v5h4" />
      <rect x="8" y="13" width="8" height="8" rx="1" />
    </svg>
  );
}

export function FolderOpenIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 12V6a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2V12" />
      <path d="M4.1 20h14.2a1.5 1.5 0 001.44-1.08l1.6-5A1.5 1.5 0 0019.9 12H5.7a1.5 1.5 0 00-1.44 1.08l-1.6 5A1.5 1.5 0 004.1 20z" />
    </svg>
  );
}

export function RotateCcwIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 12a9 9 0 102.64-6.36L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 9.5l6 6 6-6" />
    </svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function MouseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7.5" y="2.5" width="9" height="19" rx="4.5" />
      <path d="M12 6.5v3.5" />
    </svg>
  );
}

export function ZoomInIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="7.5" />
      <path d="M21 21l-4.4-4.4" />
      <path d="M11 8v6" />
      <path d="M8 11h6" />
    </svg>
  );
}

export function PaletteIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3a9 9 0 100 18h1.4a2.2 2.2 0 001.2-4 1.9 1.9 0 011.4-3.2H18a3 3 0 003-3c0-4.6-3.9-7.8-9-7.8z" />
      <circle cx="7.7" cy="11.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="10" cy="7.4" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="7.4" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.8" cy="10.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
