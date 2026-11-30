import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';

const Logo3DCanvas = lazy(() => import('./Logo3DCanvas'));
const SPIN_DURATION_MS = 500;
const IDLE_RESET_MS = 3000;
const PROXIMITY_RADIUS_PX = 240;
const LOOK_RANGE_PX = 460;

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    if (this.props.onError) this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function supportsWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch {
    return false;
  }
}

function shouldUse3D() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn && conn.saveData) return false;
  if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) return false;
  if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) {
    return false;
  }
  return supportsWebGL();
}

function hasFinePointer() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export default function Logo3DButton({ to = '/builder', label = 'Toque aquí', className = '' }) {
  const linkRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const nearRef = useRef(false);
  const hoveredRef = useRef(false);
  const spinRef = useRef({ active: false, startTime: 0, startRotY: null, startRotX: null });
  const spinningRef = useRef(false);
  const navTimerRef = useRef(null);

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [mount3D, setMount3D] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [canvasFailed, setCanvasFailed] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isNear, setIsNear] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);

  // Respect live changes to prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        setMount3D(false);
        setCanvasReady(false);
        pointerRef.current.active = false;
        pointerRef.current.x = 0;
        pointerRef.current.y = 0;
        nearRef.current = false;
        setIsNear(false);
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  // Defer loading the 3D bundle until after initial paint so LCP/Lighthouse stay fast
  useEffect(() => {
    if (reducedMotion || canvasFailed || !shouldUse3D()) return undefined;

    let cancelled = false;
    const enable = () => {
      if (!cancelled) setMount3D(true);
    };

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(enable, { timeout: 1500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const timer = window.setTimeout(enable, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [reducedMotion, canvasFailed]);

  // Pause rendering when scrolled off-screen
  useEffect(() => {
    const el = linkRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsVisible(entries[0].isIntersecting);
      },
      { rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Pause rendering when tab is hidden
  useEffect(() => {
    const onVis = () => setIsTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Full-page fine-pointer awareness (desktop/laptop only, RAF-throttled, 3s idle/leave reset)
  useEffect(() => {
    if (reducedMotion || !isVisible || !isTabVisible || !hasFinePointer()) return undefined;

    let rafId = 0;
    let idleTimer = 0;
    let latestX = 0;
    let latestY = 0;
    let hasPending = false;

    const resetToCenter = () => {
      pointerRef.current.active = false;
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
      if (nearRef.current && !hoveredRef.current) {
        nearRef.current = false;
        setIsNear(false);
      }
    };

    const processPointer = () => {
      rafId = 0;
      if (!hasPending || !linkRef.current) return;
      hasPending = false;

      const rect = linkRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = latestX - cx;
      const dy = latestY - cy;

      const nx = Math.max(-1, Math.min(1, dx / LOOK_RANGE_PX));
      const ny = Math.max(-1, Math.min(1, -dy / LOOK_RANGE_PX));

      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
      pointerRef.current.active = true;

      const dist = Math.hypot(dx, dy);
      const nextNear = dist < PROXIMITY_RADIUS_PX || hoveredRef.current;
      if (nextNear !== nearRef.current) {
        nearRef.current = nextNear;
        setIsNear(nextNear);
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      latestX = e.clientX;
      latestY = e.clientY;
      hasPending = true;
      if (!rafId) rafId = window.requestAnimationFrame(processPointer);

      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(resetToCenter, IDLE_RESET_MS);
    };

    const onLeaveWindow = () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      resetToCenter();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeaveWindow);
    window.addEventListener('blur', onLeaveWindow);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onLeaveWindow);
      window.removeEventListener('blur', onLeaveWindow);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (idleTimer) window.clearTimeout(idleTimer);
    };
  }, [reducedMotion, isVisible, isTabVisible]);

  useEffect(() => {
    const onPageShow = (e) => {
      if (e.persisted) {
        spinningRef.current = false;
        spinRef.current = { active: false, startTime: 0, startRotY: null, startRotX: null };
        setIsSpinning(false);
        if (navTimerRef.current) {
          window.clearTimeout(navTimerRef.current);
          navTimerRef.current = null;
        }
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, []);

  const handleReady = useCallback(() => {
    setCanvasReady(true);
  }, []);

  const handleCanvasError = useCallback(() => {
    setCanvasFailed(true);
    setCanvasReady(false);
    setMount3D(false);
  }, []);

  const handlePointerEnter = (e) => {
    if (e.pointerType !== 'mouse') return;
    hoveredRef.current = true;
    nearRef.current = true;
    setIsHovered(true);
    setIsNear(true);
  };

  const handlePointerLeave = () => {
    hoveredRef.current = false;
    setIsHovered(false);
  };

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);

  const handleClick = (e) => {
    // Allow default browser behavior for modifier clicks (open in new tab/window)
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    // Prevent double triggers while celebratory spin is running
    if (spinningRef.current) {
      e.preventDefault();
      return;
    }
    // prefers-reduced-motion: instant navigation, no spin
    if (reducedMotion) {
      return;
    }

    e.preventDefault();
    spinningRef.current = true;
    setIsSpinning(true);
    spinRef.current = {
      active: true,
      startTime: performance.now(),
      startRotY: null,
      startRotX: null,
    };

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
    } catch {
      // Ignore haptics errors
    }

    if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    navTimerRef.current = window.setTimeout(() => {
      window.location.assign(to);
    }, SPIN_DURATION_MS);
  };

  const show3D = mount3D && !reducedMotion && !canvasFailed;
  const isActive = show3D && isVisible && isTabVisible;
  const isHighlighted = (isNear || isHovered || isFocused || isSpinning) && !reducedMotion;
  const shouldBreathe = !reducedMotion && !isSpinning && !isHovered && !isNear;
  const useCssSpinFallback = isSpinning && !(show3D && canvasReady) && !reducedMotion;

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      <a
        ref={linkRef}
        href={to}
        aria-label="Abrir el creador de lista"
        aria-busy={isSpinning ? 'true' : undefined}
        onClick={handleClick}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="group relative inline-flex items-center justify-center w-[184px] h-[184px] sm:w-[240px] sm:h-[240px] rounded-full select-none touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E2512F] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0F2E30]"
        style={{
          transform: isHighlighted && !isSpinning ? 'translateY(-4px)' : 'translateY(0)',
          transition: reducedMotion ? 'none' : 'transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        {/* Expanding brand-orange pulse ring every ~2.5s (static ring for reduced-motion) */}
        <span
          aria-hidden="true"
          data-testid="logo-pulse-ring"
          className={`pointer-events-none absolute inset-0 rounded-full logo-pulse-ring ${
            reducedMotion ? 'is-static' : isHighlighted ? 'is-bright' : ''
          }`}
        />

        {/* Soft warm glow behind the medallion (intensifies when cursor is close/hovering/spinning) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-5 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(244,239,230,0.38) 0%, rgba(226,81,47,0.32) 52%, rgba(226,81,47,0) 74%)',
            opacity: isSpinning ? 1 : isHighlighted ? 0.92 : 0.28,
            transform: isSpinning ? 'scale(1.12)' : isHighlighted ? 'scale(1.06)' : 'scale(0.96)',
            transition: reducedMotion ? 'none' : 'opacity 240ms ease, transform 280ms ease',
          }}
        />

        {/* Breathing / spinning medallion wrapper */}
        <span
          aria-hidden="true"
          className={`relative w-full h-full rounded-full overflow-hidden flex items-center justify-center ${
            useCssSpinFallback ? 'logo-spin-fallback' : shouldBreathe ? 'logo-breathe' : ''
          }`}
          style={{
            backgroundColor: 'var(--paper)',
            boxShadow: isHighlighted
              ? '0 18px 44px rgba(0, 0, 0, 0.38), 0 0 0 4px rgba(244, 239, 230, 0.94), 0 0 38px rgba(226, 81, 47, 0.34)'
              : '0 12px 30px rgba(0, 0, 0, 0.3), 0 0 0 3px rgba(244, 239, 230, 0.58)',
            transition: reducedMotion ? 'none' : 'box-shadow 240ms ease',
          }}
        >
          {/* Static PNG fallback — painted immediately, zero CLS */}
          <img
            src="/logo.png"
            alt=""
            width={240}
            height={240}
            decoding="async"
            className="w-full h-full object-contain p-3 sm:p-4 rounded-full pointer-events-none"
            style={{
              opacity: canvasReady && show3D ? 0 : 1,
              transition: reducedMotion ? 'none' : 'opacity 260ms ease',
            }}
          />

          {/* Lazily loaded 3D WebGL canvas */}
          {show3D && (
            <span
              className="absolute inset-0 pointer-events-none"
              style={{
                opacity: canvasReady ? 1 : 0,
                transition: reducedMotion ? 'none' : 'opacity 260ms ease',
              }}
            >
              <CanvasErrorBoundary onError={handleCanvasError}>
                <Suspense fallback={null}>
                  <Logo3DCanvas
                    pointerRef={pointerRef}
                    nearRef={nearRef}
                    hoveredRef={hoveredRef}
                    spinRef={spinRef}
                    isActive={isActive}
                    onReady={handleReady}
                    onContextLost={handleCanvasError}
                  />
                </Suspense>
              </CanvasErrorBoundary>
            </span>
          )}
        </span>
      </a>

      {label && (
        <span
          aria-hidden="true"
          data-testid="logo-tap-label"
          className="mt-4 font-body text-sm sm:text-base font-semibold tracking-wide select-none pointer-events-none"
          style={{ color: 'var(--flamboyan)' }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
