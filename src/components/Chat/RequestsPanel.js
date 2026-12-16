import PersonRow from './PersonRow';

// Baki chat request: mane aaveli ane me mokleli
function RequestsPanel({ contacts, onConnected, onClose }) {
  const { received, sent } = contacts.requests;
  const section = (title, people, relation) =>
    people.length > 0 && (
      <>
        <h4 className="search-title">{title}</h4>
        {people.map((p) => (
          <PersonRow key={p.id} person={p} relation={relation} contacts={contacts} onConnected={onConnected} />
        ))}
      </>
    );

  return (
    <div className="side-overlay">
      <div className="media-head">
        <button type="button" onClick={onClose} title="Close">
          ✕
        </button>
        <b>Chat requests</b>
      </div>
      <div className="media-body no-pad">
        {section('Received', received, 'received')}
        {section('Sent', sent, 'sent')}
        {!received.length && !sent.length && <p className="hint">No chat requests</p>}
      </div>
    </div>
  );
}

export default RequestsPanel;
