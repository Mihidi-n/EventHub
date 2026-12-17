export const rules = {
  required: (v) => (String(v ?? '').trim() ? '' : 'This field is required'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '') ? '' : 'Enter a valid email address'),
  phone: (v) => (/^[+0-9 ()-]{9,16}$/.test(v || '') ? '' : 'Enter a valid phone number'),
  password: (v) => ((v || '').length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v) ? '' : 'At least 8 characters with a letter and a number'),
};
// validate(values, { field: [rule, rule] }) -> { field: 'message' }
export const validate = (values, schema) => {
  const errors = {};
  Object.entries(schema).forEach(([k, rs]) => { for (const r of rs) { const m = r(values[k], values); if (m) { errors[k] = m; break; } } });
  return errors;
};
export const hasErrors = (e) => Object.keys(e).length > 0;
