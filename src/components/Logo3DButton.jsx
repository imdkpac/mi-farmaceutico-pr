import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';

const Logo3DCanvas = lazy(() => import('./Logo3DCanvas'));
const INTERACTED_KEY = 'mf_hero_logo_interacted';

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

function readInteracted() {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(INTERACTED_KEY) === '1';
  } catch {
    return false;
  }
}

export default function Logo3DButton({ to = '/builder', hint = '', className = '' }) {
  const linkRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef(false);
  const pressedRef = useRef(false);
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
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(readInteracted);

  const markInteracted = useCallback(() => {
    setHasInteracted((prev) => {
      if (prev) return prev;
      try {
        window.sessionStorage.setItem(INTERACTED_KEY, '1');
      } catch {
        // Ignore storage errors in restricted contexts
      }
      return true;
    });
  }, []);

  // Respect live changes to prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        setMount3D(false);
        setCanvasReady(false);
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

  useEffect(() => {
    return () => {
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
    setIsHovered(true);
    markInteracted();
  };

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse' || !linkRef.current) return;
    const rect = linkRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerRef.current.x = Math.max(-1, Math.min(1, nx));
    pointerRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    hoveredRef.current = false;
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
    setIsHovered(false);
    pressedRef.current = false;
    setIsPressed(false);
  };

  const handlePointerDown = () => {
    pressedRef.current = true;
    setIsPressed(true);
    markInteracted();
  };

  const handlePointerUp = () => {
    pressedRef.current = false;
  };

  const handleFocus = () => {
    setIsFocused(true);
    markInteracted();
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  const handleClick = (e) => {
    markInteracted();
    // Allow default browser behavior for modifier clicks (open in new tab/window)
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (reducedMotion) {
      return;
    }
    e.preventDefault();
    pressedRef.current = true;
    setIsPressed(true);
    if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    navTimerRef.current = window.setTimeout(() => {
      window.location.assign(to);
    }, 115);
  };

  const show3D = mount3D && !reducedMotion && !canvasFailed;
  const isActive = show3D && isVisible && isTabVisible;
  const isHighlighted = (isHovered || isFocused) && !reducedMotion;

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      <a
        ref={linkRef}
        href={to}
        aria-label="Abrir el creador de lista"
        onClick={handleClick}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="group relative inline-flex items-center justify-center w-[184px] h-[184px] sm:w-[240px] sm:h-[240px] rounded-full select-none touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#E2512F] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0F2E30]"
        style={{
          transform: isPressed ? 'scale(0.95)' : 'scale(1)',
          transition: reducedMotion ? 'none' : 'transform 115ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        {/* Soft warm glow on hover / focus (no layout impact) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(244,239,230,0.42) 0%, rgba(226,81,47,0.26) 54%, rgba(226,81,47,0) 74%)',
            opacity: isHighlighted ? 1 : 0.28,
            transform: isHighlighted ? 'scale(1.06)' : 'scale(0.96)',
            transition: reducedMotion ? 'none' : 'opacity 240ms ease, transform 280ms ease',
          }}
        />

        {/* Medallion surface matching brand paper tone for crisp contrast */}
        <span
          aria-hidden="true"
          className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center"
          style={{
            backgroundColor: 'var(--paper)',
            boxShadow: isHighlighted
              ? '0 18px 42px rgba(0, 0, 0, 0.38), 0 0 0 4px rgba(244, 239, 230, 0.92), 0 0 36px rgba(226, 81, 47, 0.28)'
              : '0 12px 30px rgba(0, 0, 0, 0.3), 0 0 0 3px rgba(244, 239, 230, 0.55)',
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
                    hoveredRef={hoveredRef}
                    pressedRef={pressedRef}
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

      {hint && (
        <span
          aria-hidden="true"
          data-testid="logo-tap-hint"
          className="mt-4 font-body text-sm font-medium tracking-wide select-none pointer-events-none"
          style={{
            color: 'var(--sage)',
            opacity: hasInteracted ? 0 : 0.9,
            transition: reducedMotion ? 'none' : 'opacity 300ms ease',
          }}
        >
          {hint}
        </span>
      )}
    </div>
  );
}
