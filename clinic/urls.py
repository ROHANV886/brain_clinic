from django.urls import path
from . import views, appointment_api

urlpatterns = [
    path('', views.home, name='home'),

    # Enquiry & Auth APIs
    path('api/enquiry/', appointment_api.submit_enquiry, name='submit_enquiry'),
    path('api/login/', views.staff_login, name='staff_login'),
    path('api/logout/', views.staff_logout, name='staff_logout'),

    # Appointment-specific APIs must precede the generic CRUD routes.
    path('api/enquiries/<int:enquiry_id>/book/', appointment_api.book_enquiry, name='book_enquiry'),
    path('api/appointments/save/', appointment_api.save_appointment, name='save_appointment'),
    path('api/appointments/<int:obj_id>/delete/', appointment_api.delete_appointment, name='delete_appointment'),

    # Existing Admin Portal CRUD APIs
    path('api/data/', views.api_data, name='api_data'),
    path('api/<str:model_name>/save/', views.api_save, name='api_save'),
    path('api/<str:model_name>/<int:obj_id>/delete/', views.api_delete, name='api_delete'),

    # Parent Portal API & Page
    path('api/parent/summary', views.parent_summary, name='parent_summary'),
    path('patient/', views.patient_portal, name='patient_portal'),

    path('occupational-therapy/', views.occupational_therapy, name='occupational_therapy'),
    path('speech-therapy/', views.speech_therapy, name='speech_therapy'),
    path('aba-therapy/', views.aba_therapy, name='aba_therapy'),
    path('special-education/', views.special_education, name='special_education'),
    path('physiotherapy/', views.physiotherapy, name='physiotherapy'),
    path('oral-placement-therapy/', views.oral_placement_therapy, name='oral_placement_therapy'),

    path('about/', views.about, name='about'),
    path('services/', views.services, name='services'),
    path('team/', views.team, name='team'),
    path('appointment/', views.appointment, name='appointment'),
]
