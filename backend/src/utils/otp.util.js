export function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getOtpHtml(otp) {
  return `
    <h2>Your OTP Code</h2>
    <p>Your OTP is: <strong>${otp}</strong></p>
    <p>This OTP expires in 10 minutes.</p>
  `;
}
