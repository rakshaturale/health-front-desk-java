package com.healthfrontdesk.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public record AppointmentRequest(
        @NotBlank(message = "Patient is required")
        String patientId,

        @NotBlank(message = "Doctor is required")
        String doctorName,

        @NotBlank(message = "Department is required")
        String department,

        @NotNull(message = "Date is required")
        LocalDate date,

        @NotNull(message = "Time slot is required")
        LocalTime timeSlot,

        @Size(max = 200, message = "Notes must be 200 characters or fewer")
        String notes
) {
}
