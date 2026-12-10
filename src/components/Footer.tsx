import Link from 'next/link'
import { INSTAGRAM_URL } from '@/lib/site'

// Delivery and returns are answered in the FAQ: these open that question there
// (see FaqHashOpener). Plain <a> so the browser jumps to it even from the FAQ page.
export default function Footer () {
  return (
    <footer className='site-footer'>
      <nav aria-label='Footer'>
        <ul className='site-footer__links'>
          <li><a href='/faq#delivery'>Delivery</a></li>
          <li><a href='/faq#returns'>Returns</a></li>
          <li><Link href='/faq'>FAQ</Link></li>
          <li><Link href='/contact'>Contact</Link></li>
          <li>
            <a href={INSTAGRAM_URL} target='_blank' rel='noopener noreferrer'>
              Instagram<span className='visually-hidden'> (opens in a new tab)</span>
            </a>
          </li>
          <li><Link href='/privacy'>Privacy</Link></li>
        </ul>
      </nav>
      <p className='site-footer__copyright'>&copy; 2026 Anna Grygoryeva</p>
    </footer>
  )
}
