import './Nav.css'
import { useRef, useState } from 'react'

function Sparkles() {
  return (
    <svg
      className="sparkles-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
    >
      <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
      <path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z" />
    </svg>
  )
}

function Nav() {
  const genres = ['Hip-Hop', 'Pop', 'R&B', 'EDM', 'Country', 'Reggae', 'Alternative']
  const [genre, setGenre] = useState('')
  const previousColor = useRef(-1)

  function randomizeStartColor(event) {
    const control = event.currentTarget.closest('.nav-button')

    if (!control) return

    const choices = [0, 1, 2, 3, 4].filter(
      (color) => color !== previousColor.current,
    )
    const color = choices[Math.floor(Math.random() * choices.length)]

    previousColor.current = color
    control.style.setProperty('--color-offset', `${color * -1}s`)
  }

  function randomizeKeyboardStartColor(event) {
    if (event.currentTarget.matches(':focus-visible')) {
      randomizeStartColor(event)
    }
  }

  return (
    <nav aria-label="VibeSphere Navigation">
      <ul>
        <li>
          <a
            className="nav-button"
            href="./"
            onMouseEnter={randomizeStartColor}
            onFocus={randomizeKeyboardStartColor}
          >
            <span aria-hidden="true">ALL</span>
            <span className="hover-text" aria-hidden="true">
              ALL
            </span>
          </a>
        </li>
        <li>
          <label
            className="nav-button genre-picker"
            onMouseEnter={randomizeStartColor}
          >
            <span className="sr-only">Choose a genre</span>
            <span className="genre-value" aria-hidden="true">
              {genre || 'GENRES'}
            </span>
            <span className="hover-text" aria-hidden="true">
              {genre || 'GENRES'}
            </span>
            <select
              name="genre"
              value={genre}
              aria-label="Choose a genre"
              onFocus={randomizeKeyboardStartColor}
              onChange={(event) => setGenre(event.target.value)}
            >
              <option value="" disabled>
                GENRES
              </option>
              {genres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </label>
        </li>
        <li>
          <a
            className="nav-button icon-button"
            href="/contact"
            aria-label="Sparkles"
            onMouseEnter={randomizeStartColor}
            onFocus={randomizeKeyboardStartColor}
          >
            <Sparkles />
          </a>
        </li>
      </ul>
    </nav>
  )
}

export default Nav
