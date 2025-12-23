import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
});

export class EmailService {
  async sendOTP(email: string, code: string): Promise<void> {
    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@home-management.com',
      to: email,
      subject: 'קוד אימות - מערכת ניהול ועד בית',
      html: `
        <div style="direction: rtl; font-family: Arial, sans-serif;">
          <h2>קוד אימות</h2>
          <p>קוד האימות שלך הוא: <strong>${code}</strong></p>
          <p>קוד זה תקף ל-10 דקות.</p>
        </div>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

  async sendReceipt(email: string, receiptNumber: number, pdfPath: string): Promise<void> {
    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@home-management.com',
      to: email,
      subject: `קבלה #${receiptNumber} - מערכת ניהול ועד בית`,
      html: `
        <div style="direction: rtl; font-family: Arial, sans-serif;">
          <h2>קבלה חדשה</h2>
          <p>קבלה מספר ${receiptNumber} הונפקה עבורך.</p>
          <p>ניתן לצפות בקבלה בקישור המצורף.</p>
        </div>
      `,
      attachments: [
        {
          path: pdfPath
        }
      ]
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Error sending receipt email:', error);
      throw error;
    }
  }

  async sendPaymentReminder(email: string, amount: number, dueDate: Date): Promise<void> {
    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@home-management.com',
      to: email,
      subject: 'תזכורת תשלום - מערכת ניהול ועד בית',
      html: `
        <div style="direction: rtl; font-family: Arial, sans-serif;">
          <h2>תזכורת תשלום</h2>
          <p>יש לך תשלום ממתין בסך ${amount} ש"ח.</p>
          <p>מועד התשלום: ${dueDate.toLocaleDateString('he-IL')}</p>
          <p>אנא בצע את התשלום בהקדם.</p>
        </div>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Error sending payment reminder:', error);
      throw error;
    }
  }

  async sendOwnerCredentials(email: string, name: string, password: string, resetToken: string): Promise<void> {
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@home-management.com',
      to: email,
      subject: 'פרטי התחברות - מערכת ניהול ועד בית',
      html: `
        <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #667eea;">ברוכים הבאים למערכת ניהול ועד בית</h2>
          <p>שלום ${name},</p>
          <p>חשבון משתמש נוצר עבורך במערכת ניהול ועד בית.</p>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">פרטי התחברות:</h3>
            <p><strong>אימייל:</strong> ${email}</p>
            <p><strong>סיסמה זמנית:</strong> ${password}</p>
          </div>
          
          <p style="color: #ff6b6b; font-weight: bold;">⚠️ חשוב: אנא שנה את הסיסמה לאחר התחברות ראשונה.</p>
          
          <div style="margin: 30px 0;">
            <a href="${resetLink}" 
               style="background-color: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              איפוס סיסמה
            </a>
          </div>
          
          <p>או העתק את הקישור הבא לדפדפן שלך:</p>
          <p style="word-break: break-all; color: #667eea;">${resetLink}</p>
          
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
          
          <p style="color: #666; font-size: 12px;">
            אם לא ביקשת יצירת חשבון זה, אנא התעלם מהאימייל הזה.
          </p>
        </div>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Error sending owner credentials email:', error);
      throw error;
    }
  }

  async sendPasswordReset(email: string, resetLink: string): Promise<void> {
    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@home-management.com',
      to: email,
      subject: 'איפוס סיסמה - מערכת ניהול ועד בית',
      html: `
        <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #667eea;">איפוס סיסמה</h2>
          <p>ביקשת לאפס את הסיסמה שלך.</p>
          
          <div style="margin: 30px 0;">
            <a href="${resetLink}" 
               style="background-color: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
              איפוס סיסמה
            </a>
          </div>
          
          <p>או העתק את הקישור הבא לדפדפן שלך:</p>
          <p style="word-break: break-all; color: #667eea;">${resetLink}</p>
          
          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            קישור זה תקף ל-24 שעות בלבד.
          </p>
          
          <p style="color: #666; font-size: 12px;">
            אם לא ביקשת איפוס סיסמה, אנא התעלם מהאימייל הזה.
          </p>
        </div>
      `
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Error sending password reset email:', error);
      throw error;
    }
  }
}

export const emailService = new EmailService();

