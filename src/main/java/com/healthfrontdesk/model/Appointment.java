package com.healthfrontdesk.model;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record Appointment(
        String id,
        String patientId,
        String patientName,
        String doctorName,
        String department,
        LocalDate date,
        LocalTime timeSlot,
        AppointmentStatus status,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
}
