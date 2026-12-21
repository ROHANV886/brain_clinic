import json
from django.shortcuts import render
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_http_methods
from .models import Patient, Therapist, Appointment, Payment, Enquiry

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

@require_http_methods(['POST'])
def api_save(request, model_name):
    """Creates or updates a record from _admin_portal.html."""
    if not is_staff_logged_in(request):
        return JsonResponse({'error': 'Unauthorized'}, status=401)

    model = MODEL_MAP.get(model_name)
    if not model:
        return JsonResponse({'error': 'Invalid model'}, status=400)

    data = json.loads(request.body or '{}')
    if model_name == 'payments' and 'for' in data:
        data['paid_for'] = data.pop('for')

    obj_id = data.pop('id', None)
    for k in ('date', 'joined'):
        if k in data and not data[k]:
            data[k] = None
    if model_name == 'payments' and not data.get('date') and not obj_id:
        data['date'] = timezone.localdate()

    if obj_id and str(obj_id).isdigit():
        model.objects.filter(id=obj_id).update(**data)
        obj = model.objects.get(id=obj_id)
    else:
        obj = model.objects.create(**data)

    return JsonResponse({'ok': True, 'id': obj.id})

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