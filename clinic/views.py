import json
from django.shortcuts import render
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_http_methods
from .models import Patient, Therapist, Appointment, Payment, Enquiry
import logging

from django.conf import settings
from django.core.mail import send_mail
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction

# === APNA MANUAL ADMIN USERNAME & PASSWORD YAHAN SET KARO ===
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'clinic123'

MODEL_MAP = {
    'patients': Patient,
    'therapists': Therapist,
    'appointments': Appointment,
    'payments': Payment,
    'enquiries': Enquiry,
}


def is_staff_logged_in(request):
    return bool(request.session.get('staff_logged_in'))


def home(request):
    """Renders main index.html which {% include %}s all components."""
    return render(request, 'clinic/index.html')


@require_http_methods(['POST'])
def submit_enquiry(request):
    """Handles _appointment.html form submission via fetch('/api/enquiry/')."""
    data = json.loads(request.body or '{}')

    notes = (data.get('notes') or data.get('message') or '').strip()
    pref_date = (data.get('date') or '').strip()
    if pref_date:
        notes = f"{notes} | Preferred date: {pref_date}".strip(' |')

    enq = Enquiry.objects.create(
        parent=(data.get('parent') or '').strip(),
        child=(data.get('child') or data.get('patient') or '').strip(),
        phone=(data.get('phone') or '').strip(),
        service=(data.get('service') or '').strip(),
        notes=notes,
        status='New',
    )
    return JsonResponse({'ok': True, 'id': enq.id})


@require_http_methods(['POST'])
def staff_login(request):
    """Manual staff login using Django session (no createsuperuser needed)."""
    data = json.loads(request.body or '{}')
    username = (data.get('username') or '').strip()
    password = (data.get('password') or '').strip()

    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        request.session['staff_logged_in'] = True
        request.session['staff_username'] = username
        return JsonResponse({'ok': True})

    return JsonResponse({'ok': False, 'error': 'Invalid credentials'}, status=401)


@require_http_methods(['POST'])
def staff_logout(request):
    """Clears manual staff session."""
    request.session.flush()
    return JsonResponse({'ok': True})


def api_data(request):
    """Returns all clinic records for _admin_portal.html dashboard."""
    if not is_staff_logged_in(request):
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    return JsonResponse({
        'patients': list(Patient.objects.values()),
        'therapists': list(Therapist.objects.values()),
        'appointments': list(Appointment.objects.values()),
        'payments': [
            {**p, 'for': p.pop('paid_for', '')}
            for p in Payment.objects.values()
        ],
        'enquiries': list(Enquiry.objects.values()),
    })


def send_payment_email(payment, patient):
    email = (patient.email or '').strip()

    if not email:
        return 'no_email'

    try:
        validate_email(email)

        subject = 'Payment Received | Brain Clinic'

        message = (
            f"Dear Parent / Guardian,\n\n"
            f"We have successfully received your payment.\n\n"
            f"Reference: BC-{payment.id}\n"
            f"Amount Received: INR {payment.amount}\n"
            f"Payment Date: {payment.date}\n"
            f"Payment Mode: {payment.mode}\n\n"
            f"Thank you for choosing Brain Clinic.\n\n"
            f"Regards,\n"
            f"Brain Clinic Autism & Rehabilitation Centre"
        )

        count = send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [email],
            fail_silently=False
        )

        if count != 1:
            return 'failed'

        if settings.EMAIL_BACKEND.endswith('console.EmailBackend'):
            return 'test'

        return 'sent'

    except Exception as exc:
        logging.getLogger(__name__).warning(
            "Payment email failed: %s",
            type(exc).__name__
        )
        return 'failed'


def send_appointment_email(appointment, patient):
    email = (patient.email or '').strip()

    if not email:
        return 'no_email'

    try:
        validate_email(email)

        subject = 'Appointment Confirmed | Brain Clinic'

        message = (
            f"Dear Parent / Guardian,\n\n"
            f"Your appointment has been scheduled at Brain Clinic.\n\n"
            f"Reference: BC-APP-{appointment.id}\n"
            f"Patient: {appointment.patient}\n"
            f"Therapy: {appointment.therapy}\n"
            f"Therapist: {appointment.therapist}\n"
            f"Date: {appointment.date}\n"
            f"Time: {appointment.time}\n"
            f"Status: {appointment.status}\n\n"
            f"Thank you for choosing Brain Clinic.\n\n"
            f"Regards,\n"
            f"Brain Clinic Autism & Rehabilitation Centre"
        )

        count = send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [email],
            fail_silently=False
        )

        if count != 1:
            return 'failed'

        if settings.EMAIL_BACKEND.endswith('console.EmailBackend'):
            return 'test'

        return 'sent'

    except Exception as exc:
        logging.getLogger(__name__).warning(
            "Appointment email failed: %s",
            type(exc).__name__
        )
        return 'failed'


