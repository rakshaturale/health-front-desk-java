package com.healthfrontdesk.dto;

import com.healthfrontdesk.model.Priority;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterCheckInRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 80, message = "Full name must be at least 2 characters")
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[0-9+()\\-\\s]{10,20}$", message = "Enter a valid phone number with 10 to 20 characters")
        String phoneNumber,

        @NotNull(message = "Age is required")
        @Min(value = 0, message = "Age must be 0 or greater")
        @Max(value = 120, message = "Age must be 120 or less")
        Integer age,

        @NotBlank(message = "Department is required")
        String department,

        @NotBlank(message = "Visit reason is required")
        @Size(max = 200, message = "Visit reason must be 200 characters or fewer")
        String visitReason,

        @NotNull(message = "Priority is required")
        Priority priority,

        boolean checkInNow
) {
}
