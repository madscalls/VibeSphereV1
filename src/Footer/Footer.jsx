import './Footer.css'
import { useRef } from 'react'

function Footer() {
  const previousColor = useRef(-1)

  function randomizeStartColor(event) {
    const choices = [0, 1, 2, 3, 4].filter(
      (color) => color !== previousColor.current,
    )
    const color = choices[Math.floor(Math.random() * choices.length)]

    previousColor.current = color
    event.currentTarget.style.setProperty('--color-offset', `${color * -1}s`)
  }

  function randomizeKeyboardStartColor(event) {
    if (event.currentTarget.matches(':focus-visible')) {
      randomizeStartColor(event)
    }
  }

  return (
    <footer aria-label="VibeSphere Footer">
      <p>&copy; 2026 VibeSphere. All rights reserved.</p>
      <span>
        <a
          href="/privacy"
          onMouseEnter={randomizeStartColor}
          onFocus={randomizeKeyboardStartColor}
        >
          Privacy Policy
        </a>{' '}
        |{' '}
        <a
          href="/terms"
          onMouseEnter={randomizeStartColor}
          onFocus={randomizeKeyboardStartColor}
        >
          Terms of Service
        </a>
      </span>
    </footer>
  )
}

export default Footer
