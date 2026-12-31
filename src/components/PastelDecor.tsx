export const LOGO_IMAGE_URL = '/src/assets/images/clario_logo_mark_1798749982030.jpg';
export const BACKDROP_IMAGE_URL = '/src/assets/images/clario_hero_backdrop_1798749984255.jpg';
export const EMPTY_ILLUSTRATION_URL = '/src/assets/images/clario_empty_clarity_1798749983429.jpg';

/**
 * Tasteful, low-opacity pastel line-art background accents (stars, tiny flowers,
 * clouds, and minimal hearts) positioned strictly near outer margins so main
 * content stays crisp and readable.
 */
export function PastelDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <img
        src={BACKDROP_IMAGE_URL}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover opacity-55"
      />

      {/* Top-right delicate sparkle cluster */}
      <svg
        className="animate-clario-sparkle fixed right-8 top-6 hidden h-12 w-12 text-[#B892E3]/55 lg:block"
        viewBox="0 0 48 48"
        fill="none"
      >
        <path
          d="M24 4L26.8 18.2L41 21L26.8 23.8L24 38L21.2 23.8L7 21L21.2 18.2L24 4Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="38" cy="10" r="1.6" fill="#E397BD" />
        <circle cx="10" cy="34" r="1.4" fill="#C4A1EA" />
      </svg>

      {/* Bottom-left delicate cloud & star doodle */}
      <svg
        className="animate-clario-float fixed bottom-8 left-6 hidden h-16 w-28 text-[#C5A4EB]/50 xl:block"
        viewBox="0 0 120 64"
        fill="none"
      >
        <path
          d="M24 46H92C101 46 106 39 104 31C102 24 95 20 88 21C84 12 73 7 63 11C56 14 52 20 51 25C43 22 33 25 29 33C20 33 16 40 24 46Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 14L17.5 18.5L22 20L17.5 21.5L16 26L14.5 21.5L10 20L14.5 18.5L16 14Z"
          stroke="#E59BC0"
          strokeWidth="1.1"
        />
      </svg>

      {/* Bottom-right tiny flower & heart outline */}
      <svg
        className="fixed bottom-10 right-10 hidden h-16 w-20 text-[#DFA0C0]/55 lg:block"
        viewBox="0 0 80 64"
        fill="none"
      >
        <g transform="translate(22 30)">
          <circle cx="0" cy="-8" r="4.5" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="7.5" cy="-2.5" r="4.5" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="4.8" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="-4.8" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="-7.5" cy="-2.5" r="4.5" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="0" cy="0" r="2.2" fill="#CEB2F0" />
        </g>
        <path
          d="M58 24C58 20.8 55.2 18.5 52.5 19.6C51 20.2 50 21.6 50 21.6C50 21.6 49 20.2 47.5 19.6C44.8 18.5 42 20.8 42 24C42 28.5 50 34 50 34C50 34 58 28.5 58 24Z"
          stroke="#C29BE8"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