@require_http_methods(['POST'])
def api_save(request, model_name):

    if not is_staff_logged_in(request):
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    model = MODEL_MAP.get(model_name)

    if not model:
        return JsonResponse({'error': 'Invalid model'}, status=400)

    try:
        data = json.loads(request.body or '{}')

        if not isinstance(data, dict):
            raise ValueError

    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid request'}, status=400)

    obj_id = data.pop('id', None)

    if obj_id is not None and (
        not str(obj_id).isdigit() or int(obj_id) < 1
    ):
        return JsonResponse({'error': 'Invalid record ID'}, status=400)

    for k in ('date', 'joined'):
        if k in data and not data[k]:
            data[k] = None

    # PAYMENT MANAGEMENT
    if model_name == 'payments':

        if 'for' in data:
            data['paid_for'] = data.pop('for')

        allowed_fields = {
            'date', 'patient', 'amount', 'mode', 'paid_for'
        }

        if not set(data).issubset(allowed_fields):
            return JsonResponse(
                {'error': 'Invalid payment fields'},
                status=400
            )

        created = obj_id is None

        notification = {
            'email_status': 'pending' if created else 'not_requested'
        }

        try:

            with transaction.atomic():

                if created:

                    obj = Payment(date=timezone.localdate())

                    if not data.get('date'):
                        data['date'] = timezone.localdate()

                else:

                    obj = Payment.objects.select_for_update().get(
                        id=obj_id
                    )

                for key, value in data.items():
                    setattr(obj, key, value)

                if not isinstance(obj.patient, str):
                    raise ValidationError('Select a valid patient.')

                patients = list(
                    Patient.objects.filter(
                        name__iexact=obj.patient.strip()
                    )[:2]
                )

                if len(patients) != 1:
                    raise ValidationError(
                        'Select a uniquely registered patient.'
                    )

                patient = patients[0]

                obj.patient = patient.name

                obj.full_clean()

                if obj.amount <= 0:
                    raise ValidationError(
                        'Payment amount must be greater than zero.'
                    )

                obj.save()

                # Send confirmation only after a new payment commits.
                if created:

                    transaction.on_commit(
                        lambda: notification.update(
                            email_status=send_payment_email(obj, patient)
                        )
                    )

        except Payment.DoesNotExist:

            return JsonResponse(
                {'error': 'Payment not found'},
                status=404
            )

        except ValidationError as exc:

            return JsonResponse(
                {'error': ' '.join(exc.messages)},
                status=400
            )

        return JsonResponse({
            'ok': True,
            'id': obj.id,
            **notification
        })

    # EXISTING PATIENT, THERAPIST AND OTHER RECORDS
    if model_name == 'patients' and 'email' in data:

        if not isinstance(data['email'], str):
            return JsonResponse(
                {'error': 'Invalid email'},
                status=400
            )

        data['email'] = data['email'].strip()

        if data['email']:

            try:
                validate_email(data['email'])

            except ValidationError:

                return JsonResponse(
                    {'error': 'Enter a valid parent email'},
                    status=400
                )

    if obj_id:

        updated = model.objects.filter(
            id=obj_id
        ).update(**data)

        if not updated:
            return JsonResponse(
                {'error': 'Record not found'},
                status=404
            )

        obj = model.objects.get(id=obj_id)

        return JsonResponse({
            'ok': True,
            'id': obj.id
        })

    else:

        obj = model.objects.create(**data)

        notification = {}
        if model_name == 'appointments':
            patient = Patient.objects.filter(
                name__iexact=(obj.patient or '').strip()
            ).first()
            if patient:
                notification['email_status'] = send_appointment_email(obj, patient)
            else:
                notification['email_status'] = 'patient_not_found'

        return JsonResponse({
            'ok': True,
            'id': obj.id,
            **notification
        })


