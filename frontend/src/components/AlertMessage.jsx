function AlertMessage({ type = 'danger', message, onClose }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${type} d-flex justify-content-between align-items-start gap-2`} role="alert">
      <div>{message}</div>
      {onClose && <button type="button" className="btn-close" aria-label="Close" onClick={onClose}></button>}
    </div>
  );
}

export default AlertMessage;
