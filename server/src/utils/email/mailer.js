import nodemailer from "nodemailer";

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

// User-supplied values must be escaped before they go into an email template
export const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

// Failures are logged and swallowed so an email problem never breaks the request
export const sendMail = async ({ to, subject, html }) => {
  try {
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE,
      auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASSWORD },
    });
    await transporter.sendMail({ from: process.env.EMAIL, to, subject, html });
  } catch (error) {
    console.error(`Failed to send "${subject}" email:`, error.message);
  }
};
