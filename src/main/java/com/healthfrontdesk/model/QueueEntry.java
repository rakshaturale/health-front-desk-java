package com.healthfrontdesk.model;

import java.time.Instant;

public record QueueEntry(
        String id,
        String ticketNumber,
        String patientId,
        String patientName,
        String department,
        Priority priority,
        QueueStatus status,
        Instant checkedInAt,
        Instant calledAt,
        Instant completedAt
) {
}
