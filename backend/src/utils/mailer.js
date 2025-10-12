import nodemailer from 'nodemailer';

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;

let transporter = null;

async function createTransporter() {
  if (transporter) return transporter;
  
  if (!EMAIL_USER || !EMAIL_PASS) {
    console.log('=== EMAIL CONFIGURATION MISSING ===');
    console.log('EMAIL_USER and EMAIL_PASS are required in backend/.env');
    console.log('Using console logging for development...');
    return null;
  }

  transporter = nodemailer.createTransport({
    service: 'gmail', // Assuming Gmail, change if using different provider
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS
    }
  });

  return transporter;
}

export async function sendResetEmail(to, resetLink) {
  const subject = 'Reset your password - AffordableMeals';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #16a34a;">Reset Your Password</h2>
      <p>We received a request to reset your password for your AffordableMeals account.</p>
      <p>Click the button below to reset your password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetLink}" 
           style="background-color: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p>Or copy and paste this link in your browser:</p>
      <p style="word-break: break-all; color: #666;">${resetLink}</p>
      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        If you didn't request this password reset, you can safely ignore this email.
        This link will expire in 1 hour.
      </p>
    </div>
  `;

  const transporter = await createTransporter();
  
  if (!transporter) {
    // Development mode - log the reset link
    console.log('=== DEVELOPMENT MODE: Reset link (no email config) ===');
    console.log('Reset link:', resetLink);
    console.log('Email would be sent to:', to);
    console.log('=== Copy the link above to test password reset ===');
    return { logged: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"AffordableMeals" <${EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: html
    });
    
    console.log('Email sent successfully to:', to);
    console.log('Message ID:', info.messageId);
    return info;
  } catch (err) {
    console.error('Failed to send email via Nodemailer:', err);
    throw err;
  }
}

export default { sendResetEmail };
