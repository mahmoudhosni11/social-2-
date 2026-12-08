import nodemailer from 'nodemailer';
import { env } from '../Config/env.config';

export const sendEmail = async ({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> => {
  try {
    const transporter = nodemailer.createTransport({
      host: env.emailHost,
      port: env.emailPort,
      secure: false,
      auth: {
        user: env.emailUser,
        pass: env.emailPass,
      },
    });

    await transporter.sendMail({
      from: `"Social App" <${env.emailUser || 'no-reply@socialapp.local'}>`,
      to,
      subject,
      html,
    });

    return true;
  } catch (error: any) {
    console.error(`Email error (${to}):`, error.message);
    return false;
  }
};

export const sendVerificationEmail = async (email: string, otp: string): Promise<boolean> => {
  return await sendEmail({
    to: email,
    subject: 'Confirm your email',
    html: `<p>Your verification code is: <b>${otp}</b></p><p>Valid for 10 minutes.</p>`,
  });
};

export const sendPasswordResetEmail = async (email: string, otp: string): Promise<boolean> => {
  return await sendEmail({
    to: email,
    subject: 'Reset your password',
    html: `<p>Your password reset OTP is: <b>${otp}</b></p><p>Valid for 10 minutes.</p>`,
  });
};

export const sendTagEmail = async (email: string, authorName: string, postId: string): Promise<boolean> => {
  return await sendEmail({
    to: email,
    subject: 'You were tagged in a post',
    html: `<p><b>${authorName}</b> mentioned you in a post (ID: ${postId}).</p>`,
  });
};
