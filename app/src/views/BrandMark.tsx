import logoUrl from '../assets/logo-mark.png?inline';

type Props = {
  className?: string;
  label?: string;
};

/**
 * Brand logo drawn as a CSS mask, so it takes the current text color and
 * stays sharp on light and dark surfaces. The PNG is inlined as a data URI,
 * so it loads under any base path.
 */
export function BrandMark({ className = '', label }: Props) {
  const mask = `url(${logoUrl})`;
  return (
    <span
      className={`logo-glyph ${className}`.trim()}
      style={{ WebkitMaskImage: mask, maskImage: mask }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
