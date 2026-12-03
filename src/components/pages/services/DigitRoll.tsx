const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * A two-digit counter ("01".."09") whose last digit rolls like a flip
 * counter when the value changes. The roll is a CSS transform transition,
 * switched off under reduced motion. Screen readers get the plain number.
 */
export const DigitRoll = ({ value, className = '' }: { value: number; className?: string }) => {
  const text = String(value).padStart(2, '0');
  const first = text[0];
  const last = Number(text[1]);
  return (
    <span className={`relative inline-flex ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex leading-none">
        <span className="block h-[1em]">{first}</span>
        <span className="relative block h-[1em] overflow-hidden">
          <span
            className="flex flex-col transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            style={{ transform: `translateY(${-last}em)` }}
          >
            {DIGITS.map((d) => (
              <span key={d} className="block h-[1em]">
                {d}
              </span>
            ))}
          </span>
        </span>
      </span>
    </span>
  );
};
