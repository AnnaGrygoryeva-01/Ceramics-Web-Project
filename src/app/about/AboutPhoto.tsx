'use client'

import Image, { type StaticImageData } from 'next/image'
import { useRef, useState } from 'react'

// The About page photo. Clicking it shows it large over the blurred page, in the
// same viewer as the product photos (see ProductPhotos).
export default function AboutPhoto ({ src, alt }: { src: StaticImageData, alt: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [enlarged, setEnlarged] = useState(false)

  function show () {
    setEnlarged(true)
    dialogRef.current?.showModal()
  }

  return (
    <>
      {/* Not preloaded, so phones and iPads, where it's hidden, don't download it */}
      <button type='button' className='photo-enlarge about__photo' aria-label={`Enlarge: ${alt}`} onClick={show}>
        <Image src={src} alt={alt} sizes='260px' placeholder='blur' />
      </button>

      {/* Esc or a click beside the photo closes it (built into <dialog>), and focus
          goes back to the photo */}
      <dialog
        ref={dialogRef}
        className='lightbox lightbox--blur'
        aria-label={alt}
        onClose={() => setEnlarged(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close()
        }}
      >
        {/* Loaded only once opened */}
        {enlarged && (
          <div className='lightbox__frame lightbox__frame--photo'>
            <Image src={src} alt={alt} sizes='90vw' />
          </div>
        )}
        <button type='button' className='lightbox__close' aria-label='Close' onClick={() => dialogRef.current?.close()}>
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M6 6l12 12M18 6L6 18' />
          </svg>
        </button>
      </dialog>
    </>
  )
}
