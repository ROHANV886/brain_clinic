"""Appointment and enquiry endpoints; existing staff session + Django CSRF."""
import json
import re
from datetime import date, datetime

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import IntegrityError, OperationalError, transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from .models import Appointment, Enquiry, Patient, Therapist, THERAPY_CHOICES
from .views import is_staff_logged_in, send_appointment_email

THERAPIES = {value for value, _ in THERAPY_CHOICES}
STATUSES = {value for value, _ in Appointment.STATUS_CHOICES}
ACTIVE = ('Scheduled', 'Completed')
FIELDS = {'date', 'time', 'patient', 'therapy', 'therapist', 'status', 'notes'}


class BookingError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def error(message, status=400):
    return JsonResponse({'ok': False, 'error': message}, status=status)


def body(request):
    try:
        data = json.loads(request.body or b'{}')
    except (ValueError, UnicodeDecodeError):
        raise BookingError('Invalid request.')
    if not isinstance(data, dict):
        raise BookingError('Invalid request.')
    return data


def field(data, key, limit, required=False):
    value = data.get(key, '')
    if value is None:
        value = ''
    if not isinstance(value, str):
        raise BookingError(f'Invalid {key}.')
    value = value.strip()
    if required and not value:
        raise BookingError(f'{key.capitalize()} is required.')
    if len(value) > limit:
        raise BookingError(f'{key.capitalize()} is too long.')
    return value


def parse_date(value):
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        raise BookingError('Choose a valid date.')


def parse_time(value):
    value = str(value or '').strip()
    for fmt in ('%H:%M', '%H:%M:%S', '%I:%M %p'):
        try:
            return datetime.strptime(value, fmt).strftime('%H:%M')
        except ValueError:
            continue
    raise BookingError('Choose a valid appointment time.')


def phone10(value):
    return re.sub(r'\D', '', str(value or ''))[-10:]


def india_phone(value):
    if not re.fullmatch(r'[+0-9\s-]+', value):
        raise BookingError('Enter a valid 10-digit Indian mobile number.')
    digits = re.sub(r'\D', '', value)
    if len(digits) == 12 and digits.startswith('91'):
        digits = digits[2:]
    if len(digits) != 10 or digits[0] not in '6789':
        raise BookingError('Enter a valid 10-digit Indian mobile number.')
    return digits


@require_http_methods(['POST'])
def submit_enquiry(request):
    """Public enquiry — saves to DB and sends confirmation email to parent."""
    try:
        data = body(request)
        parent = field(data, 'parent', 120, True)
        child = field({'child': data.get('child') or data.get('patient') or ''}, 'child', 120)
        phone = india_phone(field(data, 'phone', 20, True))
        email = field(data, 'email', 120, True)
        try:
            validate_email(email)
        except ValidationError:
            raise BookingError('Enter a valid email address.')
        service = field(data, 'service', 60, True)
        if service not in THERAPIES:
            raise BookingError('Choose a valid service.')
        raw_date = field(data, 'date', 10)
        preferred_date = parse_date(raw_date) if raw_date else None
        if preferred_date and preferred_date < timezone.localdate():
            raise BookingError('Preferred date cannot be in the past.')
        notes = field({'notes': data.get('notes') or data.get('message') or ''}, 'notes', 2000)

        obj = Enquiry.objects.create(
            parent=parent, child=child, phone=phone,
            service=service, preferred_date=preferred_date, notes=notes, status='New'
        )

        # Send confirmation email to parent/patient
        try:
            subject = 'Enquiry Received | Brain Clinic'
            message = (
                f"Dear {parent},\n\n"
                f"Your enquiry has been submitted successfully.\n\n"
                f"Reference ID: BC-ENQ-{obj.pk}\n"
                f"Child / Patient: {child or 'Not provided'}\n"
                f"Service: {service}\n"
                f"Preferred Date: {preferred_date or 'Not provided'}\n\n"
                f"Our clinic team will contact you shortly on {phone} to confirm your appointment.\n\n"
                f"Regards,\n"
                f"Brain Clinic Autism & Rehabilitation Centre"
            )
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [email],
                fail_silently=False,
            )
        except Exception:
            pass

        return JsonResponse({'ok': True, 'id': obj.pk}, status=201)
    except BookingError as exc:
        return error(str(exc), exc.status)


