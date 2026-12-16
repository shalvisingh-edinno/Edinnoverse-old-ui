'use client';

/**
 * Embeds Nerd Editor inside Edinno (frame-ancestors allows *.edinnoverse.com).
 *
 * Sign-in often fails inside the iframe: browser treats nerdeditor cookies as
 * third-party, auth/refresh returns 401, and COOP: same-origin breaks some login flows.
 * Provide an explicit "open in new tab" path so students can authenticate first-party.
 */
export default function BoardEmbedPanel({
  src,
  title = 'External board editor',
  boardName = 'Edinno Robospark',
}) {
  if (!src) return null;

  return (
    <div className="board-embed-panel" data-tour="board-embed">
      <div className="board-embed-toolbar">
        <p className="board-embed-toolbar-copy">
          If Sign in does nothing or shows errors, open the editor in a new tab
          (login works more reliably there), then return here.
        </p>
        <a
          className="board-embed-toolbar-cta"
          href={src}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open {boardName} in new tab
        </a>
      </div>
      <iframe
        src={src}
        title={title || boardName}
        width="100%"
        height="850"
        style={{ width: '100%', height: '850px', border: 0, borderRadius: 12 }}
        frameBorder="0"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  );
}
