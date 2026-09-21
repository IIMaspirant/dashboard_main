export function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getOtpHtml(otp) {
    return `
        <html>
        head>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    background-color: #f4f4f4;
                    padding: 20px;
                }
                h1 {
                    color: #333;
                }
                p {
                    font-size: 16px;
                }
                strong {
                    font-size: 20px;
                    color: #000;
                }
            </style>
        </head>
            <body>
                <h1>Your OTP Code</h1>
                <p>Your OTP code is: <strong>${otp}</strong></p>
            </body>
        </html>
    `;
}