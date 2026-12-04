export default function ToastFeed({ toasts }) {
  if (!toasts?.length) return null;

  return (
    <ul className="toast" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => (
        <li key={t.id} className="toast__item">
          <div>{t.title}</div>
          {t.sub && <div className="toast__sub">{t.sub}</div>}
        </li>
      ))}
    </ul>
  );
}
