from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),

    # Enquiry & Auth APIs
    path('api/enquiry/', views.submit_enquiry, name='submit_enquiry'),
    path('api/login/', views.staff_login, name='staff_login'),
    path('api/logout/', views.staff_logout, name='staff_logout'),

    # Admin Portal CRUD APIs
    path('api/data/', views.api_data, name='api_data'),
    path('api/<str:model_name>/save/', views.api_save, name='api_save'),
    path('api/<str:model_name>/<int:obj_id>/delete/', views.api_delete, name='api_delete'),

    # Parent Portal API & Page
    path('api/parent/summary', views.parent_summary, name='parent_summary'),
    path('patient/', views.patient_portal, name='patient_portal'),
]