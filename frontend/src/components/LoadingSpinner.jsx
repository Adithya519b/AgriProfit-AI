function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="d-flex align-items-center gap-3 py-4">
      <div className="spinner-border text-success" role="status" aria-hidden="true"></div>
      <span className="text-muted">{message}</span>
    </div>
  );
}

export default LoadingSpinner;
