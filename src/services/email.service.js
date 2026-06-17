import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        type: 'OAuth2',
        user: process.env.EMAIL_USER,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
    },
});

const sendEmail = async (to, subject, html) => {
    try {
        await transporter.sendMail({
            from: `"Apna Bank Alerts" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html,
        });
    } catch (error) {
        console.error('Email delivery failed:', error.message);
    }
};

export const sendRegistrationEmail = async (userEmail, name) => {
    const subject = 'Welcome to Apna Bank! 🎉';
    const html = `
        <h3>Hello ${name},</h3>
        <p>Your banking account has been created successfully.</p>
        <p>You can now log in to your dashboard and manage your ledger transactions securely.</p>
    `;  
    sendEmail(userEmail, subject, html);
};

export const sendTransactionEmail = async (userEmail, name, amount, toAccount) => {
    const subject = 'Transaction Alert: Account Debited 💸';
    const html = `
        <h3>Dear ${name},</h3>
        <p>Your account has been debited with an amount of <strong>INR ${amount}</strong>.</p>
        <p><strong>Beneficiary Account ID:</strong> ${toAccount}</p>
        <p>Status: COMPLETED</p>
    `;
    
    sendEmail(userEmail, subject, html);
};

export const sendTransactionFailureEmail = async (userEmail, name, amount, toAccount) => {
    const subject = 'Alert: Transaction Failed / Declined ⚠️';
    const html = `
        <h3>Dear ${name},</h3>
        <p>Your recent attempt to transfer <strong>INR ${amount}</strong> to Account ID <strong>${toAccount}</strong> has failed.</p>
        <p>Don't worry, no money was deducted from your account. Please check your balance and try again.</p>
    `;
    
    sendEmail(userEmail, subject, html);
};