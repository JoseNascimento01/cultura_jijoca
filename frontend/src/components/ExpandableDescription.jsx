import React, { useEffect, useMemo, useState } from 'react';

function stripHtmlToPlainText(html = '') {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6])>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateByWords(text, maxWords) {
  const normalized = String(text || '').replace(/\s+/g, ' ').trim();
  if (!normalized) return { truncated: '', isTruncated: false };
  const words = normalized.split(' ');
  if (words.length <= maxWords) {
    return { truncated: normalized, isTruncated: false };
  }
  const sliced = words.slice(0, maxWords).join(' ').replace(/[.,;:!?-]+$/, '');
  return { truncated: `${sliced}...`, isTruncated: true };
}

export function ExpandableDescription({
  shortDescription = '',
  longDescription = '',
  text = '',
  mobileMaxWords = 48,
  desktopMaxWords = 80,
  className = '',
  compact = false,
}) {
  const [expanded, setExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const handleChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  const maxWords = isMobile ? mobileMaxWords : desktopMaxWords;

  const { combinedPlain, hasSeparateLong } = useMemo(() => {
    if (text) {
      return {
        combinedPlain: stripHtmlToPlainText(text),
        hasSeparateLong: false,
      };
    }
    const cleanShort = stripHtmlToPlainText(shortDescription);
    const cleanLong = stripHtmlToPlainText(longDescription);
    const separate = Boolean(cleanLong && cleanLong !== cleanShort);
    const joined = separate
      ? [cleanShort, cleanLong].filter(Boolean).join(' ')
      : cleanShort || cleanLong;
    return { combinedPlain: joined, hasSeparateLong: separate };
  }, [text, shortDescription, longDescription]);

  const { truncated, isTruncated } = useMemo(
    () => truncateByWords(combinedPlain, maxWords),
    [combinedPlain, maxWords]
  );

  if (!combinedPlain) return null;

  return (
    <div
      className={`mc-expandable-desc ${
        compact ? 'mc-expandable-desc--compact' : ''
      } ${className}`.trim()}
    >
      {expanded || !isTruncated ? (
        text ? (
          <p className="mc-expandable-desc__text">{combinedPlain}</p>
        ) : (
          <>
            {shortDescription && (
              <p className="mc-expandable-desc__short">{shortDescription}</p>
            )}
            {hasSeparateLong && (
              <div
                className="description mc-expandable-desc__long"
                dangerouslySetInnerHTML={{ __html: longDescription }}
              />
            )}
          </>
        )
      ) : (
        <p className="mc-expandable-desc__text">{truncated}</p>
      )}

      {isTruncated && (
        <button
          type="button"
          className="mc-expandable-desc__btn"
          aria-expanded={expanded}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
        >
          {expanded ? 'Ler menos' : 'Ler mais'}
        </button>
      )}
    </div>
  );
}
