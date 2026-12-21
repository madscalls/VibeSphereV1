import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

import "./Youtube.css";

export default function VideoOverlay({ selection, onClosed }) {
  const backdropRef = useRef(null);
  const previewRef = useRef(null);
  const detailsRef = useRef(null);
  const timelineRef = useRef(null);
  const isClosing = useRef(false);

  const close = useCallback(() => {
    if (isClosing.current || !timelineRef.current) return;

    isClosing.current = true;
    timelineRef.current.reverse();
  }, []);

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const travelDuration = reducedMotion ? 0.01 : 0.72;
    const targetWidth = Math.min(window.innerWidth * 0.88, 960);
    const targetHeight = targetWidth * (9 / 16);

    gsap.set(previewRef.current, {
      left: selection.originRect.left,
      top: selection.originRect.top,
      width: selection.originRect.width,
      height: selection.originRect.height,
      rotation: selection.originRect.rotation,
      xPercent: 0,
      yPercent: 0,
      borderRadius: 1,
    });
    gsap.set(detailsRef.current, { autoAlpha: 0, y: 18 });

    const timeline = gsap.timeline({
      defaults: { ease: "power3.inOut" },
      onReverseComplete: onClosed,
    });

    timeline
      .to(
        backdropRef.current,
        {
          opacity: 0.68,
          duration: reducedMotion ? 0.01 : 0.38,
        },
        0
      )
      .to(
        previewRef.current,
        {
          left: "50%",
          top: "50%",
          xPercent: -50,
          yPercent: -50,
          width: targetWidth,
          height: targetHeight,
          rotation: 0,
          borderRadius: 12,
          duration: travelDuration,
        },
        0.06
      )
      .to(
        detailsRef.current,
        {
          autoAlpha: 1,
          y: 0,
          duration: reducedMotion ? 0.01 : 0.32,
        },
        travelDuration * 0.72
      );

    timelineRef.current = timeline;

    return () => {
      timeline.kill();
      timelineRef.current = null;
    };
  }, [onClosed, selection]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close]);

  return (
    <section
      className="video-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-preview-title"
    >
      <button
        ref={backdropRef}
        className="video-overlay__backdrop"
        type="button"
        aria-label="Close video preview"
        onClick={close}
      />

      <article ref={previewRef} className="video-preview">
        <div ref={detailsRef} className="video-preview__details">
          <button
            className="video-preview__close"
            type="button"
            aria-label="Close video preview"
            onClick={close}
            autoFocus
          >
            &times;
          </button>

          <div className="video-preview__placeholder" aria-hidden="true">
            <span>PREVIEW</span>
          </div>

          <div className="video-preview__copy">
            <p>{selection.video.genre}</p>
            <h2 id="video-preview-title">{selection.video.title}</h2>
            <span>{selection.video.artist}</span>
          </div>
        </div>
      </article>
    </section>
  );
}
