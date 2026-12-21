from django.contrib import admin
from .models import Patient, Therapist, Appointment, Payment, Enquiry

admin.site.register(Patient)
admin.site.register(Therapist)
admin.site.register(Appointment)
admin.site.register(Payment)
admin.site.register(Enquiry)