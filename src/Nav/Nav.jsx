import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import gsap from "gsap";

import {
  GENRES,
  getGenre,
  getRandomGenre,
} from "../data/genreConfig.js";

import "./Nav.css";
import ColorPicker from "./ColorPicker.jsx";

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
  );
}

function Nav({
  selectedGenre = "all",
  onGenreChange,
  customColor,
  onColorChange,
  onColorReset,
}) {
  const [open, setOpen] = useState(false);

  const previousColor = useRef(-1);
  const dropdownRef = useRef(null);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const timelineRef = useRef(null);

  const panelId = useId();

  const genre = getGenre(selectedGenre);

  const genreLabel =
    genre?.label ?? "GENRES";

  // Existing randomized navigation colors
  function randomizeStartColor(event) {
    const control =
      event.currentTarget.closest(".nav-button");

    if (!control) return;

    const choices = [0, 1, 2, 3, 4].filter(
      (color) => color !== previousColor.current
    );

    const color =
      choices[
        Math.floor(Math.random() * choices.length)
      ];

    previousColor.current = color;

    control.style.setProperty(
      "--color-offset",
      `${color * -1}s`
    );
  }

  function randomizeKeyboardStartColor(event) {
    if (
      event.currentTarget.matches(":focus-visible")
    ) {
      randomizeStartColor(event);
    }
  }

  // Create reversible dropdown animation
  useLayoutEffect(() => {
    const panel = panelRef.current;

    if (!panel) return;

    const items =
      panel.querySelectorAll(".genre-option");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const context = gsap.context(() => {
      gsap.set(panel, {
        autoAlpha: 0,
        y: -8,
        scale: 0.98,
      });

      gsap.set(items, {
        opacity: 0,
        x: -6,
      });

      const timeline = gsap.timeline({
        paused: true,
      });

      timeline
        .to(panel, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: reducedMotion ? 0 : 0.28,
          ease: "power2.out",
        })
        .to(
          items,
          {
            opacity: 1,
            x: 0,
            duration: reducedMotion ? 0 : 0.22,
            stagger: reducedMotion ? 0 : 0.035,
            ease: "power2.out",
          },
          reducedMotion ? 0 : 0.08
        );

      timelineRef.current = timeline;
    }, panel);

    return () => {
      context.revert();
      timelineRef.current = null;
    };
  }, []);

  // Play or reverse the animation
  useEffect(() => {
    const timeline = timelineRef.current;

    if (!timeline) return;

    if (open) {
      timeline.timeScale(1).play();
    } else {
      timeline.timeScale(1.5).reverse();
    }
  }, [open]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        !dropdownRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [open]);

  // Select a specific genre
  function selectGenre(genreId) {
    onGenreChange(genreId);
    setOpen(false);
    triggerRef.current?.focus();
  }

  // Restore ALL mode
  function handleAll() {
    onGenreChange("all");
    setOpen(false);
  }

  // Random genre, excluding current selection
  function handleSurprise() {
    onGenreChange(
      getRandomGenre(selectedGenre)
    );

    setOpen(false);
  }

  // Arrow-key navigation inside the dropdown
  function handleOptionKeyDown(event) {
    const keys = [
      "ArrowDown",
      "ArrowUp",
      "Home",
      "End",
    ];

    if (!keys.includes(event.key)) return;

    event.preventDefault();

    const options = Array.from(
      panelRef.current.querySelectorAll(
        ".genre-option"
      )
    );

    const currentIndex =
      options.indexOf(document.activeElement);

    let nextIndex = currentIndex;

    if (event.key === "ArrowDown") {
      nextIndex =
        (currentIndex + 1) % options.length;
    }

    if (event.key === "ArrowUp") {
      nextIndex =
        (currentIndex - 1 + options.length) %
        options.length;
    }

    if (event.key === "Home") {
      nextIndex = 0;
    }

    if (event.key === "End") {
      nextIndex = options.length - 1;
    }

    options[nextIndex]?.focus();
  }

  return (
    <nav
      className="vibe-nav"
      aria-label="VibeSphere Navigation"
    >
      <ul>
        {/* ALL */}
        <li>
          <button
            type="button"
            className="nav-button"
            aria-label="All genres"
            aria-pressed={selectedGenre === "all"}
            onClick={handleAll}
            onMouseEnter={randomizeStartColor}
            onFocus={randomizeKeyboardStartColor}
          >
            <span aria-hidden="true">
              ALL
            </span>

            <span
              className="hover-text"
              aria-hidden="true"
            >
              ALL
            </span>
          </button>
        </li>

        {/* Genre dropdown */}
        <li
          className="genre-dropdown"
          ref={dropdownRef}
          onBlur={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget
              )
            ) {
              setOpen(false);
            }
          }}
        >
          <button
            ref={triggerRef}
            type="button"
       className={`nav-button genre-trigger${
  open ? " is-open" : ""
}${genre || customColor ? " genre-active" : ""}`}
style={{
  "--genre-color": customColor ?? genre?.color ?? "#ffffff",
}}
            aria-label={`Choose genre. Current: ${genreLabel}`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(
              (current) => !current
            )}
            onMouseEnter={randomizeStartColor}
            onFocus={randomizeKeyboardStartColor}
          >
            <span className="genre-label">
              <span aria-hidden="true">
                {genreLabel}
              </span>

              <span
                className="hover-text"
                aria-hidden="true"
              >
                {genreLabel}
              </span>
            </span>

            <svg
              className="genre-chevron"
              viewBox="0 0 12 12"
              aria-hidden="true"
            >
              <path d="M2 4 L6 8 L10 4" />
            </svg>
          </button>

          <div
            id={panelId}
            ref={panelRef}
            className={`genre-panel${
              open ? " is-open" : ""
            }`}
            aria-hidden={!open}
            inert={!open}
          >
            <div className="genre-panel-header">
              SELECT FREQUENCY
            </div>

            <div
              className="genre-options"
              role="group"
              aria-label="Music genres"
              onKeyDown={handleOptionKeyDown}
            >
              {GENRES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`genre-option${
                    selectedGenre === item.id
                      ? " is-selected"
                      : ""
                  }`}
                  style={{
                    "--genre-color": item.color,
                  }}
                  aria-pressed={
                    selectedGenre === item.id
                  }
                  tabIndex={open ? 0 : -1}
                  onClick={() =>
                    selectGenre(item.id)
                  }
                >
                  <span>{item.label}</span>

                  <span
                    className="genre-indicator"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </li>

        {/* Surprise Me */}
        <li>
          <button
            type="button"
            className="nav-button icon-button"
            aria-label="Surprise Me"
            title="Surprise Me"
            onClick={handleSurprise}
            onMouseEnter={randomizeStartColor}
            onFocus={randomizeKeyboardStartColor}
          >
            <Sparkles />
          </button>
        </li>
        <ColorPicker
          customColor={customColor}
          onColorChange={onColorChange}
          onReset={onColorReset}
        />
      </ul>
    </nav>
  );
}

export default Nav;