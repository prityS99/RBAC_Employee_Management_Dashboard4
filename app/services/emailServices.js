const transporter = require("../config/emailConfig");

const sendEmailService = {

    sendVerificationEmail: async (email, token) => {
        try {
            const verifyURL = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

            return await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "Verify Your Account",
                html: `
                  <div style="text-align:center; font-family:Arial;">
                    <h2>Welcome!</h2>
                    <p>Please verify your email:</p>
                    <a href="${verifyURL}" 
                       style="background:#28a745; color:white; padding:10px 20px; border-radius:5px; text-decoration:none;">
                       Verify Email
                    </a>
                  </div>
                `
            });
        } catch (err) {
            console.error("Verification Email Error:", err);
            throw new Error("Failed to send verification email");
        }
    },

    sendLoginEmail: async (email) => {
        try {
            const loginURL = `${process.env.FRONTEND_URL}/login`;

            return await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "Email Verified 🎉",
                html: `
                  <div style="text-align:center; font-family:Arial;">
                    <h2>Verification Successful!</h2>
                    <p>Your account is now active.</p>
                    <a href="${loginURL}" 
                       style="background:#007bff; color:white; padding:10px 20px; border-radius:5px; text-decoration:none;">
                       Login Now
                    </a>
                  </div>
                `
            });
        } catch (err) {
            console.error("Login Email Error:", err);
            throw new Error("Failed to send login email");
        }
    }
};

module.exports = sendEmailService;



// const transporter = require("../config/emailConfig");

// const sendEmailService = {
//     sendVerificationEmail: async (email, token) => {
//         const verifyURL = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
        
//         const mailOptions = {
//             from: process.env.EMAIL_USER,
//             to: email,
//             subject: "Verify Your Account",
//             html: `<h2>Welcome!</h2><p>Please verify your email by clicking below:</p>
//                    <a href="${verifyURL}">Verify Email</a>`
//         };
//         return await transporter.sendMail(mailOptions);
//     },

    
//     sendLoginEmail: async (email) => {
//         const loginURL = `${process.env.FRONTEND_URL}/login`;
        
//         const mailOptions = {
//             from: process.env.EMAIL_USER,
//             to: email,
//             subject: "Email Verified 🎉",
//             html: `<h2>Verification Successful!</h2>
//                    <p>Your account is now active.</p>
//                    <a href="${loginURL}" style="background:#007bff; color:white; padding:10px; text-decoration:none;">Login Now</a>`
//         };
//         return await transporter.sendMail(mailOptions);
//     }
// };

// module.exports = sendEmailService;