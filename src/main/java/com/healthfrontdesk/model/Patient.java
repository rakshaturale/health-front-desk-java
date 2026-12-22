package com.healthfrontdesk.model;

import java.time.Instant;

public record Patient(
        String id,
        String fullName,
        String phoneNumber,
        int age,
        String department,
        String visitReason,
        Priority priority,
        Instant createdAt,
        Instant updatedAt
) {
}
