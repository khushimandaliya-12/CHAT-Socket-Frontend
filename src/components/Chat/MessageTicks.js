// Mara mokalela message nu status:
//   ✓        grey = server par save thayo (samne valo offline)
//   ✓✓       grey = samne vala na browser sudhi pahonchyo
//   ✓✓       blue = samne vala e joyo
function MessageTicks({ message }) {
  const { delivered_at, seen_at } = message;
  const status = seen_at ? 'seen' : delivered_at ? 'delivered' : 'sent';
  const title = { sent: 'Mokalyo', delivered: 'Pahonchyo', seen: 'Joyo' }[status];

  return (
    <span className={`ticks ${status}`} title={title} aria-label={title}>
      <svg viewBox="0 0 18 11" width="16" height="11" aria-hidden="true">
        {status === 'sent' ? (
          <path d="M5 5.5l3 3 6-7" />
        ) : (
          <>
            <path d="M1 5.5l3 3 6-7" />
            <path d="M7.5 8.5l6-7" />
            <path d="M7 6.8l1.7 1.7" />
          </>
        )}
      </svg>
    </span>
  );
}

export default MessageTicks;
