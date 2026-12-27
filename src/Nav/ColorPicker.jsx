import { useEffect, useId, useRef, useState } from "react";
import "./ColorPicker.css";

const PRESETS = [
  "#39f9ec",
  "#06ef35",
  "#f2ff49",
  "#5e2bff",
  "#e70d7e",
  "#ffffff",
];

function HexInput({ color, onColorChange }) {
  const [draft, setDraft] = useState(color);
  const [editing, setEditing] = useState(false);

  function handleChange(event) {
    const value = event.target.value;

    setDraft(value);

    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
      onColorChange(value.toLowerCase());
    }
  }

  return (
    <input
      className="color-picker__hex"
      aria-label="Custom hex color"
      value={editing ? draft : color}
      onFocus={() => {
        setDraft(color);
        setEditing(true);
      }}
      maxLength={7}
      spellCheck={false}
      onChange={handleChange}
      onBlur={() => {
        setDraft(color);
        setEditing(false);
      }}
    />
  );
}

export default function ColorPicker({
  customColor,
  onColorChange,
  onReset,
}) {
  const [open, setOpen] = useState(false);

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  const color = customColor ?? "#39f9ec";

  useEffect(() => {
    if (!open) return;

    function handleOutside(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <li
      ref={rootRef}
      className="color-picker"
      style={{ "--picker-color": color }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`nav-button color-picker__trigger${
          customColor ? " is-custom" : ""
        }`}
        aria-label="Customize sphere color"
        aria-expanded={open}
        aria-controls={panelId}
        title="Customize color"
        onClick={() => setOpen((current) => !current)}
      >
        <svg
          viewBox="0 0 24 24"
          className="palette-icon"
          aria-hidden="true"
        >
          <path d="M12 3a9 9 0 1 0 0 18h1.5a1.5 1.5 0 0 0 1.1-2.5 1.5 1.5 0 0 1 1.1-2.5H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10Z" />

          <circle cx="7.5" cy="11" r="1" />
          <circle cx="11" cy="7.5" r="1" />
          <circle cx="15.5" cy="8.5" r="1" />
          <circle cx="17.5" cy="12.5" r="1" />
        </svg>
      </button>

      <div
        id={panelId}
        className={`color-picker__panel${
          open ? " is-open" : ""
        }`}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="genre-panel-header">
          CUSTOM SPECTRUM
        </div>

        <label className="color-picker__label">
          SELECT COLOR

          <input
            type="color"
            className="color-picker__spectrum"
            value={color}
            onChange={(event) =>
              onColorChange(event.target.value)
            }
          />
        </label>

        <div className="color-picker__value">
          <span className="color-picker__preview" />

          <HexInput
            color={color}
            onColorChange={onColorChange}
          />
        </div>

        <div className="color-picker__presets">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="color-picker__swatch"
              style={{ "--swatch": preset }}
              aria-label={`Select ${preset}`}
              aria-pressed={customColor === preset}
              onClick={() => onColorChange(preset)}
            />
          ))}
        </div>

        <button
          type="button"
          className="color-picker__reset"
          onClick={onReset}
        >
          RESET TO GENRE COLORS
        </button>
      </div>
    </li>
  );
}