const BAD_REQUEST_ERRORS = ["ValidationError", "CastError", "BSONError", "MulterError"];

export const errorHandlerMiddleware = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let statusCode = err.statusCode || err.status;
  if (!statusCode && BAD_REQUEST_ERRORS.includes(err.name)) statusCode = 400;
  if (!statusCode && err.code === 11000) statusCode = 409;

  // Unexpected errors are logged, never sent to the client
  if (!statusCode) {
    console.error(err);
    return res.status(500).json({ success: false, error: "Internal server error!" });
  }

  res.status(statusCode).json({ success: false, error: err.message });
};
