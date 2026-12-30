import sqlite3
from pathlib import Path
from datetime import datetime, timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from django.utils.crypto import salted_hmac
from django.utils.dateparse import parse_time

from clinic.models import Appointment, Patient


class Command(BaseCommand):

    def add_arguments(self, parser):
        group = parser.add_mutually_exclusive_group()
        group.add_argument('--enable')
        group.add_argument('--disable')
        group.add_argument('--dry-run', action='store_true')

    def handle(self, *args, **options):

        folder = Path.home() / '.brainclinic-reminders'
        folder.mkdir(mode=0o700, exist_ok=True)

        db = sqlite3.connect(
            folder / 'reminders.sqlite3',
            timeout=30,
            isolation_level=None
        )

        db.execute('''
            CREATE TABLE IF NOT EXISTS consent (
                patient_id INTEGER PRIMARY KEY,
                email_key TEXT NOT NULL
            )
        ''')

        db.execute('''
            CREATE TABLE IF NOT EXISTS sent (
                appointment_id INTEGER,
                scheduled TEXT,
                PRIMARY KEY (appointment_id, scheduled)
            )
        ''')

        def email_key(email):
            return salted_hmac(
                'clinic-reminders', email.strip().lower()
            ).hexdigest()

        name = options['enable'] or options['disable']

        if name:

            patients = Patient.objects.filter(name__iexact=name)

            if patients.count() != 1:
                raise CommandError('Patient not found or duplicate name.')

            patient = patients.first()

            if options['disable']:
                db.execute(
                    'DELETE FROM consent WHERE patient_id=?',
                    (patient.id,)
                )
                self.stdout.write('Reminders disabled')
                return

            email = getattr(patient, 'email', '') or ''

            if not email.strip():
                raise CommandError('Patient email is missing.')

            db.execute(
                'INSERT OR REPLACE INTO consent VALUES (?, ?)',
                (patient.id, email_key(email))
            )

            self.stdout.write('Reminders enabled')
            return

        dry_run = options['dry_run']

        if not dry_run and settings.EMAIL_BACKEND != \
                'django.core.mail.backends.smtp.EmailBackend':
            raise CommandError('SMTP backend is not enabled.')

        now = timezone.localtime()
        deadline = now + timedelta(hours=1)

        appointments = Appointment.objects.filter(
            status='Scheduled',
            date__range=(now.date(), deadline.date())
        )

        for appointment in appointments:

            try:
                t = parse_time(str(appointment.time))
            except ValueError:
                continue

            if not t:
                continue

            scheduled = timezone.make_aware(
                datetime.combine(appointment.date, t)
            )

            if not now < scheduled <= deadline:
                continue

            patients = Patient.objects.filter(
                name__iexact=appointment.patient
            )

            if patients.count() != 1:
                continue

            patient = patients.first()
            email = getattr(patient, 'email', '') or ''

            if not email.strip():
                continue

            key = scheduled.isoformat()

            db.execute('BEGIN IMMEDIATE')

            try:

                consent = db.execute(
                    'SELECT 1 FROM consent WHERE patient_id=? AND email_key=?',
                    (patient.id, email_key(email))
                ).fetchone()

                already_sent = db.execute(
                    'SELECT 1 FROM sent WHERE appointment_id=? AND scheduled=?',
                    (appointment.id, key)
                ).fetchone()

                if not consent or already_sent:
                    continue

                if dry_run:
                    self.stdout.write(
                        f'Eligible appointment: {appointment.id}'
                    )
                    continue

                message = (
                    'Dear Parent / Guardian,\n\n'
                    'This is a reminder for your upcoming appointment.\n\n'
                    f'Date: {appointment.date}\n'
                    f'Time: {t.strftime("%I:%M %p")}\n\n'
                    'Regards,\nBrain Clinic'
                )

                result = send_mail(
                    'Brain Clinic - Appointment Reminder',
                    message,
                    settings.DEFAULT_FROM_EMAIL,
                    [email.strip()],
                    fail_silently=False
                )

                if result == 1:
                    db.execute(
                        'INSERT INTO sent VALUES (?, ?)',
                        (appointment.id, key)
                    )
                    db.commit()
                    self.stdout.write('Reminder sent successfully')

            except Exception as exc:
                self.stderr.write(type(exc).__name__)

            finally:
                if db.in_transaction:
                    db.rollback()

        db.close()
        self.stdout.write('Reminder check completed')