@require_http_methods(['DELETE', 'POST'])
def api_delete(request, model_name, obj_id):
    """Deletes a record from _admin_portal.html."""
    if not is_staff_logged_in(request):
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    model = MODEL_MAP.get(model_name)
    if not model:
        return JsonResponse({'error': 'Invalid model'}, status=400)

    model.objects.filter(id=obj_id).delete()
    return JsonResponse({'ok': True})


@require_http_methods(['POST'])
def parent_summary(request):
    """JSON API for _parent_portal.html modal (phone lookup)."""
    data = json.loads(request.body or '{}')
    raw_phone = str(data.get('phone', ''))
    clean = ''.join(ch for ch in raw_phone if ch.isdigit())[-10:]

    if len(clean) != 10:
        return JsonResponse(
            {'error': 'Please enter a valid 10-digit mobile number.'},
            status=400
        )

    patients = Patient.objects.filter(phone__icontains=clean)
    if not patients.exists():
        return JsonResponse(
            {'error': 'No patient found with this mobile number.'},
            status=404
        )

    records = []
    for pt in patients:
        appts = Appointment.objects.filter(
            patient__iexact=pt.name
        ).order_by('-date', '-time')
        pays = Payment.objects.filter(
            patient__iexact=pt.name
        ).order_by('-date')

        completed = appts.filter(status='Completed').count()
        fee = pt.fee or 0
        billed = completed * fee
        paid = sum((p.amount or 0) for p in pays)

        records.append({
            'patient': {
                'name': pt.name,
                'age': pt.age or '',
                'parent': pt.parent or '',
                'therapy': pt.therapy or '',
                'fee': fee,
            },
            'summary': {
                'completed': completed,
                'billed': billed,
                'paid': paid,
                'due': max(billed - paid, 0),
            },
            'appointments': [
                {
                    'date': str(a.date),
                    'time': str(a.time or ''),
                    'therapy': a.therapy or '',
                    'therapist': a.therapist or '',
                    'status': a.status or 'Scheduled',
                }
                for a in appts
            ],
            'payments': [
                {
                    'date': str(p.date),
                    'amount': p.amount or 0,
                    'mode': p.mode or '',
                    'for': p.paid_for or '',
                }
                for p in pays
            ],
        })

    return JsonResponse({'phone': clean, 'records': records})


def patient_portal(request):
    """Dedicated HTML page route (/patient/) if opened directly."""
    phone = request.GET.get('phone', '').strip()
    context = {'phone': phone, 'searched': bool(phone)}

    if phone:
        clean = ''.join(ch for ch in phone if ch.isdigit())[-10:]
        patient = Patient.objects.filter(phone__icontains=clean).first() if len(clean) >= 10 else None

        if patient:
            appointments = Appointment.objects.filter(
                patient__iexact=patient.name
            ).order_by('-date', '-time')
            payments = Payment.objects.filter(
                patient__iexact=patient.name
            ).order_by('-date')

            completed_count = appointments.filter(status='Completed').count()
            billed = completed_count * (patient.fee or 0)
            paid = sum((p.amount or 0) for p in payments)
            due = max(billed - paid, 0)

            context.update({
                'patient': patient,
                'appointments': appointments,
                'payments': payments,
                'completed_count': completed_count,
                'billed': billed,
                'paid': paid,
                'due': due,
            })

    return render(request, 'clinic/patient_portal.html', context)


def occupational_therapy(request):
    return render(request, 'clinic/components/occupational_therapy.html')


def speech_therapy(request):
    return render(request, 'clinic/components/speech_therapy.html')


def aba_therapy(request):
    return render(request, 'clinic/components/aba_therapy.html')


def special_education(request):
    return render(request, 'clinic/components/special_education.html')


def physiotherapy(request):
    return render(request, 'clinic/components/physiotherapy.html')


def oral_placement_therapy(request):
    return render(request, 'clinic/components/oral_placement_therapy.html')


def about(request):
    return render(request, 'clinic/components/about.html')


def services(request):
    return render(request, 'clinic/components/services.html')


def team(request):
    return render(request, 'clinic/components/team.html')


def appointment(request):
    return render(request, 'clinic/components/appointment.html')