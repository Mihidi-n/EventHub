module.exports = {
  notFound: (req, _res, next) => { const e = new Error(`Route not found: ${req.method} ${req.originalUrl}`); e.status = 404; next(e); },
  // Error shape agreed with the frontend: { message: string, errors?: object }
  errorHandler: (err, _req, res, _next) => {
    let status = err.status || 500; let message = err.message || 'Server error';
    if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
    if (err.name === 'CastError') { status = 404; message = 'Resource not found'; }
    if (err.code === 11000) { status = 409; message = `${Object.keys(err.keyValue || {})[0] || 'Value'} already exists`; }
    if (status === 500) console.error(err);
    res.status(status).json({ message: status === 500 && process.env.NODE_ENV === 'production' ? 'Server error' : message });
  },
};
