// Message nu lakhan: link clickable bane ane @naam (group member) highlight thay.
// React text ne pote escape kare che, etle HTML injection no dar nathi.
//   names = group members na naam (mention oolkhva), meName = maru naam (mane bolavya to vadhu ghattu)
const URL_RE = /(https?:\/\/[^\s<>"']+)/gi;

function highlightMentions(text, names, meName, keyBase) {
  if (!names?.length || !text.includes('@')) return [text];
  const escaped = [...names].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(@(?:${escaped.join('|')}))(?![\\p{L}\\p{N}_])`, 'giu');
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <span
        key={`${keyBase}-m${i}`}
        className={'mention' + (part.slice(1).toLowerCase() === meName?.toLowerCase() ? ' me' : '')}
      >
        {part}
      </span>
    ) : (
      part
    ),
  );
}

// search = shodhelo shabd (pila rang ma)
function highlightSearch(nodes, search, keyBase) {
  if (!search) return nodes;
  const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${safe})`, 'gi');
  return nodes.flatMap((node, n) =>
    typeof node !== 'string'
      ? [node]
      : node.split(re).map((part, i) => (i % 2 === 1 ? <mark key={`${keyBase}-s${n}-${i}`}>{part}</mark> : part)),
  );
}

function RichText({ text, names, meName, search }) {
  const parts = text.split(URL_RE);
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      const clean = part.replace(/[).,!?]+$/, '');
      const tail = part.slice(clean.length);
      return (
        <span key={i}>
          <a href={clean} target="_blank" rel="noopener noreferrer" className="msg-link">
            {highlightSearch([clean], search, `l${i}`)}
          </a>
          {tail}
        </span>
      );
    }
    return <span key={i}>{highlightSearch(highlightMentions(part, names, meName, i), search, i)}</span>;
  });
}

export default RichText;
