import { escapeHtml, sendMail } from "./mailer.js";

export const sendWelcomeMail = (receiverMail, userName) =>
  sendMail({
    to: receiverMail,
    subject: "Welcome to Socialgram :)",
    html: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Socialgram</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 0;
            background-color: #fafafa;
        }

        .container {
            max-width: 600px;
            margin: auto;
            padding: 20px;
            background-color: #ffffff;
        }
    
        img {
            max-width: 100%;
            height: auto;
        }

        h1 {
            color: #333333;
            margin-top: 0;
        }

        p {
            color: #666666;
            margin-top: 10px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div>
            <h1>Welcome to Socialgram!</h1>
            <p>Dear ${escapeHtml(userName)},</p>
            <p>Thank you for signing up for Socialgram! We're excited to have you as a part of our community.</p>
            <p>With Socialgram, you can share your photos and videos, connect with friends, and explore new content.</p>
            <p>If you have any questions or need assistance, feel free to reach out.</p>
            <p>Happy sharing!</p>
            <p>Best regards,<br>Parmod Kumar • Socialgram</p>
        </div>
    </div>
</body>
</html>
`,
  });
