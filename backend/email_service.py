import html
import os
import smtplib
from email.message import EmailMessage
from pathlib import Path
from typing import Optional, Dict

try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    load_dotenv(Path(__file__).resolve().parent / ".env")
except ImportError:
    pass


def send_otp_email(recipient_email: str, otp_code: str, full_name: Optional[str] = None) -> Dict:
    """
    Send a 6-digit registration OTP via SMTP (e.g., Gmail App Password).
    If SMTP credentials are not configured in environment variables, falls back cleanly
    to local console logging so offline demos and tests continue seamlessly.
    """
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user).strip()

    greeting_name = full_name.strip() if full_name else "Valued Guest"
    safe_greeting_name = html.escape(greeting_name)

    if not smtp_user or not smtp_pass:
        if os.getenv("SOVEREIGN_ENV", "development").lower() == "production":
            raise RuntimeError("SMTP settings are required for production OTP delivery")
        print(f"\n[SOVEREIGN AERO DEV OTP] To: {recipient_email} | Verification Code: {otp_code}\n")
        return {
            "sent": False,
            "delivery_mode": "dev_fallback",
            "dev_otp": otp_code,
            "message": "SMTP not configured. Verification code generated in local dev mode."
        }

    msg = EmailMessage()
    msg["Subject"] = f"{otp_code} — Your Sovereign Aero Verification Code"
    msg["From"] = f"Sovereign Aero Brokerage <{smtp_from}>"
    msg["To"] = recipient_email

    plain_body = (
        f"Hello {greeting_name},\n\n"
        f"Your Sovereign Aero registration verification code is: {otp_code}\n\n"
        f"This code expires in 10 minutes. If you did not request this, please ignore this email.\n\n"
        f"— Sovereign Aero Digital Brokerage"
    )
    html_body = f"""
    <div style="font-family: Arial, sans-serif; background-color: #0A1128; color: #F1F5F9; padding: 32px; border-radius: 12px; max-width: 520px; margin: auto; border: 1px solid #D4AF37;">
      <div style="text-align: center; border-bottom: 1px solid #1C2C5E; padding-bottom: 16px; margin-bottom: 24px;">
        <h2 style="color: #D4AF37; letter-spacing: 3px; margin: 0;">SOVEREIGN AERO</h2>
        <p style="font-size: 11px; color: #94A3B8; letter-spacing: 2px; margin: 4px 0 0;">DIGITAL PRIVATE JET BROKERAGE</p>
      </div>
      <p style="font-size: 14px; color: #E2E8F0;">Hello <strong>{safe_greeting_name}</strong>,</p>
      <p style="font-size: 13px; color: #CBD5E1; line-height: 1.6;">
        Use the one-time verification code below to verify your email address and activate your Sovereign Aero account:
      </p>
      <div style="background: #131F46; border: 1px solid #D4AF37; border-radius: 10px; padding: 18px; text-align: center; margin: 22px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #F5E4A8;">{otp_code}</span>
      </div>
      <p style="font-size: 12px; color: #94A3B8;">
        This code expires in <strong>10 minutes</strong>. Do not share this code with anyone.
      </p>
    </div>
    """

    msg.set_content(plain_body)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)

    return {
        "sent": True,
        "delivery_mode": "smtp",
        "message": f"Verification code sent to {recipient_email}."
    }