def save_record(data, existing=None, enquiry=None):
    """Must be called in a transaction. Lock registered patient/therapist rows
    before checking occupied slots on databases that support SELECT FOR UPDATE."""
    values = {key: getattr(existing, key) if existing else '' for key in FIELDS}
    if existing:
        values['date'] = existing.date.isoformat()
    else:
        values['status'] = 'Scheduled'
    values.update({key: value for key, value in data.items() if key in FIELDS})

    when = parse_date(field(values, 'date', 10, True))
    slot = parse_time(field(values, 'time', 10, True))
    patient_name = field(values, 'patient', 120, True)
    therapist_name = field(values, 'therapist', 120)
    therapy = field(values, 'therapy', 60, True)
    status = field(values, 'status', 20, True)
    notes = field(values, 'notes', 4000)
    if therapy not in THERAPIES or status not in STATUSES:
        raise BookingError('Choose a valid therapy and status.')

    # A linked appointment may not be assigned to a different patient.
    linked = enquiry or (existing.enquiry if existing and existing.enquiry_id else None)
    patients = list(Patient.objects.select_for_update().filter(name__iexact=patient_name).order_by('pk')[:2])
    if len(patients) != 1:
        raise BookingError('Select a registered patient with a unique name.')
    patient = patients[0]
    if linked and (
        not linked.child.strip()
        or patient.name.strip().casefold() != linked.child.strip().casefold()
        or phone10(patient.phone) != phone10(linked.phone)
    ):
        raise BookingError('The registered patient must match the enquiry name and phone.')
    if therapist_name:
        therapists = list(Therapist.objects.select_for_update().filter(name__iexact=therapist_name).order_by('pk')[:2])
        if len(therapists) != 1:
            raise BookingError('Select a therapist with a unique registered name.')
        therapist_name = therapists[0].name
    elif status == 'Scheduled':
        raise BookingError('Assign a therapist before scheduling.')

    old_slot = None
    if existing:
        try:
            old_slot = parse_time(existing.time)
        except BookingError:
            pass
    changed_slot = (
        not existing or existing.date != when or old_slot != slot
        or existing.status != 'Scheduled'
        or existing.patient.strip().casefold() != patient.name.strip().casefold()
        or existing.therapist.strip().casefold() != therapist_name.strip().casefold()
    )
    if status == 'Scheduled' and changed_slot and when < timezone.localdate():
        raise BookingError('A new scheduled appointment cannot be in the past.')

    if status in ACTIVE:
        rows = Appointment.objects.filter(date=when, status__in=ACTIVE)
        if existing:
            rows = rows.exclude(pk=existing.pk)
        for item in rows:
            try:
                occupied = parse_time(item.time) == slot
            except BookingError:
                occupied = False
            if not occupied:
                continue
            if item.patient.strip().casefold() == patient.name.strip().casefold():
                raise BookingError('This patient already has an appointment at this time.', 409)
            if therapist_name and item.therapist.strip().casefold() == therapist_name.strip().casefold():
                raise BookingError('This therapist already has an appointment at this time.', 409)

    cleaned = dict(date=when, time=slot, patient=patient.name, therapist=therapist_name,
                   therapy=therapy, status=status, notes=notes)
    if existing:
        for key, value in cleaned.items():
            setattr(existing, key, value)
        existing.save(update_fields=list(cleaned))
        return existing
    obj = Appointment.objects.create(**cleaned, enquiry=enquiry)
    transaction.on_commit(lambda: send_appointment_email(obj, patient))
    return obj


@require_http_methods(['POST'])
def save_appointment(request):
    """Staff-only create/edit/attendance endpoint matching the existing JS."""
    if not is_staff_logged_in(request):
        return error('Unauthorized', 401)
    try:
        data = body(request)
        with transaction.atomic():
            existing = None
            if data.get('id') is not None:
                if not str(data['id']).isdigit():
                    raise BookingError('Invalid appointment.')
                existing = Appointment.objects.select_for_update().filter(pk=data['id']).first()
                if not existing:
                    raise BookingError('Appointment not found.', 404)
            # Permit attendance-only edits on legacy records without requiring
            # historical details to be fixed first. Re-activation still validates.
            if existing and set(data).issubset({'id', 'status'}) and (
                data.get('status') in ('Cancelled', 'No-show')
                or (data.get('status') == 'Completed' and existing.status in ('Scheduled', 'Completed'))
            ):
                existing.status = data['status']
                existing.save(update_fields=['status'])
                obj = existing
            else:
                obj = save_record(data, existing=existing)
        return JsonResponse({'ok': True, 'id': obj.pk})
    except BookingError as exc:
        return error(str(exc), exc.status)
    except (IntegrityError, OperationalError):
        return error('Could not save the appointment. Refresh and try again.', 409)


@require_http_methods(['POST'])
def book_enquiry(request, enquiry_id):
    if not is_staff_logged_in(request):
        return error('Unauthorized', 401)
    try:
        data = body(request)
        with transaction.atomic():
            enquiry = Enquiry.objects.select_for_update().filter(pk=enquiry_id).first()
            if not enquiry:
                raise BookingError('Enquiry not found.', 404)
            if enquiry.status == 'Closed':
                raise BookingError('Reopen this closed enquiry before booking.')
            if Appointment.objects.filter(enquiry=enquiry).exists():
                raise BookingError('This enquiry already has an appointment. Edit the existing booking.', 409)
            # Old "Booked" enquiries without a linked record can be recovered.
            data['status'] = 'Scheduled'
            obj = save_record(data, enquiry=enquiry)
            enquiry.status = 'Booked'
            enquiry.save(update_fields=['status'])
        return JsonResponse({'ok': True, 'id': obj.pk}, status=201)
    except BookingError as exc:
        return error(str(exc), exc.status)
    except (IntegrityError, OperationalError):
        return error('Booking could not be saved. Refresh and try again.', 409)


@require_http_methods(['POST', 'DELETE'])
def delete_appointment(request, obj_id):
    if not is_staff_logged_in(request):
        return error('Unauthorized', 401)
    try:
        with transaction.atomic():
            obj = Appointment.objects.select_for_update().filter(pk=obj_id).first()
            if not obj:
                return error('Appointment not found.', 404)
            enquiry_id = obj.enquiry_id
            obj.delete()
            if enquiry_id:
                Enquiry.objects.filter(pk=enquiry_id, status='Booked').update(status='Contacted')
        return JsonResponse({'ok': True})
    except (IntegrityError, OperationalError):
        return error('Could not delete the appointment. Try again.', 409)