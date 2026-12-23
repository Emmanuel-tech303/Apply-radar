import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function RadarLogoIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.75" strokeOpacity="0.45" />
      <circle cx="12" cy="12" r="5.25" stroke="currentColor" strokeWidth="1.75" strokeOpacity="0.75" />
      <path
        d="M12 12L18.4 6.2"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M12 2.75A9.25 9.25 0 0 1 18.6 5.6L12 12V2.75Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <circle cx="16.8" cy="8.2" r="1.4" fill="#fff" />
    </svg>
  );
}

export function GmailBadgeIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2.2" y="4.5" width="19.6" height="15" rx="3" fill="#1B1314" stroke="#EA4335" strokeWidth="1.5" />
      <path d="M3.5 6.8L12 13.1L20.5 6.8" stroke="#EA4335" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 18.5V10.5L12 15.2L18.5 10.5V18.5" stroke="#FBBC05" strokeWidth="1.2" strokeOpacity="0.55" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function YahooBadgeIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2.2" y="3.2" width="19.6" height="17.6" rx="4" fill="#1D1628" stroke="#9B6BFF" strokeWidth="1.5" />
      <path d="M6.8 8.2L10.6 13.4V16.8M14.4 8.2L10.6 13.4" stroke="#D2B8FF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.2 8.2L16.4 13.1" stroke="#B68CFF" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16.1" cy="16.1" r="1.15" fill="#B68CFF" />
    </svg>
  );
}

export function EmailForwardIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2.5" y="5" width="15.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
      <path d="M3.5 6.8L10.25 11.6L17 6.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 15.5H21.2M18.6 12.8L21.5 15.5L18.6 18.2" stroke="#C85A32" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FollowupPulseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" strokeDasharray="3 2.5" />
      <path d="M12 7.5V12L15.2 13.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18.2" cy="5.8" r="2.2" fill="#C85A32" />
    </svg>
  );
}

export function InterviewGuideIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="4" y="3.5" width="16" height="17" rx="3" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8 9H16M8 13H13.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M8 16.5L9.6 18L12.5 15.2" stroke="#246B4F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
