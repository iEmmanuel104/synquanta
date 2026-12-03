import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * A field whose label sits inside the box as a placeholder and shrinks to the
 * top on focus or once filled (180ms). The label keeps "*" or "(optional)".
 * The error message has its own id and is tied to the control with
 * aria-describedby; the wrapper carries [data-field] so the form can shake it.
 */
interface Base {
  id: string;
  label: string;
  /** Text shown after the label: "*" for required, "(optional)" otherwise. */
  hint: string;
  required?: boolean;
  value: string;
  error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onBlur?: () => void;
}

interface InputProps extends Base {
  kind?: 'input';
  type?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  /** 52px tall on phones (the optional single-line fields in the mobile design). */
  compact?: boolean;
}
interface TextareaProps extends Base {
  kind: 'textarea';
}
interface SelectProps extends Base {
  kind: 'select';
  options: string[];
}

type Props = InputProps | TextareaProps | SelectProps;

const box =
  'peer block w-full rounded-[14px] border bg-white px-4 text-[15px] leading-[19px] text-ink outline-none transition-[border-color,box-shadow] duration-150 ' +
  'focus:border-ink focus:shadow-[inset_0_0_0_0.5px_#1B4332]';

export const FloatField = (props: Props) => {
  const { id, label, hint, required, value, error, onChange, onBlur } = props;
  const filled = value !== '';
  const errId = `${id}-error`;
  const border = error ? 'border-[#B42318] focus:border-[#B42318] focus:shadow-[inset_0_0_0_0.5px_#B42318]' : 'border-line';
  const isArea = props.kind === 'textarea';

  let control: ReactNode;
  const common = {
    id,
    name: id,
    value,
    onChange,
    onBlur,
    required,
    'aria-required': required || undefined,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errId : undefined,
  };
  if (props.kind === 'textarea') {
    control = (
      <textarea
        {...common}
        rows={4}
        className={`${box} ${border} h-[120px] resize-none pb-3 pt-[34px] leading-[1.5] lg:h-[132px]`}
      />
    );
  } else if (props.kind === 'select') {
    control = (
      <>
        <select
          {...common}
          className={`${box} ${border} h-[60px] cursor-pointer appearance-none pb-[7px] pr-11 pt-[26px] ${filled ? '' : 'text-transparent'}`}
        >
          <option value="" disabled hidden></option>
          {props.options.map((o) => (
            <option key={o} value={o} className="text-ink">
              {o}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-[21px] text-body"
        />
      </>
    );
  } else {
    control = (
      <input
        {...common}
        type={props.type ?? 'text'}
        autoComplete={props.autoComplete}
        inputMode={props.inputMode}
        className={`${box} ${border} ${props.compact ? 'h-[52px] pb-[5px] pt-[22px] lg:h-[60px] lg:pb-[7px] lg:pt-[26px]' : 'h-[60px] pb-[7px] pt-[26px]'}`}
      />
    );
  }

  // Resting: 15px placeholder centred in the box (or at the top of the
  // textarea). Floated: 12px at the top, body colour; forest + 600 on focus.
  // Class names are spelled out in full so Tailwind can see them.
  const compact = props.kind !== 'textarea' && props.kind !== 'select' && props.compact;
  const rest = isArea ? 'top-[14px]' : compact ? 'top-[16px] lg:top-[20px]' : 'top-[20px]';
  const floated = isArea ? '-translate-y-[2px] scale-[0.8]' : '-translate-y-[8px] scale-[0.8]';
  const floatOnFocus = isArea
    ? 'group-focus-within:-translate-y-[2px] group-focus-within:scale-[0.8]'
    : 'group-focus-within:-translate-y-[8px] group-focus-within:scale-[0.8]';
  return (
    <div data-field={id} className="relative" data-filled={filled || undefined} data-invalid={error ? true : undefined}>
      <div className="group relative">
        {control}
        <label
          htmlFor={id}
          className={[
            'pointer-events-none absolute left-4 origin-top-left whitespace-nowrap text-[15px] leading-[19px] transition-[transform,color] duration-[180ms] ease-[var(--ease-sq)]',
            rest,
            filled ? `${floated} font-medium text-body` : `text-[#5E6E64] ${floatOnFocus}`,
            'group-focus-within:font-semibold group-focus-within:text-forest',
          ].join(' ')}
        >
          {label} {hint}
        </label>
      </div>
      {error && (
        <p id={errId} data-field-msg className="mt-2 text-[13px] leading-[17px] text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
};
