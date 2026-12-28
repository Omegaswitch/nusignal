"use client";

import { useEffect } from "react";

/*
 * CSS mandatory snap only advances when a gesture travels past half a screen, so a single
 * wheel notch or a short swipe snaps back and the page feels stuck. This makes one wheel
 * gesture or one swipe move exactly one screen. Keyboard and scrollbar stay native.
 */
export default function SnapAssist() {
  useEffect(() => {
    const short = window.matchMedia("(max-height: 500px)"); // snap is off there (globals.css)
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stage = document.querySelector<HTMLElement>("#signal-loss > .sticky");
    if (!stage) return;
    // our own eased scroll: the browser's smooth scroll is short and abrupt. Snap is paused while it runs,
    // or mandatory snap would yank each intermediate frame back to the nearest point.
    const html = document.documentElement;
    let anim = 0, target = -1;
    const DURATION = 700;
    const easeOut = (x: number) => 1 - (1 - x) ** 3; // moves the moment you scroll, then settles softly
    const go = (from: number, dir: number) => {
      const step = stage.offsetHeight; // one screen in svh px, the spacing of every snap point
      const max = html.scrollHeight - window.innerHeight;
      const to = Math.max(0, Math.min(max, (Math.round(from / step) + dir) * step));
      cancelAnimationFrame(anim);
      if (reduced.matches || to === window.scrollY) { html.style.scrollSnapType = ""; window.scrollTo(0, to); target = -1; return; }
      target = to;
      const start = window.scrollY;
      let t0 = -1;
      html.style.scrollSnapType = "none";
      const tick = (now: number) => {
        // the clock starts one frame before the first tick: rAF time is the frame's start, earlier than the input
        // event, so performance.now() from the handler gave a negative x and a backward jerk on the first frame
        if (t0 < 0) t0 = now - 1000 / 60;
        const x = Math.min(1, (now - t0) / DURATION);
        window.scrollTo(0, start + (to - start) * easeOut(x));
        if (x < 1) anim = requestAnimationFrame(tick);
        else { html.style.scrollSnapType = ""; target = -1; }
      };
      anim = requestAnimationFrame(tick);
    };

    // one gesture = one step. A gesture ends when wheel events pause; trackpad inertia keeps sending smaller
    // and smaller deltas, so a sudden jump in size and speed during that tail also counts as a new flick.
    // Both: when the main thread is busy Chrome merges queued events into one with the deltas summed (a jump in size
    // only), and uneven delivery makes the speed alone flicker.
    let lastWheel = -1e9, lastMag = 0, lastRate = 0, lastStep = -1e9, lastDir = 0, stepped = false;
    const onWheel = (e: WheelEvent) => {
      if (document.querySelector(".lb:not([hidden])")) return; // the lightbox holds the page still
      if (short.matches || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // ctrl+wheel is zoom
      e.preventDefault();
      // the event's own time, not the handler's, so a late delivery does not open up a fake pause
      const now = e.timeStamp, mag = Math.abs(e.deltaY) * (e.deltaMode ? 40 : 1); // line/page mode: about 40px a line
      const gap = now - lastWheel, rate = mag / Math.max(16, gap);
      // a trackpad ramps up over its first few events: no second step from that within 250ms of the first
      const dir = Math.sign(e.deltaY);
      const fresh = gap > 180 || dir !== lastDir
        || (mag > 20 && mag > lastMag * 1.8 && rate > lastRate * 1.8 && now - lastStep > 250);
      lastWheel = now; lastMag = mag; lastRate = fresh ? mag / 16 : rate; lastDir = dir;
      if (fresh) stepped = false;
      // a slow trackpad swipe starts with 1-3px events: those must not use up the gesture, so the step waits for the first real one
      if (stepped || mag < 4) return;
      stepped = true;
      lastStep = now;
      // chain from where the current move is heading, so quick flicks flow on instead of being swallowed
      go(target >= 0 ? target : window.scrollY, dir);
    };

    // snap is paused for the whole touch, not from touchend: the compositor starts its snap back at the end of the
    // gesture before touchend reaches us, and that pulled the page back 15px (90-170px on a slow phone) before the move
    let startY = 0, startX = 0, startScroll = 0, single = false, held = false;
    const onTouchStart = (e: TouchEvent) => {
      single = e.touches.length === 1 && (window.visualViewport?.scale ?? 1) === 1; // leave pinch-zoom alone
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      startScroll = window.scrollY;
      if (single && !short.matches && !document.querySelector(".lb:not([hidden])")) { held = true; html.style.scrollSnapType = "none"; }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length || !held) return;
      held = false;
      const dy = startY - (e.changedTouches[0]?.clientY ?? startY);
      const dx = startX - (e.changedTouches[0]?.clientX ?? startX);
      if (single && Math.abs(dy) >= 30 && Math.abs(dy) >= Math.abs(dx)) go(startScroll, Math.sign(dy));
      else if (target < 0) go(window.scrollY, 0); // a tap or a sideways drag: settle on the nearest screen, snap back on
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      cancelAnimationFrame(anim);
      html.style.scrollSnapType = "";
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);
  return null;
}
