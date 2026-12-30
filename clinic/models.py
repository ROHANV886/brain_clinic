from django.db import models

THERAPY_CHOICES = [
    ('Occupational Therapy', 'Occupational Therapy'),
    ('Speech Therapy', 'Speech Therapy'),
    ('ABA Therapy', 'ABA Therapy'),
    ('Special Education', 'Special Education'),
    ('Physiotherapy', 'Physiotherapy'),
    ('Oral Placement Therapy', 'Oral Placement Therapy'),
    ('Not sure — need guidance', 'Not sure — need guidance'),
]


class Patient(models.Model):
    name = models.CharField(max_length=120)
    age = models.CharField(max_length=30, blank=True)
    parent = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default='')
    therapy = models.CharField(max_length=60, choices=THERAPY_CHOICES, blank=True)
    fee = models.PositiveIntegerField(default=0)
    joined = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)

    def __str__(self):
        return self.name


class Therapist(models.Model):
    name = models.CharField(max_length=120)
    role = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    joined = models.DateField(null=True, blank=True)

    def __str__(self):
        return self.name


class Appointment(models.Model):
    STATUS_CHOICES = [
        ('Scheduled', 'Scheduled'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
        ('No-show', 'No-show'),
    ]
    date = models.DateField()
    time = models.CharField(max_length=10, blank=True)
    patient = models.CharField(max_length=120)
    therapy = models.CharField(max_length=60, choices=THERAPY_CHOICES, blank=True)
    therapist = models.CharField(max_length=120, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Scheduled')
    notes = models.TextField(blank=True)
    # Optional so existing appointments and their data remain unchanged.
    enquiry = models.OneToOneField(
        'Enquiry', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='booked_appointment'
    )

    def __str__(self):
        return f"{self.patient} - {self.date}"


class Payment(models.Model):
    MODE_CHOICES = [
        ('Cash', 'Cash'),
        ('UPI', 'UPI'),
        ('Card', 'Card'),
        ('Bank transfer', 'Bank transfer'),
    ]
    date = models.DateField()
    patient = models.CharField(max_length=120)
    amount = models.PositiveIntegerField()
    mode = models.CharField(max_length=30, choices=MODE_CHOICES, default='UPI')
    paid_for = models.CharField(max_length=150, blank=True)

    def __str__(self):
        return f"{self.patient} - Rs. {self.amount}"


class Enquiry(models.Model):
    STATUS_CHOICES = [
        ('New', 'New'),
        ('Contacted', 'Contacted'),
        ('Booked', 'Booked'),
        ('Closed', 'Closed'),
    ]
    date = models.DateField(auto_now_add=True)
    parent = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    child = models.CharField(max_length=120, blank=True)
    service = models.CharField(max_length=60, choices=THERAPY_CHOICES, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='New')
    notes = models.TextField(blank=True)
    preferred_date = models.DateField(null=True, blank=True)
    email = models.EmailField(blank=True, default='')

    def __str__(self):
        return f"{self.parent} ({self.phone})"
