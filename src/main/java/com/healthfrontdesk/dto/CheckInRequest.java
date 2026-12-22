package com.healthfrontdesk.dto;

import jakarta.validation.constraints.NotBlank;

public record CheckInRequest(
        @NotBlank(message = "Patient is required")
        String patientId
) {
}
