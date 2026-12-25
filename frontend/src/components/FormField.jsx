function FormField({ label, name, type = 'text', value, onChange, placeholder, error, required = false, autoComplete }) {
  return (
    <div className="mb-3">
      <label htmlFor={name} className="form-label fw-semibold">{label}{required && <span className="text-danger"> *</span>}</label>
      <input
        id={name}
        name={name}
        type={type}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}

export default FormField;
