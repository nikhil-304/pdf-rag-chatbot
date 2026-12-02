import React from "react";

/**
 * Hero "Chat" word styled as a constant, slightly tilted PDF-red chat bubble.
 * Uses an invisible "Chat" sizer in a grid cell so "with your" never shifts.
 */
export default function MorphingChatWord() {
  return (
    <span className="relative inline-grid place-items-center align-baseline">
      {/* Invisible sizer keeps "with your" rock-solid */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 select-none">
        Chat
      </span>

      <span className="relative col-start-1 row-start-1 inline-flex -translate-y-[2px] -rotate-[2.5deg] scale-[0.94] items-center justify-center">
        {/* Logo PDF-red pill backdrop */}
        <span
          aria-hidden="true"
          className="bubble-pdf pointer-events-none absolute -inset-x-[0.22em] -inset-y-[0.04em] rounded-[0.34em] rounded-br-[0.14em] shadow-[0_18px_36px_-14px_rgba(211,35,29,0.72)]"
        >
          {/* Classic bottom-right chat tail */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="absolute bottom-0 -right-[0.17em] h-[0.34em] w-[0.34em]"
          >
            <defs>
              <linearGradient id="chat-tail-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e23c33" />
                <stop offset="100%" stopColor="#d3231d" />
              </linearGradient>
            </defs>
            <path
              d="M12 0 C12 10 15.5 18.5 23.2 22.3 C24 22.7 23.8 23.7 22.8 23.8 C17.2 24.1 13.5 22.5 11.2 21 C8.8 22.9 5.5 24 0 24 L0 12 C0 5.4 5.4 0 12 0 Z"
              fill="url(#chat-tail-grad)"
            />
          </svg>
        </span>

        <span className="relative z-10 inline-block text-white">Chat</span>
      </span>
    </span>
  );
}
