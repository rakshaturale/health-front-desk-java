package com.healthfrontdesk.dto;

import com.healthfrontdesk.model.AppointmentStatus;
import jakarta.validation.constraints.NotNull;

public record StatusUpdateRequest(
        @NotNull(message = "Status is required")
        AppointmentStatus status
) {
}
