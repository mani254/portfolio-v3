import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.NODEMAILER_EMAIL,
    pass: process.env.NODEMAILER_PASSWORD,
  },
});

interface SendMailParams {
  to: string;
  subject: string;
  html: string;
}

interface ContactFormPayload {
  name?: string;
  phoneNo?: string;
  email?: string;
  message?: string;
  country?: string;
  topic?: string;
  company?: string;
  service?: string;
  description?: string;
}

const sendMail = async ({ to, subject, html }: SendMailParams) => {
  try {
    const mailOptions = {
      from: '"Manikanta" <manikantadev254@gmail.com>',
      to: to,
      subject: subject,
      html: html,
    };

    const result = await transporter.sendMail(mailOptions);
    console.info('Email sent successfully:', result.response);
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

const escapeHtml = (value?: string): string => {
  if (!value) return 'Not provided';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const generateContactFormHtml = ({
  name,
  phoneNo,
  email,
  message,
  country,
  topic,
  company,
  service,
  description,
}: ContactFormPayload) => {
  return `<div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 0 10px rgba(0, 0, 0, 0.1); font-family: Arial, sans-serif;">
    <div style="font-size: 24px; color: #333; text-align: center; margin-bottom: 20px;">
      New Portfolio Contact Submission
    </div>
    <div style="font-size: 16px; line-height: 1.6; color: #555;">
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(phoneNo)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Topic:</strong> ${escapeHtml(topic || service)}</p>
      <p><strong>Company / Team:</strong> ${escapeHtml(company)}</p>
      <p><strong>Country:</strong> ${escapeHtml(country)}</p>
      <p><strong>Message:</strong> ${escapeHtml(message || description)}</p>
    </div>
  </div>`;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ContactFormPayload;
    const {
      name,
      phoneNo,
      email,
      message,
      country,
      topic,
      company,
      service,
      description,
    } = body;

    if (!name?.trim() || !email?.trim() || !(message?.trim() || description?.trim())) {
      return NextResponse.json(
        { error: 'Name, email, and message are required.' },
        { status: 400 },
      );
    }

    if (!process.env.NODEMAILER_EMAIL || !process.env.NODEMAILER_PASSWORD) {
      return NextResponse.json(
        { error: 'Contact mail service is not configured.' },
        { status: 503 },
      );
    }

    const template = generateContactFormHtml({
      name,
      phoneNo,
      email,
      message,
      country,
      topic,
      company,
      service,
      description,
    });

    await sendMail({
      subject: 'Manidev Contact Form',
      html: template,
      to: 'msmanikanta25@gmail.com',
    });

    return NextResponse.json({ message: 'Form Submitted Successfully' }, { status: 200 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Error while sending contact form mail:', message);
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
