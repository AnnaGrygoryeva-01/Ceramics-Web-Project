import type { CSSProperties } from 'react'
import Link from 'next/link'
import { CartIcon, InstagramIcon, MenuIcon } from './HeaderIcons'
import ThemeToggle from './ThemeToggle'
import brace from './UI/nav-bar-line.png'

const INSTAGRAM_URL = 'https://www.instagram.com/anna.gry.ceramics/'

// Opens Instagram in a new tab, so the shop stays open
function InstagramLink ({ className }: { className?: string }) {
  return (
    <a
      href={INSTAGRAM_URL}
      className={['instagram-link', className].filter(Boolean).join(' ')}
      target='_blank'
      rel='noopener noreferrer'
      aria-label='Instagram (opens in a new tab)'
    >
      <InstagramIcon />
    </a>
  )
}

const links = [
  { href: '/shop', label: 'Shop' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/faq', label: 'FAQ' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' }
]

type Props = {
  cartCount: number
  isActive: (href: string) => boolean
  menuOpen: boolean
  onToggleMenu: () => void
  onCloseMenu: () => void
}

export default function HeaderView ({ cartCount, isActive, menuOpen, onToggleMenu, onCloseMenu }: Props) {
  return (
    <header className='site-header'>
      <button
        type='button'
        className='menu-button'
        aria-expanded={menuOpen}
        aria-controls='site-menu'
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={onToggleMenu}
      >
        <MenuIcon />
      </button>
      <Link href='/shop' className='logo' aria-label='Handmade Ceramics by Anna Grygoryeva, home'>
        {/* Drawn in the text colour from a cut-out of the logo, so it follows the theme */}
        <span className='logo__mark' />
      </Link>
      <nav id='site-menu' className='top-bar' data-open={menuOpen || undefined}>
        <div className='top-bar__links'>
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              onClick={onCloseMenu}
            >
              {label}
            </Link>
          ))}
        </div>
        {/* The brace's shape filled with the ink colour (see .top-bar__brace) */}
        <span
          className='top-bar__brace'
          aria-hidden='true'
          style={{ '--brace': `url(${brace.src})`, '--brace-ratio': brace.width / brace.height } as CSSProperties}
        />
        {/* The header's own switch and Instagram link are hidden on phones, so they
            live in the menu there, one above the other */}
        <div className='top-bar__icons'>
          <ThemeToggle className='theme-toggle--menu' />
          <InstagramLink className='instagram-link--menu' />
        </div>
      </nav>
      <InstagramLink />
      <ThemeToggle />
      <Link
        href='/cart'
        className='cart-link'
        aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
        aria-current={isActive('/cart') ? 'page' : undefined}
      >
        <CartIcon />
        {cartCount > 0 && <span className='cart-link__count'>{cartCount}</span>}
      </Link>
    </header>
  )
}
