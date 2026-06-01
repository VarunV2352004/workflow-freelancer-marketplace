import nodemailer from 'nodemailer';

// Email templates
const templates = {
    welcome: (data: { name: string }) => ({
        subject: 'Welcome to Freelancer Marketplace! 🚀',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h1 style="color: #4F46E5;">Welcome to Freelancer Marketplace</h1>
                </div>
                <div style="color: #333; line-height: 1.6;">
                    <p>Hi <strong>${data.name}</strong>,</p>
                    <p>We're thrilled to have you on board! You've just taken the first step towards connecting with top talent and exciting projects.</p>
                    <p>Here's what you can do next:</p>
                    <ul>
                        <li>Complete your profile to stand out</li>
                        <li>Browse projects or post your own</li>
                        <li>Connect with other professionals</li>
                    </ul>
                    <p>If you have any questions, feel free to reply to this email.</p>
                    <p>Best regards,<br>The Freelancer Marketplace Team</p>
                </div>
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center; color: #888; font-size: 12px;">
                    <p>&copy; ${new Date().getFullYear()} Freelancer Marketplace. All rights reserved.</p>
                </div>
            </div>
        `
    }),
    newProposal: (data: { clientName: string; freelancerName: string; projectTitle: string; link: string }) => ({
        subject: `New Proposal for "${data.projectTitle}" 📄`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h2 style="color: #4F46E5;">New Proposal Received!</h2>
                </div>
                <div style="color: #333; line-height: 1.6;">
                    <p>Hi <strong>${data.clientName}</strong>,</p>
                    <p>Great news! <strong>${data.freelancerName}</strong> has just submitted a proposal for your project <strong>"${data.projectTitle}"</strong>.</p>
                    <p>Review their bid and cover letter to see if they're a good fit for your project.</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${data.link}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Proposal</a>
                    </div>
                    <p>Best regards,<br>The Freelancer Marketplace Team</p>
                </div>
            </div>
        `
    }),
    milestoneFunded: (data: { freelancerName: string; clientName: string; projectTitle: string; amount: number; milestoneTitle: string; link: string }) => ({
        subject: `Milestone Funded: ${data.milestoneTitle} 💰`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h2 style="color: #10B981;">Milestone Funded!</h2>
                </div>
                <div style="color: #333; line-height: 1.6;">
                    <p>Hi <strong>${data.freelancerName}</strong>,</p>
                    <p>Good news! <strong>${data.clientName}</strong> has funded the milestone <strong>"${data.milestoneTitle}"</strong> for the project <strong>"${data.projectTitle}"</strong>.</p>
                    <p><strong>Amount Funded: $${data.amount}</strong></p>
                    <p>You can now start working on this milestone with confidence.</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${data.link}" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Milestone</a>
                    </div>
                    <p>Best regards,<br>The Freelancer Marketplace Team</p>
                </div>
            </div>
        `
    }),
    milestoneReleased: (data: { freelancerName: string; clientName: string; projectTitle: string; amount: number; milestoneTitle: string; link: string }) => ({
        subject: `Payment Released: ${data.milestoneTitle} 💸`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h2 style="color: #10B981;">Payment Released!</h2>
                </div>
                <div style="color: #333; line-height: 1.6;">
                    <p>Hi <strong>${data.freelancerName}</strong>,</p>
                    <p>Great job! <strong>${data.clientName}</strong> has approved the milestone <strong>"${data.milestoneTitle}"</strong> for the project <strong>"${data.projectTitle}"</strong>.</p>
                    <p><strong>Amount Released: $${data.amount}</strong></p>
                    <p>The funds have been transferred to your account.</p>
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${data.link}" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">View Transaction</a>
                    </div>
                    <p>Best regards,<br>The Freelancer Marketplace Team</p>
                </div>
            </div>
        `
    }),
};

// Create transporter
const createTransporter = async () => {
    // For production, use environment variables
    if (process.env.NODE_ENV === 'production') {
        return nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    }

    // For development, use Ethereal
    const testAccount = await nodemailer.createTestAccount();
    return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
            user: testAccount.user,
            pass: testAccount.pass,
        },
    });
};

export const sendEmail = async (to: string, type: keyof typeof templates, data: any) => {
    try {
        const transporter = await createTransporter();
        const { subject, html } = templates[type](data);

        const info = await transporter.sendMail({
            from: '"Freelancer Marketplace" <noreply@freelancermarketplace.com>',
            to,
            subject,
            html,
        });

        console.log(`📧 Email sent: ${info.messageId}`);

        // Preview only available when using Ethereal
        if (process.env.NODE_ENV !== 'production') {
            console.log(`🔗 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
        }

        return info;
    } catch (error) {
        console.error('❌ Error sending email:', error);
        // Don't throw error to prevent blocking the main flow
        return null;
    }
};
