import { escapeHtml, sendMail } from "./mailer.js";

export const sendResetPasswordMail = (receiverMail, userName, token, resetPasswordUrl) =>
  sendMail({
    to: receiverMail,
    subject: "OTP for password reset!",
    html: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset</title>
    <style>
    body {
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        margin: 0;
        padding: 0;
        background-color: #f7f7f7;
    }

    .container {
        max-width: 560px;
        margin: 40px auto;
        padding: 20px;
        background-color: #ffffff;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        border-radius: 8px;
    }

    img {
        max-width: 120px;
        height: auto;
        margin-bottom: 20px;
    }

    h1 {
        color: #333333;
        margin-top: 0;
        font-size: 24px;
    }

    p {
        color: #555555;
        line-height: 1.6;
        margin-top: 10px;
    }

    .btn {
        display: block;
        width: 100%;
        padding: 15px 20px;
        background-color: #3498db;
        color: white;
        font-weight: 700;
        text-decoration: none;
        border-radius: 5px;
        text-align: center;
        margin-top: 25px;
    }

    .otp {
        font-weight: 700;
        color: #e74c3c;
        font-size: 20px;
        margin-top: 20px;
    }

    .footer {
        text-align: center;
        margin-top: 30px;
        padding-top: 20px;
        border-top: 1px solid #eaeaea;
    }

    .footer p {
        color: #999999;
        font-size: 12px;
    }
</style>
</head>
<body>
<div class="container">
    <h1>Password Reset</h1>
    <p>Dear ${escapeHtml(userName)},</p>
    <p>We received a request to reset your password for your account on Socialgram. Click the button below to reset your password:</p>
    <a href="${escapeHtml(resetPasswordUrl)}" class="btn">Reset Password</a>
    <h1 class="otp">OTP: ${token}</h1>
    <p>This OTP is only valid for 5 minutes.</p>
    <div class="footer">
        <p>If you did not request a password reset, please ignore this email. Your password will not be changed.</p>
        <p>Thank you,<br>Parmod Kumar • Socialgram</p>
    </div>
</div>
</body>
</html>
`,
  });
