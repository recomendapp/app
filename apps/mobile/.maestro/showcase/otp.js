// The sign-in code just sent to EMAIL, read from the showcase database by the capture script.
const response = http.get(`${OTP_URL}?email=${encodeURIComponent(EMAIL)}`);
if (response.status !== 200) throw new Error(`No sign-in code for ${EMAIL}: ${response.body}`);
output.otp = response.body.trim();
