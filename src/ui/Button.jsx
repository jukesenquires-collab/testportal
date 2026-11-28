import s from './ui.module.css'

/** variant: undefined (green) | 'alt' | 'red'.  Pass href to render a link. */
export default function Button({ variant, small, href, className = '', children, ...rest }) {
  const cls = [s.btn, variant && s[variant], small && s.sm, className].filter(Boolean).join(' ')
  if (href) return <a className={cls} href={href} {...rest}>{children}</a>
  return <button type="button" className={cls} {...rest}>{children}</button>
}
