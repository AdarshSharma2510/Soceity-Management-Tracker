"""Email service. Uses Resend if RESEND_API_KEY is set; otherwise logs the email."""
import logging
from typing import List, Optional

from .config import settings

logger = logging.getLogger("email")


def _send_resend(to: List[str], subject: str, html: str) -> bool:
    try:
        import resend  # type: ignore

        resend.api_key = settings.RESEND_API_KEY
        params = {
            "from": settings.EMAIL_FROM,
            "to": to,
            "subject": subject,
            "html": html,
        }
        resend.Emails.send(params)
        return True
    except Exception as e:
        logger.exception("Resend send failed: %s", e)
        return False


def send_email(to: str | List[str], subject: str, html: str) -> None:
    """Send an email or log it if email isn't configured.

    Failures are logged but never raised; the app keeps working in dev.
    """
    recipients = [to] if isinstance(to, str) else list(to)

    if not settings.RESEND_API_KEY:
        logger.info(
            "[EMAIL-DEV] subject=%r to=%s\n--- body ---\n%s\n--------------",
            subject,
            recipients,
            html,
        )
        return

    ok = _send_resend(recipients, subject, html)
    if not ok:
        logger.warning("Email send failed; logged instead.\n%s", html)


def send_complaint_status_email(resident_email: str, complaint_id: int, new_status: str) -> None:
    subject = f"Your complaint #{complaint_id} is now {new_status}"
    html = (
        f"<p>Hello,</p>"
        f"<p>The status of your complaint <strong>#{complaint_id}</strong> has been updated to "
        f"<strong>{new_status}</strong>.</p>"
        f"<p>You can view the details here: "
        f"<a href='{settings.FRONTEND_URL}/complaints/{complaint_id}'>{settings.FRONTEND_URL}/complaints/{complaint_id}</a></p>"
        f"<p>— Society Maintenance Tracker</p>"
    )
    send_email(resident_email, subject, html)


def send_important_notice_email(resident_email: str, title: str) -> None:
    subject = f"[Important] {title}"
    html = (
        f"<p>Hello,</p>"
        f"<p>An important notice has been posted by the society admin:</p>"
        f"<h3>{title}</h3>"
        f"<p>Please log in to read the full notice.</p>"
        f"<p><a href='{settings.FRONTEND_URL}/notices'>{settings.FRONTEND_URL}/notices</a></p>"
        f"<p>— Society Maintenance Tracker</p>"
    )
    send_email(resident_email, subject, html)
