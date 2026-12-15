import React, { useEffect } from 'react';
import { X } from '@phosphor-icons/react';

export default function CalendlyModal({
  isOpen,
  onClose,
  title = 'Schedule Your Free 15-Minute Consultation. Weekdays 6:00–8:00 a.m. or after 5:00 p.m., or weekends (Puerto Rico time).',
  subtitle = "Weekdays 6:00–8:00 a.m. or after 5:00 p.m., or weekends (Puerto Rico time). Let's discuss how we can help with medication oversight for your loved ones",
}) {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      // Save current scroll position
      const scrollY = window.scrollY;
      
      // Lock scroll
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      
      // Cleanup function to unlock scroll
      return () => {
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        
        // Restore scroll position
        window.scrollTo(0, scrollY);
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // NEW CALENDLY URL
  const CALENDLY_URL = "https://calendly.com/mifarmaceuticoenpr";

  return (
    <div 
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full h-[600px] relative shadow-2xl animate-in fade-in zoom-in duration-200">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 z-10 min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors bg-white dark:bg-slate-900 shadow-lg"
          aria-label="Close modal"
        >
          <X size={24} weight="regular" className="text-slate-500" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            {subtitle}
          </p>
        </div>

        {/* Calendly iframe */}
        <div className="w-full h-[calc(100%-100px)]">
          <iframe
            src={CALENDLY_URL}
            width="100%"
            height="100%"
            frameBorder="0"
            title="Schedule a free 15-minute consultation. Weekdays 6:00–8:00 a.m. or after 5:00 p.m., or weekends (Puerto Rico time)."
            className="rounded-b-3xl"
          />
        </div>
      </div>
    </div>
  );
}
